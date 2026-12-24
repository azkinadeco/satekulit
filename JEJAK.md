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

## Suara (dikunci per karakter)
- `scripts/voices.lock.json`: satu engine/model/voice/style/seed per karakter. Entri `locked: true` tidak pernah diubah generator.
  - Cak Darmo DIKUNCI ke Gemini 2.5 Flash TTS + Algenib + teks gaya yang sama dengan 20 baris malam 1–3 yang disetujui (2026-12-23).
  - Prabo: diaudisi otomatis (Enceladus / Umbriel / Achird di Gemini 3.8 Flash TTS, dinilai Gemini 2.5 Flash), pemenangnya langsung dikunci.
- `node scripts/voice.mjs [--audition] [--wait] [--speaker=D] [--only=key] [--status] [--verify]` → batch pendek (8–10 baris). Take dipotong di SETIAP jeda, potongan ditranskrip (Gemini 3.8 Flash), lalu dikelompokkan ke baris yang paling cocok (DP alignment). Klip yang tidak cocok (<0.6) ditolak; tanpa transkrip = tidak diterima. Take disimpan di `scripts/takes/` dan dipakai ulang tanpa kuota.
- Gemini 3.x TTS membaca tag jeda ("[long pause]" jadi "lama sekali"): baris dipisah baris kosong saja.
- `assets/voice/manifest.json`: hash teks + voice tiap klip. Game hanya memutar klip yang hash-nya cocok dengan baris sekarang (baris yang diubah tampil teks saja sampai direkam ulang).
- Kuota gratis Gemini: 10 request/hari per model (reset tengah malam Pacific = 15.00 WIB). Kalau habis, generator HOLD dan `--wait` melanjutkan sendiri.
- `node scripts/gen_sfx.mjs` → `assets/sfx/` (ElevenLabs Sound Effects).
- Kunci API dibaca dari `Voice Lab/.env.local` saat jalan, tidak pernah disimpan di repo.

## Plot twist & akhir cerita (v3)
- Kebenaran: Agustus lalu Prabo (ojol) menabrak Mita di mulut Gang Kenari lalu kabur, dan dia menekan ingatannya. Darmo melihat semuanya, menyimpan helmnya, dan menulis lowongan khusus untuk Prabo. Sari adalah kakak Mita. "Sing mbaurekso" adalah Joko, anak Darmo, tumbal pesugihan 30 tahun lalu. Mbah Ginah adalah ibu Darmo ("kanggo putuku").
- Petunjuk (4): jepit kupu di spakbor motor (M1), selebaran saksi tabrak lari (M2), buku kas "utang: Mita" + "Joko anakku" (M3), helm di freezer (M5).
- 12 akhir (v4). Keputusan yang bercabang:
  - M3 gudang: masuk / tunggu; baca buku kas → sobek halaman (`flags.page`) / kembalikan. Masih di gudang saat Darmo pulang = **Stok Baru** (adegan dikuliti di meja gudang, `skinned()` di story.js).
  - M3 HP: balas Sari "jangan ke warung" (perlu sudah baca buku) → `flags.warned`: Sari selamat, korban M5 jadi Pak Hadi (tanda `parut`), Sari datang di M6.
  - M4: ikut truk Pak Supri → **Tumpangan** (truk itu kecelakaan 2009). Ikuti Darmo ke makam → `flags.followed`.
  - M5: lapor Pak Gatot. Dengan halaman buku → `flags.gatot` (Andik ponakannya); tanpa bukti → **Langganan** (Gatot langganan Darmo, kamu dikuliti). Helm: simpan / buang (`flags.denial`).
  - M6 pilihan akhir: Akui (≥3 petunjuk, tidak menyangkal) → **Pengakuan**, atau **Kakak** kalau Sari ada (dia yang menyebar lowongan) · "Joko!" → **Putu** · "Pak Gatot, sekarang!" → **Saksi** · Terima → **Penerus** · Lari: kalau menyangkal → **Malam Pertama** (loop), 0 jatah → **Kulit Kembali**, 1–2 → **Bekas**, ≥3 → **Kulit Baru**.
  - Akhir "mati" menyimpan save: tombol "Ulangi malam ini". Layar akhir menampilkan "Jalanmu" (keputusan yang diambil).
- Galeri akhir di lobby (`localStorage satekulit_endings`).

## Grafis & scare (v3)
- three r170 + `vendor/three/addons/environments/RoomEnvironment.js`. Semua material jadi PBR (`src/pbr.js`: normal + roughness map dari tekstur kanvas, env map malam, aspal basah saat hujan).
- `src/post.js`: SSAO (half res), bloom 2 level, depth of field saat dialog, ACES, aberasi, lens dirt, grain, distorsi "fear". Bayangan lampu + bayangan bulan (Tinggi), AO otomatis mati kalau FPS turun.
- `src/scare.js`: wajah horor prosedural hi-res, jumpscare lunge + stutter + flash, subliminal, hantu "di belakangmu", penampakan di sudut mata, foto dari belakang Prabo di HP, rambut dan kain kafan hantu, gerak patah-patah (twitch). Sutradara scare acak per malam di `story.js`.

## Tes
Bot headless (playwright-core + swiftshader) memainkan malam 1–6 dan mencapai ketiga akhir. Aksi debug: `window.__game`, `__game.timeScale`.
