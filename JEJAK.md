# Sate Kulit — catatan proyek

Game horor first-person web (Three.js, ES modules, tanpa build) ala simulasi kerja shift malam.
Prabo kerja di warung sate kulit Cak Darmo di Gang Kenari, Kayutangan, Malang. Kulit para korban menghantui yang memakannya.

## Struktur cerita (6 malam)
| Malam | Lokasi | Inti | Jatah (tanda) |
|---|---|---|---|
| 1 | Gang | Tutorial bakar + kipas, pelanggan Hadi/Yogi/Sari, Andik pertama | jahitan (Andik) |
| 2 | Gang | Jaket, Mita hantu di meja belakang, sosok di ujung gang | kupu (Mita) |
| 3 | Gang | Pelanggan tanpa wajah, gudang + buku catatan weton, dikejar | tahi lalat (Slamet) |
| 4 | Jalan Makam Kalisari | **Pompa petromaks**: kalau redup pocong mendekat. Pak Supri, Mbah Ginah (bayar kembang kamboja). Kuntilanak di beringin; ikuti Darmo → ritual genderuwo | singa (Yogi) |
| 5 | Gang, hujan | Pak Gatot cari Sari, freezer terbuka: kulit dijemur | hati (Sari) |
| 6 | Makam, Jumat Kliwon | Kembalikan 5 kulit dari kotak es ke pemiliknya, hadapi Darmo + genderuwo | — |

Akhir: 0 jatah dimakan = **Kulit Kembali**; 1–2 = **Bekas** (lari ke motor, 3 kali selah); ≥3 = **Kulit Baru** (motor tidak nyala).

## Berkas
- `src/script.js` semua teks/dialog (satu tempat). `src/story.js` sutradara per malam. `src/main.js` engine.
- `src/world.js` gang (group `W.gang`), `src/env.js` detail Malang, makam (group `W.makam`), langit, sorot cahaya. `G.setEnv('gang'|'makam')`.
- `src/post.js` post-processing (bloom, ACES, aberasi, vinyet, grain, uniform `fear`). Kualitas: Tinggi (bayangan) / Sedang / Rendah (tanpa post). Resolusi adaptif (`dynScale`).
- `src/tex.js` tekstur prosedural HD (canvas hingga 4x).

## Suara
- `node scripts/gen_voice.mjs [--force] [--only=key] [--engine=eleven|gemini] [--npc-gemini]` → `assets/voice/<key>_<i>.mp3`.
  ElevenLabs `eleven_v3` + `language_code: id` (Prabo = Will, hantu = Sarah/Callum/Bill/Brian, genderuwo = Adam, NPC = Roger/Bill/Liam/Jessica/Eric/Chris/Lily).
  Gemini TTS (gaya Jawa Malang) dipakai kalau `--npc-gemini`, tapi free tier cuma 10 request/hari per model.
- `node scripts/gen_sfx.mjs` → `assets/sfx/` (tawa kuntilanak, lolong anjing, gamelan, bambu, jeritan).
- Kunci API dibaca dari `Voice Lab/.env.local` saat jalan, tidak pernah disimpan di repo.

## Tes
Bot headless (playwright-core + swiftshader) memainkan malam 1–6 dan mencapai ketiga akhir. Aksi debug: `window.__game`, `__game.timeScale`.
