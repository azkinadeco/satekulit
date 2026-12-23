// Real horror ambience SFX via ElevenLabs Sound Effects (/v1/sound-generation).
// Usage: node scripts/gen_sfx.mjs [--force] [--only=name]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, 'assets/sfx'); fs.mkdirSync(OUT, { recursive: true });
const env = Object.fromEntries(fs.readFileSync('/Users/apple/Documents/CODING/Voice Lab/.env.local', 'utf8').split(/\r?\n/)
  .map(l => l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^['"]|['"]$/g, '').trim()]));
const keys = [env.ELEVENLABS_API_KEY, env.ELEVENLABS_API_KEY_2].filter(Boolean);
const args = process.argv.slice(2), FORCE = args.includes('--force');
const ONLY = ((args.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);

const SFX = {
  kunti_laugh: [3, 'Eerie high-pitched female ghost laughter echoing from a tree at night, slow and mocking, Indonesian kuntilanak horror, distant reverb, no music'],
  dog_howl: [3.5, 'Distant stray dog howling mournfully at night in a quiet village, faint wind, no music'],
  pocong_thump: [1.2, 'Single heavy dull thump of a body landing on dirt ground, close, with cloth rustle, horror foley, no music'],
  gamelan: [4, 'Faint distant Javanese gamelan melody drifting through fog at night, slow and haunting, heavy reverb'],
  bamboo: [3, 'Tall bamboo grove creaking and knocking in the night wind, eerie wooden groans, no music'],
  scream_ghost: [1.5, 'Sudden distorted shrieking ghost scream, jumpscare, close and harsh, no music'],
  scream_pocong: [1.5, 'Sudden choked rattling corpse groan turning into a shriek, horror jumpscare, no music'],
  scream_gw: [1.8, 'Deep monstrous growling roar of a giant hairy creature, sudden jumpscare, close, no music'],
  wind: [3, 'Cold night wind through a cemetery with rustling dry leaves, low and ominous, no music'],
};

for (const [name, [dur, prompt]] of Object.entries(SFX)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const f = path.join(OUT, name + '.mp3');
  if (!FORCE && fs.existsSync(f)) continue;
  let ok = false;
  for (const k of keys) {
    const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_96', {
      method: 'POST', headers: { 'xi-api-key': k, 'content-type': 'application/json' },
      body: JSON.stringify({ text: prompt, duration_seconds: dur, prompt_influence: 0.7 }),
    });
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(f, b); console.log('ok', name, b.length); ok = true; break; }
    console.log('fail', name, r.status, (await r.text()).slice(0, 120));
  }
  if (!ok) console.log('SKIPPED', name);
}
