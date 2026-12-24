// SATE KULIT voice generator with LOCKED voices.
//  • Each character has exactly one engine/model/voice/style/seed in scripts/voices.lock.json.
//    Once locked, the generator never changes it, so a character sounds the same all game long.
//  • Short batches (8–10 lines) keep a take from drifting; lines are cut at the longest silences,
//    loudness-matched, encoded to MP3, then transcribed back (Gemini 2.5 Flash, audio in) and
//    compared with the script. A clip that does not say its line is rejected and retaken later.
//  • assets/voice/manifest.json lists every clip with the hash of the text it says and the voice
//    that said it. The game only plays a clip whose hash matches the current line, so an edited
//    line shows its caption until it is re-recorded.
//  • Free-tier quota: when a model's daily quota is used up the run stops for that model ("hold")
//    and, with --wait, sleeps until the quota resets (midnight Pacific) and carries on.
//
// Usage:
//   node scripts/voice.mjs                 # everything missing / stale, for every locked speaker
//   node scripts/voice.mjs --audition      # audition unlocked speakers, lock the winner
//   node scripts/voice.mjs --speaker=D     # one speaker      --only=key1,key2   some lines
//   node scripts/voice.mjs --wait          # keep going across quota resets until everything is done
//   node scripts/voice.mjs --status        # print what is done / pending per speaker
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const lamejs = new Function(fs.readFileSync(require.resolve('lamejs/lame.min.js'), 'utf8') + '\nreturn lamejs;')();
const { S, lineHash } = await import(pathToFileURL(path.join(ROOT, 'src/script.js')).href + '?t=' + Date.now());
const OUT = path.join(ROOT, 'assets/voice');
const LOCK_F = path.join(ROOT, 'scripts/voices.lock.json');
const MAN_F = path.join(OUT, 'manifest.json');
const TAKES = path.join(ROOT, 'scripts/takes');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TAKES, { recursive: true });

const env = Object.fromEntries(fs.readFileSync('/Users/apple/Documents/CODING/Voice Lab/.env.local', 'utf8').split(/\r?\n/)
  .map(l => l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^['"]|['"]$/g, '').trim()]));
const args = process.argv.slice(2);
const arg = (n) => (args.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1] || '';
const ONLY = arg('only').split(',').filter(Boolean), SPEAKER = arg('speaker');
const LOCK = JSON.parse(fs.readFileSync(LOCK_F, 'utf8'));
const MAN = fs.existsSync(MAN_F) ? JSON.parse(fs.readFileSync(MAN_F, 'utf8')) : {};
const saveMan = () => fs.writeFileSync(MAN_F, JSON.stringify(MAN, null, 0).replace(/},"/g, '},\n"'));
const saveLock = () => fs.writeFileSync(LOCK_F, JSON.stringify(LOCK, null, 2) + '\n');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// speaker code → lock key (T speaks with B's voice, SR with S's, YG with Y's)
const lockOf = (who) => LOCK[who] ? who : Object.keys(LOCK).find(k => (LOCK[k].alias || []).includes(who));
const voiceId = (L) => `${L.engine}:${L.model}:${L.voice}:${L.seed}`;
const TAG = { scared: '[scared]', whisper: '[whispering]', crying: '[crying]', panic: '[panicked]', quiet: '[quietly]', nervous: '[nervous]', cold: '[coldly]', warm: '[warmly]', angry: '[angry]', sad: '[sadly]', growl: '[growling]' };
const clean = (t) => t.replace(/\.\.\./g, '…').replace(/["“”]/g, '');

// ---------------------------------------------------------------- jobs
function pending() {
  const out = [];
  for (const [key, lines] of Object.entries(S)) {
    if (ONLY.length && !ONLY.includes(key)) continue;
    lines.forEach(([who, text, emo], i) => {
      if (who === 'N') return;
      const lk = lockOf(who); if (!lk) return;
      const L = LOCK[lk]; if (!L.locked || !L.voice) return;
      if (SPEAKER && SPEAKER !== lk && SPEAKER !== who) return;
      const id = `${key}_${i}`, h = lineHash(who, text), m = MAN[id];
      if (m && m.h === h && m.v === voiceId(L) && m.ok) return;
      out.push({ id, key, i, who, text, emo, lk, h });
    });
  }
  return out;
}

// ---------------------------------------------------------------- Gemini TTS
const exhausted = new Set();
class Hold extends Error { }
async function tts(L, text) {
  if (exhausted.has(L.model)) throw new Hold(L.model);
  const body = { contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], seed: L.seed, speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: L.voice } } } } };
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${L.model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body: JSON.stringify(body) });
    const t = await r.text();
    if (r.ok) {
      const j = JSON.parse(t); const part = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      if (part) return new Int16Array(new Uint8Array(Buffer.from(part.inlineData.data, 'base64')).buffer);
      console.log('   no audio in answer, retry'); await sleep(4000); continue;
    }
    if (r.status === 429 && /PerDay/.test(t)) { exhausted.add(L.model); throw new Hold(L.model); }
    if (r.status === 429 || r.status >= 500) { console.log(`   ${r.status}, wait`); await sleep(35000); continue; }
    throw new Error(`${L.model} HTTP ${r.status} ${t.slice(0, 200)}`);
  }
  throw new Error(`${L.model}: gave up`);
}

function promptFor(L, list) {
  if (L.prompt === 'style') {
    const lines = list.map(j => (j.emo && TAG[j.emo] ? TAG[j.emo] + ' ' : '') + clean(j.text)).join('\n\n');
    return `Bacakan baris-baris dialog berikut sebagai ${L.style}. Setiap baris adalah kalimat terpisah: ` +
      `baca dengan emosi yang sesuai isi kalimat, lalu DIAM selama dua detik penuh sebelum baris berikutnya. ` +
      `Tanda dalam kurung siku hanya arahan emosi, jangan dibaca. Jangan membaca nomor atau keterangan apa pun, hanya dialognya.\n\n${lines}`;
  }
  // Gemini 3.x reads prose direction aloud: tags only, long pauses between lines
  return list.map(j => {
    const base = typeof L.baseTag === 'object' ? (L.baseTag[j.who] || '') : (L.baseTag || '');
    const emo = j.emo && TAG[j.emo] ? TAG[j.emo] : '';
    return `${emo || base} ${clean(j.text)}`.trim();
  }).join('\n\n');   // Gemini 3.x reads (and even translates) pause tags aloud: blank lines only
}

// ---------------------------------------------------------------- audio
function splitPCM(pcm, n, rate = 24000) {
  const win = Math.round(rate * 0.02), frames = Math.floor(pcm.length / win), rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) { let s = 0; for (let k = 0; k < win; k++) { const v = pcm[f * win + k] / 32768; s += v * v; } rms[f] = Math.sqrt(s / win); }
  const sorted = [...rms].sort((a, b) => a - b), floor = sorted[Math.floor(frames * 0.1)] || 0, peak = sorted[Math.floor(frames * 0.98)] || 1;
  const thr = floor + (peak - floor) * 0.06;
  const gaps = []; let st = -1;
  for (let f = 0; f < frames; f++) {
    const silent = rms[f] < thr;
    if (silent && st < 0) st = f;
    if ((!silent || f === frames - 1) && st >= 0) { if (st > 0 && f < frames - 1) gaps.push({ st, en: f, len: f - st }); st = -1; }
  }
  if (gaps.length < n - 1) return null;
  const cuts = gaps.sort((a, b) => b.len - a.len).slice(0, n - 1).sort((a, b) => a.st - b.st);
  let first = 0; while (first < frames && rms[first] < thr) first++;
  let last = frames - 1; while (last > 0 && rms[last] < thr) last--;
  const pts = [Math.max(0, first - 6), ...cuts.map(g => Math.round((g.st + g.en) / 2)), Math.min(frames, last + 10)];
  const clips = [];
  for (let i = 0; i < n; i++) {
    let a = pts[i], b = pts[i + 1];
    while (a < b && rms[a] < thr) a++; while (b > a && rms[b - 1] < thr) b--;
    clips.push(pcm.slice(Math.max(0, (a - 5) * win), Math.min(pcm.length, (b + 12) * win)));
  }
  return clips;
}
// cut a take at EVERY pause longer than ~0.2 s (more pieces than lines; the transcript decides how they group)
function segmentsAll(pcm, rate = 24000) {
  const win = Math.round(rate * 0.02), frames = Math.floor(pcm.length / win), rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) { let s = 0; for (let k = 0; k < win; k++) { const v = pcm[f * win + k] / 32768; s += v * v; } rms[f] = Math.sqrt(s / win); }
  const sorted = [...rms].sort((a, b) => a - b), floor = sorted[Math.floor(frames * 0.1)] || 0, peak = sorted[Math.floor(frames * 0.98)] || 1;
  const thr = floor + (peak - floor) * 0.06;
  const segs = []; let st = -1, quiet = 0;
  for (let f = 0; f < frames; f++) {
    const loud = rms[f] >= thr;
    if (loud) { if (st < 0) st = f; quiet = 0; }
    else if (st >= 0 && ++quiet >= 10) { segs.push([st, f - quiet + 1]); st = -1; quiet = 0; }
  }
  if (st >= 0) segs.push([st, frames - quiet]);
  return segs.filter(([a, b]) => b - a >= 6).map(([a, b]) => [Math.max(0, (a - 4) * win), Math.min(pcm.length, (b + 10) * win)]);
}
// assign contiguous runs of pieces to lines so the transcript of each run matches its line best
function align(lines, heard) {
  const N = lines.length, M = heard.length, NEG = -1e9;
  const best = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(NEG)), from = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(-1));
  best[0][0] = 0;
  for (let i = 1; i <= N; i++) for (let j = i; j <= M; j++) for (let k = i - 1; k < j; k++) {
    if (best[i - 1][k] === NEG) continue;
    const v = best[i - 1][k] + similarity(lines[i - 1], heard.slice(k, j).join(' '));
    if (v > best[i][j]) { best[i][j] = v; from[i][j] = k; }
  }
  const runs = []; let j = M;
  for (let i = N; i > 0; i--) { const k = from[i][j]; runs.unshift([k, j]); j = k; }
  return runs;
}

// active-speech loudness to -20 dBFS, peaks under -1 dBFS, 12 ms fades
function normalize(pcm) {
  const x = Float32Array.from(pcm, v => v / 32768);
  let s = 0, n = 0, pk = 0;
  for (const v of x) { const a = Math.abs(v); if (a > pk) pk = a; if (a > 0.02) { s += v * v; n++; } }
  const rms = Math.sqrt(s / Math.max(1, n)) || 1e-4;
  const g = Math.min(Math.pow(10, -20 / 20) / rms, 0.89 / Math.max(pk, 1e-4));
  const fade = Math.round(24000 * 0.012);
  const out = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const f = Math.min(1, i / fade, (x.length - 1 - i) / fade);
    out[i] = Math.max(-32767, Math.min(32767, Math.round(x[i] * g * f * 32768)));
  }
  return out;
}
function mp3(pcm, rate = 24000) {
  const enc = new lamejs.Mp3Encoder(1, rate, 64), out = [];
  for (let i = 0; i < pcm.length; i += 1152) { const b = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (b.length) out.push(Buffer.from(b)); }
  const e = enc.flush(); if (e.length) out.push(Buffer.from(e));
  return Buffer.concat(out);
}
function wav(pcm, rate = 24000) {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  Buffer.from(pcm.buffer, pcm.byteOffset, pcm.length * 2).copy(b, 44);
  return b;
}

// ---------------------------------------------------------------- QA: transcribe back
// Javanese is spelled both ways (yo/ya, kerjo/kerja, ojok/aja): fold the final vowel before comparing
const words = (t) => t.toLowerCase().replace(/\[[^\]]*\]/g, ' ').replace(/[^a-z0-9\u00C0-\u024F ]+/g, ' ').split(/\s+/).filter(Boolean).map(w => w.replace(/[ao]$/, 'o').replace(/^aja$/, 'ojok'));
// share of the script's words that were actually heard (catches clips cut short)
function recall(a, b) {
  const A = words(a), B = words(b); if (!A.length) return 0;
  const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[A.length][B.length] / A.length;
}
function similarity(a, b) {
  const A = words(a), B = words(b); if (!A.length) return 0;
  const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[A.length][B.length] / Math.max(A.length, B.length);
}
async function gemText(parts, json = true) {
  for (let attempt = 0; attempt < 5; attempt++) {
    for (const model of ['gemini-3.8-flash', 'gemini-3.1-flash-lite']) {
      let r;
      try {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ parts }], generationConfig: json ? { responseMimeType: 'application/json', temperature: 0 } : { temperature: 0 } }), signal: AbortSignal.timeout(120000) });
      } catch (e) { console.log('   ' + model + ': ' + e.message); continue; }
      if (!r.ok) console.log('   ' + model + ' ' + r.status + ' ' + (await r.clone().text()).slice(0, 120).replace(/\s+/g, ' '));
      if (r.ok) { const j = await r.json(); const t = j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''; try { return json ? JSON.parse(t) : t; } catch (e) { } }
    }
    await sleep(20000);
  }
  return null;
}
async function transcribe(clips) {
  if (clips.length > 5) {   // the model miscounts long lists of clips: 5 at a time
    const out = [];
    for (let s = 0; s < clips.length; s += 5) { const r = await transcribe(clips.slice(s, s + 5)); if (!r) return null; out.push(...r); }
    return out;
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await transcribeOnce(clips);
    if (r && r.length === clips.length) return r;
  }
  return null;
}
async function transcribeOnce(clips) {
  const parts = [{ text: `Berikut ${clips.length} klip suara berbahasa Indonesia/Jawa, berurutan. Tuliskan apa yang diucapkan di setiap klip, kata per kata. Jawab JSON array berisi TEPAT ${clips.length} string (satu per klip, string kosong kalau klip diam), tanpa penjelasan.` }];
  clips.forEach((c, i) => { parts.push({ text: `Klip ${i + 1}:` }); parts.push({ inlineData: { mimeType: 'audio/wav', data: wav(c).toString('base64') } }); });
  const r = await gemText(parts);
  return Array.isArray(r) ? r : null;
}

// ---------------------------------------------------------------- generate
async function runSpeaker(lk, list) {
  const L = LOCK[lk];
  for (let s = 0; s < list.length; s += L.batch || 8) {
    const chunk = list.slice(s, s + (L.batch || 8));
    console.log(`${lk} ${L.voice} (${L.model}) ×${chunk.length}: ${chunk.map(j => j.id).join(' ')}`);
    // a take already recorded for exactly these lines is re-used (re-cutting costs no TTS quota)
    const takeF = path.join(TAKES, `${lk}_${L.voice}_${chunk.map(j => j.id + ':' + j.h).join(',').length}_${lineHash(lk, chunk.map(j => j.id + j.h).join('|'))}.pcm`);
    const legacy = path.join(TAKES, `${lk}_${chunk[0].id}_${chunk.length}.pcm`);
    let pcm;
    if (fs.existsSync(takeF)) pcm = new Int16Array(new Uint8Array(fs.readFileSync(takeF)).buffer);
    else if (args.includes('--legacy-takes') && fs.existsSync(legacy)) pcm = new Int16Array(new Uint8Array(fs.readFileSync(legacy)).buffer);
    else pcm = await tts(L, promptFor(L, chunk));
    fs.writeFileSync(takeF, Buffer.from(pcm.buffer));
    await cutAndSave(L, chunk, pcm);
    saveMan();
  }
}

async function cutAndSave(L, chunk, pcm) {
    const segs = segmentsAll(pcm);
    if (segs.length < chunk.length) { console.log(`   only ${segs.length} pieces for ${chunk.length} lines, retry later`); return; }
    const heard = await transcribe(segs.map(([a, b]) => pcm.subarray(a, b)));
    if (!heard || heard.length !== segs.length) { console.log('   transcript does not match the pieces: nothing accepted'); return; }
    const runs = align(chunk.map(j => j.text), heard);
    const clips = runs.map(([r0, r1]) => normalize(pcm.slice(segs[r0][0], segs[r1 - 1][1])));
    // second check on the finished clips: each must say its own line
    const check = await transcribe(clips);
    chunk.forEach((j, k) => {
      const said = check && check.length === clips.length ? check[k] || '' : '';
      const sim = similarity(j.text, said), ok = sim >= 0.6 && recall(j.text, said) >= 0.75;
      if (ok) fs.writeFileSync(path.join(OUT, `${j.id}.mp3`), mp3(clips[k]));
      MAN[j.id] = ok ? { h: j.h, v: voiceId(L), ok: true, dur: +(clips[k].length / 24000).toFixed(2) } : { ...(MAN[j.id] || {}), lastFail: +sim.toFixed(2) };
      console.log(`   ${ok ? 'ok ' : 'BAD'} ${j.id} ${(clips[k].length / 24000).toFixed(1)}s sim=${sim.toFixed(2)}  "${j.text.slice(0, 50)}"${ok ? '' : '  heard: "' + said.slice(0, 50) + '"'}`);
    });
}

async function audition() {
  for (const [lk, L] of Object.entries(LOCK)) {
    if (lk.startsWith('_') || L.locked || !L.candidates) continue;
    if (SPEAKER && SPEAKER !== lk) continue;
    const line = Object.values(S).flat().find(l => (l[0] === lk || (L.alias || []).includes(l[0])) && l[2] === 'scared') || Object.values(S).flat().find(l => l[0] === lk);
    console.log(`audition ${lk}: "${line[1]}"`);
    const takes = [];
    for (const v of L.candidates) {
      const pcm = normalize(await tts({ ...L, voice: v }, `${TAG[line[2]] || ''} ${clean(line[1])}`));
      fs.mkdirSync(path.join(ROOT, 'scripts/audition'), { recursive: true });
      fs.writeFileSync(path.join(ROOT, 'scripts/audition', `${lk}_${v}.mp3`), mp3(pcm));
      takes.push({ v, pcm });
    }
    const parts = [{ text: `Kamu sutradara casting suara untuk game horor Indonesia. Karakter: ${L.describe}. Kalimat: "${line[1]}". Ada ${takes.length} kandidat suara berurutan (${takes.map(t => t.v).join(', ')}). Nilai masing-masing 1-10 untuk: alami (tidak seperti robot / Google Translate), logat Indonesia yang benar, emosi sesuai, cocok dengan karakter, tanpa artefak. Jawab JSON: {"scores":{"<nama>":<total 1-40>}, "best":"<nama>", "why":"<singkat>"}` }];
    for (const t of takes) parts.push({ inlineData: { mimeType: 'audio/wav', data: wav(t.pcm).toString('base64') } });
    const r = await gemText(parts);
    console.log('  ranking:', JSON.stringify(r));
    if (!r || !L.candidates.includes(r.best)) { console.log('  no ranking: audition stays open, voice NOT locked'); continue; }
    const best = r.best;
    L.voice = best; L.locked = true; L.lockedNote = `Audition ${new Date().toISOString().slice(0, 10)}: ${JSON.stringify(r?.scores || {})} — ${r?.why || 'default'}`;
    saveLock();
    console.log(`  LOCKED ${lk} → ${best}`);
  }
}

function status() {
  const all = pending();
  const by = {};
  for (const j of all) by[j.lk] = (by[j.lk] || 0) + 1;
  const total = Object.values(S).flat().filter(l => l[0] !== 'N').length;
  console.log(`clips ok: ${Object.values(MAN).filter(m => m.ok).length}/${total}  pending: ${all.length}`, by);
  for (const [lk, L] of Object.entries(LOCK)) if (!lk.startsWith('_') && !L.locked) console.log(`  ${lk} not locked yet (needs --audition)`);
  return all.length;
}

// ---------------------------------------------------------------- main
async function once() {
  exhausted.clear();
  if (args.includes('--audition')) { try { await audition(); } catch (e) { if (e instanceof Hold) console.log('HOLD audition:', e.message, 'quota used up'); else throw e; } }
  const list = pending();
  const by = {};
  for (const j of list) (by[j.lk] ||= []).push(j);
  for (const [lk, jl] of Object.entries(by)) {
    try { await runSpeaker(lk, jl); }
    catch (e) { if (e instanceof Hold) console.log(`HOLD ${lk}: ${e.message} daily quota used up — waiting for reset, voice stays locked`); else console.log(`FAIL ${lk}: ${e.message}`); }
  }
  return status();
}
if (args.includes('--status')) { status(); process.exit(0); }
// --recut=<take file in scripts/takes>:<speaker>:<id,id,...>  re-cut a recorded take for exactly these lines (no TTS)
if (arg('recut')) {
  const [f, lk, ids] = arg('recut').split(':');
  const chunk = ids.split(',').map(id => { const m = id.match(/^(.*)_(\d+)$/), l = S[m[1]][+m[2]]; return { id, key: m[1], i: +m[2], who: l[0], text: l[1], emo: l[2], lk, h: lineHash(l[0], l[1]) }; });
  await cutAndSave(LOCK[lk], chunk, new Int16Array(new Uint8Array(fs.readFileSync(path.join(TAKES, f))).buffer));
  saveMan(); process.exit(0);
}
// --verify: transcribe every clip this pipeline made and reject the ones that do not say their line
if (args.includes('--verify')) {
  const ids = Object.keys(MAN).filter(id => MAN[id].ok && (!ONLY.length || ONLY.some(k => id.startsWith(k))) && (args.includes('--all') || /^gemini:/.test(MAN[id].v)));
  for (let s = 0; s < ids.length; s += 6) {
    const chunk = ids.slice(s, s + 6);
    const parts = [{ text: `Berikut ${chunk.length} klip suara berbahasa Indonesia/Jawa, berurutan. Tuliskan apa yang diucapkan di setiap klip, kata per kata. Jawab JSON array berisi ${chunk.length} string, tanpa penjelasan.` }];
    for (const id of chunk) parts.push({ inlineData: { mimeType: 'audio/mp3', data: fs.readFileSync(path.join(OUT, id + '.mp3')).toString('base64') } });
    const heard = await gemText(parts);
    if (!Array.isArray(heard)) { console.log('no transcript for', chunk.join(' ')); continue; }
    chunk.forEach((id, k) => {
      const m = id.match(/^(.*)_(\d+)$/), line = S[m[1]]?.[+m[2]];
      const sim = line ? similarity(line[1], heard[k] || '') : 0;
      const ok = sim >= 0.6 && recall(line[1], heard[k] || '') >= 0.75;
      console.log(`${ok ? 'ok ' : 'BAD'} ${id} sim=${sim.toFixed(2)} heard: "${(heard[k] || '').slice(0, 70)}"`);
      if (!ok) { MAN[id].ok = false; MAN[id].lastFail = +sim.toFixed(2); }
    });
    saveMan();
  }
  process.exit(0);
}
for (; ;) {
  const left = await once();
  if (!left || !args.includes('--wait')) break;
  // next midnight Pacific (08:00 UTC) + 10 min
  const now = new Date(), next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 8, 10));
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  const wait = Math.min(next - now, 3 * 3600e3);
  console.log(`${left} clips left. Sleeping ${(wait / 3600e3).toFixed(1)} h (quota resets ${next.toISOString()})`);
  await sleep(wait);
}
