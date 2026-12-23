// Voice pipeline for SATE KULIT (no robotic TTS):
//  • Prabo (B/T) + ghosts → ElevenLabs eleven_v3, language_code "id", acting tags. Key 1 → key 2 failover.
//  • Cak Darmo + NPCs → Gemini TTS (gemini-2.5-flash/pro preview) with a Javanese-Malang accent direction.
//    Free tier allows only ~10 requests a day, so each character's lines go in ONE request with long pauses,
//    and the audio is cut at the N-1 longest silences, then encoded to MP3 (lamejs).
// Usage: node scripts/gen_voice.mjs [--force] [--only=key1,key2] [--engine=eleven|gemini] [--speaker=D]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const lamejs = new Function(fs.readFileSync(require.resolve('lamejs/lame.min.js'), 'utf8') + '\nreturn lamejs;')();
const { S } = await import(pathToFileURL(path.join(ROOT, 'src/script.js')).href);
const OUT = path.join(ROOT, 'assets/voice');
fs.mkdirSync(OUT, { recursive: true });

const env = Object.fromEntries(fs.readFileSync('/Users/apple/Documents/CODING/Voice Lab/.env.local', 'utf8').split(/\r?\n/)
  .map(l => l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^['"]|['"]$/g, '').trim()]));
const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const arg = (n) => (args.find(a => a.startsWith(`--${n}=`)) || '').split('=')[1] || '';
const ONLY = arg('only').split(',').filter(Boolean);
const ENGINE = arg('engine');
const SPEAKER = arg('speaker');

// ---------------- casting ----------------
const ELEVEN = {
  B: { voice: 'bIHbv24MWmeRgasZH58o', stab: 0.5 },   // Will — young, relaxed male (Prabo)
  T: { voice: 'bIHbv24MWmeRgasZH58o', stab: 0.5 },
  M: { voice: 'EXAVITQu4vr4xnSDxMaL', stab: 0.3, tag: '[whispers]' },  // Sarah — Mita's ghost
  SR: { voice: 'EXAVITQu4vr4xnSDxMaL', stab: 0.3, tag: '[crying]' },
  A: { voice: 'N2lVS1w4EtoT3dr4eOWO', stab: 0.3, tag: '[whispers]' },  // Callum — husky
  YG: { voice: 'N2lVS1w4EtoT3dr4eOWO', stab: 0.3, tag: '[whispers]' },
  SL: { voice: 'pqHfZKP75CvOlQylNhV4', stab: 0.3, tag: '[whispers]' }, // Bill — old
  G: { voice: 'nPczCjzI2devNBz1zQrb', stab: 0.3, tag: '[whispers]' },  // Brian — deep
  GW: { voice: 'pNInz6obpgDQGcFmaJgB', stab: 0.3, tag: '[growls]' },   // Adam — dominant
  // NPCs (Gemini free tier allows only 10 takes a day; ElevenLabs v3 Indonesian is the fallback cast)
  D: { voice: 'CwhRBWXzGAHq8TQ4Fs17', stab: 0.5, npc: 1 },   // Roger — resonant, laid-back: Cak Darmo
  H: { voice: 'pqHfZKP75CvOlQylNhV4', stab: 0.5, npc: 1 },   // Bill — old: Pak Hadi
  Y: { voice: 'TX3LPaxmHKxFdv7VOQHJ', stab: 0.5, npc: 1 },   // Liam — energetic: Yogi
  S: { voice: 'cgSgspJ2msm6clMCkdW9', stab: 0.5, npc: 1 },   // Jessica — warm: Sari
  P: { voice: 'cjVigY5qzO86Huf0OWal', stab: 0.5, npc: 1 },   // Eric — steady: Pak Gatot
  SP: { voice: 'iP95p4xoKVk53GoZ742B', stab: 0.5, npc: 1 },  // Chris — down to earth: Pak Supri
  MB: { voice: 'pFZP5JQG7iQjIQuC4Bku', stab: 0.3, tag: '[whispers]', npc: 1 }, // Lily — Mbah Ginah
};
if (args.includes('--npc-gemini')) for (const k of Object.keys(ELEVEN)) if (ELEVEN[k].npc) delete ELEVEN[k];
const JAWA = 'logat Jawa Timur khas Malang yang medok, alami seperti orang asli, bukan pembaca berita';
const GEMINI = {
  D: { voice: 'Algenib', who: 'Cak Darmo', style: `lelaki Jawa umur 58 tahun, penjual sate, suara berat dan serak perokok, ramah di luar tapi ada nada licik dan dingin, ${JAWA}` },
  H: { voice: 'Schedar', who: 'Pak Hadi', style: `kakek tukang becak umur 65, suara tua serak dan pelan, ${JAWA}` },
  Y: { voice: 'Puck', who: 'Yogi', style: `pemuda ojol umur 27, ceria dan cepat, ${JAWA}` },
  S: { voice: 'Sulafat', who: 'Sari', style: 'perawat perempuan umur 26 dari Malang, hangat tapi cemas dan berbisik waspada, bahasa Indonesia sehari-hari dengan sedikit logat Jawa' },
  P: { voice: 'Alnilam', who: 'Gatot', style: 'polisi patroli umur 45, tegas tapi sopan, bahasa Indonesia dengan logat Jawa Timur' },
  SP: { voice: 'Achird', who: 'Supri', style: `sopir truk umur 40, gugup dan ketakutan, ${JAWA}` },
  MB: { voice: 'Gacrux', who: 'Mbah Ginah', style: `nenek sangat tua umur 85, suara lirih bergetar seperti berbisik, menyeramkan, ${JAWA}` },
  RADIO: { voice: 'Erinome', who: 'Penyiar', style: 'penyiar berita radio lokal Malang, jelas dan datar, bahasa Indonesia baku' },
};

// ---------------- helpers ----------------
const clean = (t) => t.replace(/\.\.\./g, '…').replace(/"/g, '');
const want = (key) => !ONLY.length || ONLY.includes(key);
const file = (key, i) => path.join(OUT, `${key}_${i}.mp3`);
const exists = (key, i) => fs.existsSync(file(key, i)) && fs.statSync(file(key, i)).size > 1500;

function jobs(engineMap) {
  const out = [];
  for (const [key, lines] of Object.entries(S)) {
    if (!want(key)) continue;
    lines.forEach(([who, text], i) => {
      if (!engineMap[who] || (SPEAKER && SPEAKER !== who)) return;
      if (!FORCE && exists(key, i)) return;
      out.push({ key, i, who, text });
    });
  }
  return out;
}

function tagFor(j) {
  const c = ELEVEN[j.who];
  if (c.tag) return c.tag + ' ';
  const t = j.text;
  if (/!/.test(t) && j.who === 'T') return '[scared] ';
  if (/tidak berkulit|merah|matanya|menelannya|gatal|langkah kaki|berdenyut|bergerak|tertawa|lebih dekat|mengunyah|tanpa suara/i.test(t)) return '[nervous] ';
  if (j.who === 'T' && /prolog|rantau|uang|butuh/i.test(j.key + t)) return '[sighs] ';
  if (j.who === 'T') return '[quietly] ';
  return '';
}

// ---------------- ElevenLabs ----------------
const elKeys = [env.ELEVENLABS_API_KEY, env.ELEVENLABS_API_KEY_2].filter(Boolean);
let elIdx = 0;
async function eleven(j) {
  const c = ELEVEN[j.who];
  const body = { text: tagFor(j) + clean(j.text), model_id: 'eleven_v3', language_code: 'id', voice_settings: { stability: c.stab, similarity_boost: 0.8 } };
  for (; elIdx < elKeys.length; elIdx++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${c.voice}?output_format=mp3_44100_96`, {
      method: 'POST', headers: { 'xi-api-key': elKeys[elIdx], 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const msg = await r.text();
    if (r.status === 401 || r.status === 402 || /quota/i.test(msg)) { console.log('key', elIdx + 1, 'out:', msg.slice(0, 120)); continue; }
    throw new Error(`HTTP ${r.status} ${msg.slice(0, 160)}`);
  }
  throw new Error('all ElevenLabs keys exhausted');
}

// ---------------- Gemini (batched) ----------------
const GM_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
async function geminiBatch(who, list) {
  const c = GEMINI[who];
  const lines = list.map(j => clean(j.text)).map(t => `${t}`).join('\n\n');
  const prompt = `Bacakan baris-baris dialog berikut sebagai ${c.style}. Setiap baris adalah kalimat terpisah: ` +
    `baca dengan emosi yang sesuai isi kalimat, lalu DIAM selama dua detik penuh sebelum baris berikutnya. ` +
    `Jangan membaca nomor atau keterangan apa pun, hanya dialognya.\n\n${lines}`;
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: c.voice } } } } };
  for (let attempt = 0; attempt < 8; attempt++) for (const model of GM_MODELS) {
    if (attempt) await new Promise(r => setTimeout(r, 35000));
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    const part = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part) { console.log(`  ${model} ok`); return new Int16Array(new Uint8Array(Buffer.from(part.inlineData.data, 'base64')).buffer); }
    console.log(`  ${model} failed: ${r.status} ${(j.error?.message || '').slice(0, 140)}`);
  }
  return null;
}

// cut 24 kHz PCM into `n` clips at the n-1 longest silent gaps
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
  // trim leading / trailing silence of the whole take
  let first = 0; while (first < frames && rms[first] < thr) first++;
  let last = frames - 1; while (last > 0 && rms[last] < thr) last--;
  const pts = [Math.max(0, first - 6), ...cuts.map(g => Math.round((g.st + g.en) / 2)), Math.min(frames, last + 10)];
  const clips = [];
  for (let i = 0; i < n; i++) {
    let a = pts[i], b = pts[i + 1];
    // shrink each clip to its own voiced part plus a little air
    while (a < b && rms[a] < thr) a++; while (b > a && rms[b - 1] < thr) b--;
    clips.push(pcm.subarray(Math.max(0, (a - 5) * win), Math.min(pcm.length, (b + 12) * win)));
  }
  return { clips, minGap: Math.min(...cuts.map(g => g.len)) * 0.02 };
}

function mp3(pcm, rate = 24000) {
  const enc = new lamejs.Mp3Encoder(1, rate, 64), out = [];
  for (let i = 0; i < pcm.length; i += 1152) { const b = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (b.length) out.push(Buffer.from(b)); }
  const e = enc.flush(); if (e.length) out.push(Buffer.from(e));
  return Buffer.concat(out);
}

// ---------------- run ----------------
let made = 0, failed = [];
if (ENGINE !== 'gemini') {
  for (const j of jobs(ELEVEN)) {
    try { const b = await eleven(j); fs.writeFileSync(file(j.key, j.i), b); made++; console.log('el', j.key, j.i, b.length); }
    catch (e) { failed.push(`${j.key}_${j.i}`); console.log('EL FAIL', j.key, j.i, e.message); if (/exhausted/.test(e.message)) break; }
  }
}
if (ENGINE !== 'eleven') {
  const all = jobs(GEMINI);
  const by = {};
  for (const j of all) (by[j.who] ||= []).push(j);
  for (const [who, list] of Object.entries(by)) {
    // at most 20 lines per request keeps the take short enough to stay consistent
    for (let s = 0; s < list.length; s += 20) {
      const chunk = list.slice(s, s + 20);
      console.log(`gemini ${who} ×${chunk.length}`);
      const takeFile = path.join(ROOT, 'scripts', 'takes', `${who}_${s}_${chunk.length}.pcm`);
      let pcm = null;
      if (fs.existsSync(takeFile) && !args.includes('--retake')) pcm = new Int16Array(new Uint8Array(fs.readFileSync(takeFile)).buffer);
      else pcm = await geminiBatch(who, chunk);
      if (!pcm) { failed.push(...chunk.map(j => `${j.key}_${j.i}`)); continue; }
      fs.mkdirSync(path.dirname(takeFile), { recursive: true }); fs.writeFileSync(takeFile, Buffer.from(pcm.buffer));
      const sp = splitPCM(pcm, chunk.length);
      if (!sp) { console.log('  split failed (not enough pauses)'); failed.push(...chunk.map(j => `${j.key}_${j.i}`)); continue; }
      console.log(`  take ${(pcm.length / 24000).toFixed(1)}s, smallest cut gap ${sp.minGap.toFixed(2)}s`);
      chunk.forEach((j, k) => { const b = mp3(sp.clips[k]); fs.writeFileSync(file(j.key, j.i), b); made++; console.log(`  ${j.key}_${j.i} ${(sp.clips[k].length / 24000).toFixed(1)}s  "${j.text.slice(0, 40)}"`); });
    }
  }
}
console.log({ made, failed: failed.length, list: failed.join(',') });
