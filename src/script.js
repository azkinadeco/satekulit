// SATE KULIT — every spoken / written line of the game lives here.
// Speaker codes: D Cak Darmo · B Prabo (spoken) · T Prabo (thought) · H Pak Hadi · Y Mas Yogi · S Mbak Sari
// P Pak Gatot (polisi) · SP Pak Supri (sopir truk) · MB Mbah Ginah · RADIO
// M Mita (arwah) · A Andik (arwah) · SL Pak Slamet (arwah) · YG Yogi (arwah) · SR Sari (arwah)
// G arwah tanpa wajah · GW sing mbaurekso · J Joko kecil (arwah) · N narasi (tanpa suara)
// Optional third item = acting direction for the voice (scared, whisper, sad, angry, cold, warm, crying, panic)
// Voice files: assets/voice/<key>_<index>.mp3 + manifest.json (scripts/voice.mjs, voices locked in scripts/voices.lock.json)

export const NAMES = {
  D: 'Cak Darmo', B: 'Prabo', T: 'Prabo', H: 'Pak Hadi', Y: 'Mas Yogi', S: 'Mbak Sari', P: 'Pak Gatot',
  SP: 'Pak Supri', MB: 'Mbah Ginah', RADIO: 'Radio', M: 'Perempuan', A: '???', SL: '???', YG: '???', SR: '???',
  G: '???', GW: '???', J: 'Joko', N: '',
};
export const GHOSTS = ['M', 'A', 'SL', 'YG', 'SR', 'G', 'GW', 'J'];

export const S = {
  // ---------------- PROLOG ----------------
  prolog: [
    ['N', 'Malang. Musim hujan.'],
    ['T', 'Namaku Prabo. Mahasiswa rantau dari Kediri. Kiriman dari rumah telat tiga bulan.'],
    ['T', 'Di grup loker kampus ada satu lowongan. Pegawai malam, Warung Sate Kulit Cak Darmo. Gaji harian, dapat makan.'],
    ['T', 'Tidak ada yang berkomentar di postingan itu. Tapi aku butuh uang.'],
    ['T', 'Agustus kemarin aku sempat narik ojol. Sekarang nggak lagi. Aku... nggak terlalu ingat kenapa berhenti.', 'quiet'],
  ],
  n1_motor: [
    ['T', 'Spakbor depan motorku penyok. Sejak kapan?', 'quiet'],
    ['T', 'Ada jepit rambut kupu-kupu nyangkut di situ. Punya siapa ini?', 'scared'],
    ['T', 'Aku nggak pernah nabrak apa-apa. Aku yakin.', 'nervous'],
  ],

  // ---------------- MALAM 1 · GANG KENARI ----------------
  n1_meet: [
    ['D', 'Lho, iki Prabo, ta? Ayo, Le, mlebu. Ayas Darmo. Celuk Cak wae.'],
    ['B', 'Nggih, Cak. Saya siap kerja.'],
    ['D', 'Gampang kok. Tusukan kulit mentah onok nang kotak es, mburi gerobak.'],
    ['D', 'Bakar nang panggangan. Arange dikipasi terus, ojok sampek mati.'],
    ['D', 'Balik satene pas wis kuning. Ojok sampek gosong.'],
    ['D', 'Nek wis mateng, deleh piring. Takon pelanggan: bumbu kacang opo kecap, lontong opo sego.'],
  ],
  n1_andik: [
    ['B', 'Pegawai sebelumnya ke mana, Cak?'],
    ['D', 'Andik? Mulih kampung.'],
    ['D', 'Wis suwe.'],
    ['D', 'Wis, ayas lungguh nang mburi. Nek bingung, celuk ae.'],
  ],
  hadi_order: [
    ['H', 'Lho, pegawai anyar ta? Cak Darmo endi?'],
    ['H', 'Sate kulit siji, Le. Bumbu kacang, karo lontong.'],
  ],
  hadi_served: [
    ['H', 'Wuenak. Kulit Cak Darmo iki gak onok tandinge sak Ngalam.'],
    ['H', 'Lho, Le. Rupamu kok koyok tau weruh. Agustus wingi, nang mulut gang kene...'],
    ['H', 'Ah, mbuh. Mripatku wis tuwek.'],
  ],
  yogi_order: [
    ['Y', 'Malam, Mas! Habis narik, laper pol.'],
    ['Y', 'Sate kulit satu. Pakai kecap, sama nasi ya.'],
  ],
  yogi_served: [
    ['Y', 'Nah, ini dia. Lihat tatoku, Mas? Singa. Arek Malang harus galak.'],
    ['Y', 'Habis ini narik lagi. Ada orderan ke arah Pasar Besar. Jam segini, aneh juga.'],
  ],
  sari_order: [
    ['S', 'Malam. Aku Sari, perawat, baru pulang shift.'],
    ['S', 'Sate kulit, kecap, lontong ya.'],
  ],
  sari_served: [
    ['S', 'Kamu pegawai baru, ya?'],
    ['S', 'Andik dulu juga baru. Persis kayak kamu. Hati-hati, ya.'],
  ],
  n1_radio: [
    ['RADIO', 'Berita malam. Polisi masih mencari Mita Ayu Lestari, sembilan belas tahun, mahasiswi.'],
    ['RADIO', 'Mita terakhir terlihat di kawasan Kayutangan tiga minggu lalu. Ciri khusus: tato kupu-kupu di pergelangan tangan.'],
  ],
  n1_cat: [
    ['T', 'Kucing itu mendesis ke arah kotak es. Bulunya berdiri semua.'],
  ],
  n1_close: [
    ['D', 'Wis, tutup. Kerjamu apik, Le.'],
    ['D', 'Iki jatahmu. Kulit spesial. Gak tak dol nang pelanggan.'],
    ['D', 'Nakam sik, Le. Mumpung anget.'],
  ],
  n1_eat: [
    ['T', 'Gurih. Tapi alot. Ada benang kecil di dalam potongannya.'],
    ['T', 'Seperti bekas jahitan.'],
    ['D', 'Piye? Enak, ta?'],
  ],
  n1_toss: [
    ['T', 'Aku tidak lapar. Saat Cak Darmo menyalakan rokok, satenya kubuang ke selokan.'],
    ['D', 'Lho, wis entek? Cepet men.'],
  ],

  // ---------------- MALAM 2 ----------------
  n2_meet: [['D', 'Teko, Le. Wingi enak turune?']],
  n2_meet_ate: [
    ['B', 'Lumayan, Cak. Tapi badan saya gatal semua.'],
    ['D', 'Biasa. Hawa Malang. Mengko yo ilang dhewe.'],
  ],
  n2_meet_toss: [
    ['B', 'Lumayan, Cak.'],
    ['D', 'Yo wis. Ayo kerjo.'],
  ],
  n2_jacket: [
    ['T', 'Ada jaket ojol hijau tergantung di dinding belakang. Seperti punya Mas Yogi.'],
    ['D', 'Iku? Nemu nang dalan. Sopo ngerti onok sing nggoleki.'],
  ],
  n2_mark: [
    ['T', 'Ada gambar di kulit ini. Garis biru, seperti sayap. Kupu-kupu?'],
    ['T', 'Itu tato.'],
  ],
  hadi2_order: [
    ['H', 'Yogi gak mampir, Le? Biasane jam semene wis nang kene.'],
    ['H', 'Sate kulit, kecap, sego.'],
  ],
  hadi2_served: [['H', 'Aneh. Motore Yogi jare ditemokno nang Pasar Besar. Wonge gak onok.']],
  mita_order: [
    ['M', 'Sate kulit...', 'whisper'],
    ['M', 'Tanpa bumbu.', 'whisper'],
    ['M', 'Kamu nggak berhenti, Bo. Malam itu kamu nggak berhenti.', 'crying'],
  ],
  mita_gone: [
    ['T', 'Dia sudah tidak ada. Bangkunya basah. Dingin.', 'scared'],
    ['T', 'Dia tahu namaku. Aku nggak pernah kenal dia. Kan?', 'nervous'],
  ],
  n2_flyer: [
    ['N', 'DICARI SAKSI — TABRAK LARI, MULUT GANG KENARI, 14 AGUSTUS, ±02.30'],
    ['N', 'Korban perempuan, 19 th. Pelaku: motor matic hitam, kabur ke arah Kayutangan.'],
    ['T', 'Motor matic hitam. Motorku matic hitam.', 'scared'],
    ['T', 'Banyak motor matic hitam di Malang. Banyak.', 'nervous'],
  ],
  sari2_order: [
    ['S', 'Prabo. Tadi kamu ngomong sama siapa di meja belakang?'],
    ['S', 'Aku dari tadi nggak lihat siapa-siapa. Sate kulit, kacang, lontong.'],
  ],
  sari2_served: [
    ['S', 'Kamu pucat. Kamu makan jatah dari Cak Darmo?'],
    ['S', 'Nanti kita ngobrol. Jangan di sini.'],
  ],
  n2_figure: [
    ['T', 'Ada orang berdiri di bawah lampu jalan.'],
    ['T', 'Merah. Basah. Tidak berkulit.'],
  ],
  n2_radio: [
    ['RADIO', 'Sebuah sepeda motor milik pengemudi ojek daring ditemukan di dekat Pasar Besar.'],
    ['RADIO', 'Pemiliknya, Yogi Pratama, dua puluh tujuh tahun, belum diketahui keberadaannya.'],
  ],
  n2_close: [['D', 'Jatahmu, Le. Iki luwih alus tinimbang wingi.']],
  n2_eat: [
    ['T', 'Lembut. Di satu potong ada tinta biru. Garis-garis seperti sayap.'],
    ['T', 'Ada suara perempuan. Dari dalam mulutku sendiri.'],
    ['M', 'Kembalikan...'],
  ],
  n2_toss: [
    ['T', 'Kubungkus dengan plastik, kubuang ke tempat sampah.'],
    ['T', 'Plastiknya bergerak sedikit.'],
  ],

  // ---------------- MALAM 3 ----------------
  n3_meet: [
    ['D', 'Le, ayas metu sik. Tuku areng nang Pasar Besar.'],
    ['D', 'Jogo warung yo. Siji wae: ojok mlebu gudang.'],
  ],
  n3_poster: [
    ['T', 'Poster baru di dinding. Yogi Pratama. Pakai jaket hijau.'],
    ['T', 'Jaket yang sama dengan yang digantung Cak Darmo.'],
  ],
  hadi3_order: [
    ['H', 'Le. Rungokno. Wingi isuk jam telu, aku weruh Yogi mlebu gang iki.'],
    ['H', 'Gak metu maneh.'],
    ['H', 'Aku gak bakal mangan nang kene maneh. Kowe yo ojok suwe-suwe.'],
  ],
  g_order: [
    ['G', 'Mas...'],
    ['G', 'Kulitku... endi?'],
  ],
  sari3_order: [
    ['S', 'Prabo, dengar. Andik dulu cerita ke aku.'],
    ['S', 'Tiap malam dia dikasih jatah kulit sama Cak Darmo. Habis itu kulitnya gatal, mengelupas.'],
    ['S', 'Terus dia hilang. Jangan makan jatahnya. Apa pun yang terjadi.'],
    ['S', 'Sate kulit, kecap, nasi. Aku harus pura-pura normal.'],
  ],
  sari3_served: [['S', 'Buku kas Cak Darmo. Andik bilang semuanya ada di situ.']],
  n3_gudang: [['T', 'Pintu gudang tidak terkunci. Cak Darmo belum kembali.']],
  n3_ledger: [
    ['N', 'BUKU KAS — WARUNG SATE KULIT'],
    ['N', 'Andik. Selasa Kliwon. Lunas.'],
    ['N', 'Mita. Jumat Legi. Lunas.'],
    ['N', 'Slamet. Senin Pahing. Lunas.'],
    ['N', 'Yogi. Rabu Wage. Lunas.'],
    ['N', 'Sari. Kamis Pon. ...'],
    ['N', 'Prabo. Jumat Kliwon. Utang: Mita. Nyawa diganti nyawa.'],
    ['N', 'Di halaman belakang, tulisan lain: "Joko, anakku. Ngapuranen bapak."'],
    ['N', 'Catatan di pojok halaman: "Sing mangan, sing dienteni."'],
    ['T', 'Utang? Aku punya utang apa sama Mita?', 'scared'],
    ['T', 'Dan Mbak Sari ada di daftar berikutnya.', 'scared'],
  ],
  n3_steps: [['T', 'Langkah kaki dari arah gang. Dia kembali.']],
  n3_caught: [
    ['D', 'Le.'],
    ['D', 'Ayas wis ngomong. Ojok mlebu gudang.'],
    ['D', 'Metu. Saiki.'],
  ],
  n3_back: [
    ['D', 'Gak onok opo-opo, ta, Le?'],
    ['B', 'Ng... nggak, Cak.'],
  ],
  n3_radio: [
    ['RADIO', 'Juru parkir Kayutangan, Slamet, lima puluh empat tahun, dilaporkan hilang sejak sepuluh hari lalu.'],
    ['RADIO', 'Ciri khusus: tahi lalat besar di pipi kanan.'],
  ],
  n3_close: [['D', 'Nakam, Le. Nek onok bintik ireng, iku bumbu. Hehe.']],
  n3_eat: [
    ['T', 'Ada bintik hitam besar di satu potong. Bulat. Menonjol.'],
    ['T', 'Seperti tahi lalat.'],
    ['SL', 'Pipiku...'],
  ],
  n3_toss: [
    ['T', 'Aku pura-pura mengunyah. Satenya kusembunyikan di saku jaket.'],
    ['T', 'Sakuku terasa hangat. Dan berdenyut.'],
  ],

  // ---------------- MALAM 4 · LAPAK DEKAT MAKAM ----------------
  n4_card: [
    ['N', 'Cak Darmo menyuruhku datang ke alamat baru.'],
    ['N', 'Jalan kecil di pinggir kota. Di sebelahnya, makam tua.'],
  ],
  n4_meet: [
    ['D', 'Gang wis panas, Le. Polisi takon-takon. Hadi cangkeme bocor.'],
    ['D', 'Mulai bengi iki, awake dhewe dodolan nang kene.'],
    ['B', 'Di sebelah kuburan, Cak? Siapa yang mau beli?'],
    ['D', 'Pelanggane teko dhewe. Percoyo ae.'],
    ['D', 'Siji maneh. Petromake ojok sampek mati. Pompanen terus.'],
    ['D', 'Nek peteng, sing nang makam iso nyedhak.'],
  ],
  supri_order: [
    ['SP', 'Lho, onok sate nang kene? Lapo dodolan nang kene, Mas? Kene iki angker.'],
    ['SP', 'Sate kulit siji, kecap, sego. Cepet yo, aku gak wani suwe-suwe.'],
  ],
  supri_served: [
    ['SP', 'Wingi aku liwat kene, onok pocongan ngadeg nang pinggir dalan.'],
    ['SP', 'Wis, aku budhal. Ojok noleh nang makam yo, Mas.'],
  ],
  ginah_order: [
    ['MB', 'Le... Mbah tuku sate. Kanggo putuku.'],
    ['MB', 'Putuku seneng sate kulit. Kacang, lontong.'],
  ],
  ginah_served: [
    ['MB', 'Matur suwun, Le. Iki bayarane.'],
    ['T', 'Dia menaruh sesuatu di meja. Bukan uang. Tiga kuntum bunga kamboja.'],
    ['T', 'Dia berjalan masuk ke makam. Tanpa suara langkah.'],
  ],
  n4_pocong: [['T', 'Di pinggir jalan. Putih. Terbungkus. Diikat di kepala.']],
  n4_pocong2: [['T', 'Dia lebih dekat. Setiap kali lampunya meredup, dia lebih dekat.']],
  n4_kunti: [['T', 'Ada yang tertawa di pohon beringin. Suara perempuan.']],
  n4_darmo_go: [
    ['D', 'Le, ayas mlebu makam sik. Nyekar.'],
    ['D', 'Jogo petromake. Ojok melu.'],
  ],
  n4_follow: [['T', 'Dia membawa bungkusan plastik. Bau anyir. Aku harus lihat.']],
  n4_ritual: [
    ['D', 'Joko... anakku. Iki jatahmu. Kulit seger.', 'warm'],
    ['GW', 'Kurang...', 'growl'],
    ['D', 'Sabar, Le. Jumat Kliwon. Bocah sing nabrak arek wedok iku wis tak siapne.', 'cold'],
    ['T', 'Anaknya? Makhluk itu... anaknya?', 'whisper'],
    ['T', 'Dan... bocah yang nabrak siapa?', 'whisper'],
  ],
  n4_seen: [['T', 'Matanya. Merah. Dia melihatku.']],
  n4_back: [
    ['D', 'Lho, kowe nang kene ae, ta, Le? Apik.'],
    ['D', 'Mbah seneng karo kowe.'],
  ],
  n4_close: [['D', 'Jatahmu. Malam iki kulit singo. Hehe.']],
  n4_eat: [
    ['T', 'Ada gambar kepala singa di potongan terakhir.'],
    ['T', 'Mas Yogi. Tatonya. Aku menelannya.'],
    ['YG', 'Balekno...'],
  ],
  n4_toss: [
    ['T', 'Kulempar satenya ke balik pagar makam saat dia menoleh.'],
    ['T', 'Dari kegelapan, terdengar sesuatu mengunyah.'],
  ],

  // ---------------- MALAM 5 · GANG, HUJAN ----------------
  n5_meet: [
    ['D', 'Balik nang gang maneh, Le. Udan. Sepi.'],
    ['D', 'Arang teles, gampang mati. Kipasono sing sregep.'],
  ],
  n5_poster: [['T', 'Poster baru. Basah. Mbak Sari.']],
  gatot_order: [
    ['P', 'Malam, Mas. Saya Gatot, patroli. Sate kulit satu, kacang, lontong.'],
    ['P', 'Ada dua laporan orang hilang. Ojol, Yogi Pratama. Dan perawat, Sari. Tato hati kecil di leher.'],
    ['P', 'Dua-duanya sering makan di sini.'],
  ],
  gatot_darmo: [['D', 'Gak kenal, Pak. Pelanggan akeh. Rupane podo kabeh.']],
  gatot_served: [
    ['P', 'Kalau ingat sesuatu, lapor ke pos ya, Mas.'],
    ['P', 'Kulitnya enak. Kenyal sekali.'],
  ],
  n5_close: [
    ['D', 'Sakdurunge kerjo maneh, nakam sik.'],
    ['D', 'Jatahmu. Kulit sing wingi ngomong akeh. Hehe.'],
  ],
  n5_eat: [
    ['T', 'Ada gambar hati kecil di potongan itu.'],
    ['T', 'Mbak Sari. Dia yang memperingatkanku. Dan aku menelannya.'],
    ['SR', 'Prabo... kenapa...'],
  ],
  n5_toss: [
    ['T', 'Ada gambar hati kecil. Mbak Sari.'],
    ['T', 'Kusimpan satenya di saku. Aku tidak akan memakannya. Tidak dia.'],
  ],
  n5_freezer: [['D', 'Stok entek, Le. Jupuken nang freezer, nang gudang. Iki kuncine.']],
  n5_open: [
    ['T', 'Kantong plastik. Baju. Helm hijau. Seragam perawat. KTP.', 'scared'],
    ['T', 'Mita Ayu Lestari.', 'whisper'],
  ],
  n5_helmet: [
    ['T', 'Di dasar freezer ada helm. Kacanya retak. Ada darah kering.', 'scared'],
    ['T', 'Stiker di belakangnya... stiker kampusku. Ini helmku.', 'panic'],
    ['T', 'Agustus. Hujan. Aku ngebut ngejar orderan. Ada yang nyeberang. Bunyi... bunyi itu.', 'crying'],
    ['T', 'Aku nggak berhenti.', 'crying'],
  ],
  n5_reveal: [
    ['D', 'Wis eling, Le?', 'cold'],
    ['D', 'Mbengi iku ayas weruh kabeh. Kowe ngebut. Arek wedok iku mencelat. Kowe minggat.', 'cold'],
    ['D', 'Ayas sing ngresiki. Ayas sing nyimpen helmmu. Ayas sing nulis lowongan iku. Kanggo kowe thok.', 'cold'],
    ['D', 'Warung iki laris telung puluh taun. Gak mergo bumbu.'],
    ['D', 'Sing nang makam iku Joko, anakku. Telung puluh taun kepungkur ayas golek pesugihan. Sing dadi tumbal... anakku dhewe.', 'sad'],
    ['D', 'Saiki dheweke njaluk kulit. Saben sasi.', 'cold'],
    ['D', 'Tapi kulit sing dipangan, mesti nggoleki sing mangan.'],
    ['D', 'Arwahe gak nggoleki ayas. Nggoleki sopo sing nguntal kulite.'],
    ['B', 'Cak... iku kulit manusia?'],
    ['D', 'Kulit yo kulit, Le. Enak, ta?'],
    ['D', 'Sesuk Jumat Kliwon. Nang makam. Kowe kudu teko.'],
    ['D', 'Nek gak teko, kulitmu sing teko dhewe.'],
  ],

  // ---------------- MALAM 6 · JUMAT KLIWON, MAKAM ----------------
  n6_start: [
    ['T', 'Aku datang. Bukan untuk Cak Darmo. Untuk mereka.'],
    ['T', 'Lapaknya menyala sendiri. Lima sosok menunggu di antara nisan.'],
    ['T', 'Kulit mereka ada di kotak es. Aku harus mengembalikannya ke pemilik yang benar.'],
  ],
  a6: [['A', 'Dengkulku... bekas jahitan... balekno...']],
  m6: [['M', 'Kupu-kupu... di tanganku...']],
  sl6: [['SL', 'Tahi lalat... nang pipiku...']],
  yg6: [['YG', 'Singoku... endi singoku...']],
  sr6: [['SR', 'Prabo... hati kecil... di leherku...']],
  ok6: [['G', 'Matur suwun...']],
  bad6: [['G', 'DUDU IKU!']],
  n6_darmo: [
    ['D', 'Kowe mbalekno kulite?! Bocah gendeng!', 'angry'],
    ['D', 'Joko! Iki bocahe! Sing nabrak Mita! Pangan!', 'angry'],
  ],
  n6_offer: [
    ['D', 'Utowo...', 'cold'],
    ['D', 'Gantenono ayas, Le. Dodolo sate. Golekno Joko kulit saben sasi.', 'cold'],
    ['D', 'Joko gak bakal mangan kowe. Kowe gak bakal dipenjara. Gak onok sing ngerti.', 'warm'],
  ],
  n6_confess: [
    ['B', 'Aku yang nabrak Mita.', 'crying'],
    ['B', 'Aku ngebut. Aku takut. Aku pergi. Aku pura-pura lupa.', 'crying'],
    ['B', 'Maaf. Maafkan aku, Mita.', 'crying'],
    ['M', 'Akhirnya... kamu bilang.', 'whisper'],
  ],
  n6_joko: [
    ['B', 'Joko!', 'panic'],
    ['GW', 'Jo... ko...', 'growl'],
    ['B', 'Itu namamu, kan? Bapakmu yang bikin kamu begini!', 'panic'],
    ['D', 'Ojok, Le! Ojok dirungokno!', 'panic'],
  ],
  n6_accept: [
    ['B', 'Aku... aku nggak mau dipenjara.', 'quiet'],
    ['D', 'Pinter, Le.', 'warm'],
  ],
  n6_clean: [
    ['T', 'Makhluk itu menunduk. Tapi bukan ke arahku.'],
    ['GW', 'Iki... dudu sing mangan.'],
    ['D', 'Ojok, Mbah! Aku sing ngei mangan kowe telung puluh taun!'],
  ],
  n6_left: [
    ['T', 'Tapi masih ada yang tertinggal. Di dalam tubuhku. Kulit yang kumakan.'],
    ['T', 'Mereka datang untuk mengambilnya. Lari ke motor. Sekarang!'],
  ],
  n6_motor_fail: [['T', 'Tidak mau menyala. Tidak mau menyala!']],
  end_confess: [
    ['N', 'Subuh. Adzan terdengar dari kampung di seberang makam.'],
    ['N', 'Lima sosok itu berjalan masuk ke kabut. Yang terakhir menoleh. Perempuan dengan tato kupu-kupu.'],
    ['N', 'Pagi itu Prabo berjalan kaki ke Polsek Klojen dan menceritakan semuanya. Termasuk malam 14 Agustus.'],
    ['T', 'Delapan tahun. Setiap malam di sel, aku masih mencium bau arang.', 'quiet'],
    ['N', 'Setahun kemudian, warung sate kulit di Gang Kenari buka lagi.'],
    ['N', 'Penjualnya seorang nenek. Ia menyapa setiap pemuda yang lewat.'],
    ['MB', 'Le... golek kerjo? Mbah butuh pegawai. Putuku luwe.', 'whisper'],
  ],
  end_clean: [
    ['N', 'Subuh. Polisi menemukan lapak itu pagi harinya. Lima kulit manusia, terlipat rapi di atas meja.'],
    ['N', 'Cak Darmo tidak pernah ditemukan. Hanya kulitnya, tergantung di dahan beringin.'],
    ['T', 'Aku pulang ke Kediri. Aku pikir semuanya selesai.', 'quiet'],
    ['N', 'Tiga bulan kemudian, pukul 02.30, ponsel Prabo bergetar. Nomor tidak dikenal.'],
    ['M', 'Kamu masih belum bilang ke mereka, Bo.', 'whisper'],
    ['N', 'Di pergelangan tangannya, pelan-pelan, muncul garis biru. Sayap kupu-kupu.'],
  ],
  end_scar: [
    ['N', 'Tiga bulan kemudian. Kediri.'],
    ['T', 'Aku lolos. Aku pikir semuanya sudah selesai.', 'quiet'],
    ['T', 'Tapi tiap malam, gambar baru muncul di kulitku. Garis biru. Bintik hitam. Bekas jahitan.', 'scared'],
    ['N', 'Ibunya mengetuk pintu kamar mandi. "Le, sejak kapan kowe tatoan?"'],
    ['T', 'Kulitku bukan kulitku lagi.', 'whisper'],
    ['G', 'Kembalikan...', 'whisper'],
  ],
  end_new: [
    ['N', 'Satu bulan kemudian. Gang Kenari, Malang.'],
    ['N', 'Poster baru di dinding: PRABO, dua puluh tahun, mahasiswa. Hilang.'],
    ['D', 'Lho, iki pegawai anyar, ta? Ayo, Le, mlebu.', 'warm'],
    ['D', 'Iki jatahmu. Kulit spesial. Gak tak dol nang pelanggan.', 'warm'],
    ['N', 'Pegawai baru itu mengangkat tusukan pertama. Ada suara kecil dari dalam sate.'],
    ['T', 'Jangan... dimakan...', 'whisper'],
  ],
  end_heir: [
    ['N', 'Satu tahun kemudian. Gang Kenari, Malang.'],
    ['N', 'Warung sate kulit itu masih buka. Penjualnya muda, pendiam, selalu memakai peci.'],
    ['B', 'Lho, iki pegawai anyar, ta? Ayo, Mas, mlebu. Celuk aku Cak Prabo.', 'cold'],
    ['B', 'Gampang kok. Siji wae: ojok mlebu gudang.', 'cold'],
    ['N', 'Di bangku belakang, seorang nenek tersenyum. Ia membayar dengan bunga kamboja.'],
    ['MB', 'Apik, Le. Saiki kowe sing nyekar.', 'whisper'],
  ],
  end_joko: [
    ['N', 'Makhluk itu berhenti. Nama itu sudah tiga puluh tahun tidak dipanggil siapa pun.'],
    ['GW', 'Ba... pak...', 'growl'],
    ['N', 'Ia berbalik. Cak Darmo berteriak satu kali sebelum tanah di bawah beringin menutup.'],
    ['N', 'Bulu-bulu hitam itu rontok seperti abu. Yang tersisa hanya anak laki-laki, sepuluh tahun, telanjang kaki.'],
    ['J', 'Matur suwun, Mas. Aku wis oleh mulih.', 'warm'],
    ['N', 'Prabo berjalan keluar makam saat langit mulai terang. Di gerbang, seorang nenek berdiri menunggu.'],
    ['MB', 'Putuku... endi putuku, Le?', 'cold'],
  ],


  // ---------------- v4 · BRANCHES ----------------
  // Malam 3 · gudang
  n3_tear: [['T', 'Kusobek halaman itu pelan-pelan. Kulipat. Kuselipkan di dompet.', 'nervous']],
  n3_leave_page: [['T', 'Kukembalikan bukunya persis seperti tadi. Jangan sampai dia curiga.', 'nervous']],
  n3_whistle: [['T', 'Siulan. Dari ujung gang. Lagu campursari. Dia pulang.', 'scared']],
  n3_back_page: [
    ['D', 'Gak onok opo-opo, ta, Le?', 'cold'],
    ['B', 'Ng... nggak, Cak.'],
    ['D', 'Kok klambimu ambune gudang?', 'cold'],
    ['D', 'Yo wis. Kerjo maneh.', 'cold'],
  ],
  // death in the gudang
  death_grab: [
    ['D', 'Le.', 'cold'],
    ['D', 'Ayas wis ngomong. Ojok mlebu gudang.', 'cold'],
  ],
  death_table: [
    ['T', 'Aku nggak bisa gerak. Tangan dan kakiku diikat ke meja.', 'panic'],
    ['D', 'Ssst. Ojok obah, Le. Kulit enom iku gampang suwek.', 'cold'],
    ['T', 'Cak... tolong, Cak... aku nggak bilang siapa-siapa!', 'panic'],
    ['D', 'Pelanggan sesuk mesti seneng. Kenyal.', 'warm'],
  ],
  end_stok: [
    ['N', 'Malam berikutnya, warung sate kulit di Gang Kenari buka seperti biasa.'],
    ['N', 'Pegawai baru datang dari grup loker kampus. Namanya Dimas.'],
    ['D', 'Lho, iki Dimas, ta? Ayo, Le, mlebu. Celuk Cak wae.', 'warm'],
    ['N', 'Di dinding, poster baru: PRABO, 20 th, mahasiswa. Bekas luka kecil di dagu.'],
    ['N', 'Malam itu, salah satu tusuk sate kulit punya bekas luka kecil.'],
  ],
  // Malam 3 · balasan ke Sari
  sari_warned: [['T', 'Kalau namanya di buku itu, berarti dia yang berikutnya.', 'nervous']],
  // Malam 4 · Pak Supri
  supri_offer: [
    ['SP', 'Mas. Rungokno aku.', 'quiet'],
    ['SP', 'Iki dudu panggonan dodolan. Melu aku ae. Tak terno nang kota. Truk e nang ngarep.', 'quiet'],
  ],
  supri_ride: [
    ['N', 'Kabin truk itu bau solar dan bunga melati.'],
    ['SP', 'Wis, Mas. Ojok noleh mburi yo.', 'quiet'],
    ['T', 'Di kaca spion, bak truknya penuh bungkusan kain putih. Diikat di kepala dan kaki.', 'scared'],
    ['SP', 'Iku muatanku. Saben bengi aku liwat kene. Saben bengi aku nabrak tembok makam iku.', 'cold'],
    ['T', 'Pak... remnya, Pak! Pak Supri!', 'panic'],
  ],
  end_tumpangan: [
    ['N', 'Pagi harinya, warga menemukan bangkai truk di tembok Makam Kalisari.'],
    ['N', 'Truk itu sudah berkarat. Polisi bilang kecelakaannya terjadi tahun 2009. Sopirnya meninggal di tempat.'],
    ['N', 'Tapi di kursi penumpang ada seorang pemuda. Masih hangat. Tanpa kulit.'],
    ['D', 'Wis tak omongi, Le. Pelanggane teko dhewe.', 'cold'],
    ['N', 'Di kursi sopir, hanya kain kafan. Terlipat rapi.'],
  ],
  // Malam 5 · Pak Gatot
  gatot_report_page: [
    ['B', 'Pak. Saya punya bukti. Ini halaman dari buku kas Cak Darmo.', 'whisper'],
    ['P', 'Andik. Selasa Kliwon. Lunas...', 'quiet'],
    ['P', 'Andik Saputra iku ponakanku, Mas. Setahun aku nggoleki.', 'sad'],
    ['P', 'Ojok ngomong sopo-sopo. Jumat Kliwon, aku teko. Kowe cukup bengok.', 'cold'],
  ],
  gatot_report_nopage: [
    ['B', 'Pak... Cak Darmo... kulit itu... itu kulit orang.', 'whisper'],
    ['P', 'Buktine opo, Mas?', 'cold'],
    ['B', 'Saya... belum punya.', 'quiet'],
    ['P', 'Yo wis. Tak catet.', 'cold'],
    ['T', 'Dia tidak mencatat apa-apa. Dia menoleh ke Cak Darmo. Cak Darmo mengangguk.', 'scared'],
  ],
  n5_langganan: [
    ['D', 'Kowe lapor Gatot, Le?', 'cold'],
    ['D', 'Gatot iku langgananku sepuluh taun. Saben Kemis, kulit setengah kilo.', 'cold'],
    ['D', 'Gak usah ngenteni Jumat Kliwon.', 'cold'],
  ],
  end_langganan: [
    ['N', 'Laporan orang hilang atas nama Prabo tidak pernah diproses.'],
    ['N', 'Penyidiknya menutup berkas itu sendiri, dua hari kemudian.'],
    ['N', 'Kamis malam, seorang polisi mampir ke Gang Kenari. Seperti biasa.'],
    ['P', 'Sate kulit siji, Cak. Kacang, lontong.', 'warm'],
    ['P', 'Kulitnya enak. Kenyal sekali.', 'warm'],
  ],
  // Malam 5 · helm
  n5_keep: [['T', 'Aku harus berhenti lari. Kubawa helm itu.', 'quiet']],
  n5_deny: [
    ['T', 'Bukan. Ini bukan helmku. Stiker kampus itu dipakai ribuan orang.', 'nervous'],
    ['T', 'Kulempar ke selokan. Airnya membawanya pergi. Aku nggak ingat apa-apa. Aku nggak ingat.', 'quiet'],
  ],
  // Malam 5 · Sari selamat → Pak Hadi
  n5_poster_hadi: [['T', 'Poster baru. Basah. Pak Hadi. Becaknya masih terparkir di mulut gang.', 'scared']],
  gatot_order_w: [
    ['P', 'Malam, Mas. Saya Gatot, patroli. Sate kulit satu, kacang, lontong.'],
    ['P', 'Ada dua laporan orang hilang. Ojol, Yogi Pratama. Dan tukang becak, Pak Hadi.'],
    ['P', 'Dua-duanya sering makan di sini.'],
  ],
  n5_eat_h: [
    ['T', 'Ada bekas luka bakar di potongan itu. Pak Hadi pernah cerita, lengannya kena minyak waktu muda.', 'scared'],
    ['T', 'Dia yang bilang aku jangan lama-lama di sini. Dan aku menelannya.', 'crying'],
    ['G', 'Le... wis tak omongi...', 'whisper'],
  ],
  n5_toss_h: [
    ['T', 'Bekas luka bakar. Pak Hadi.', 'scared'],
    ['T', 'Kusimpan di saku. Maaf, Pak. Harusnya aku dengar.', 'sad'],
  ],
  hd6: [['G', 'Lenganku... bekas lenga panas...', 'whisper']],
  // Malam 6 · Sari datang
  n6_sari: [
    ['S', 'Prabo!', 'panic'],
    ['S', 'Aku nggak ke Surabaya. Aku ngikutin kamu dari tadi.', 'quiet'],
    ['S', 'Sekarang bilang. Di depan dia. Di depan Mita.', 'cold'],
  ],
  n6_confess_sari: [
    ['S', 'Aku tahu, Bo. Aku tahu dari malam pertama.', 'cold'],
    ['S', 'Namaku ada di buku itu. Cak Darmo mau mencoretnya, asal aku bawa orang yang nabrak adikku.', 'cold'],
    ['S', 'Aku yang nyebar lowongan itu di grup kampusmu.', 'cold'],
    ['D', 'Wis, Nduk. Utangmu lunas.', 'warm'],
  ],
  end_kakak: [
    ['N', 'Tangan hitam yang besar menahan bahu Prabo dari belakang. Tidak menyakitinya. Hanya menahannya.'],
    ['S', 'Dia nggak akan makan kamu, Bo. Kamu cuma akan di sini. Selamanya.', 'cold'],
    ['S', 'Mita, ini buat kamu.', 'crying'],
    ['N', 'Setahun kemudian. Warung sate kulit di Gang Kenari buka lagi.'],
    ['N', 'Penjualnya pemuda pucat yang tidak pernah bicara. Di bangku depan, seorang perawat selalu memesan satu porsi. Tidak pernah dimakan.'],
  ],
  // Malam 6 · Pak Gatot datang
  n6_gatot: [
    ['B', 'Pak Gatot! SEKARANG!', 'panic'],
    ['N', 'Senter menyorot dari balik nisan. Tiga. Empat. Suara radio polisi.'],
    ['P', 'Darmo! Angkat tangan!', 'angry'],
    ['D', 'Gatot?! Kowe... kowe langgananku!', 'angry'],
    ['P', 'Andik iku ponakanku, Darmo.', 'cold'],
  ],
  end_saksi: [
    ['N', 'Cak Darmo ditangkap subuh itu. Dua puluh tiga kantong kulit ditemukan di freezernya.'],
    ['N', 'Di dasar freezer, polisi juga menemukan helm retak. Stiker kampus. Darah kering.'],
    ['P', 'Motor matic ireng. Gang Kenari. Empat belas Agustus.', 'cold'],
    ['P', 'Kowe yo melu, Mas.', 'cold'],
    ['N', 'Empat puluh hari kemudian, sel Cak Darmo ditemukan kosong. Hanya kulitnya, terlipat di atas tikar.'],
    ['N', 'Di sel sebelah, Prabo mendengar bisikan dari balik tembok.'],
    ['D', 'Le... jatahmu.', 'whisper'],
  ],
  // Malam 6 · menyangkal lalu lari → ulang
  n6_deny: [
    ['T', 'Aku nggak salah. Aku nggak ingat apa-apa. Aku NGGAK INGAT APA-APA!', 'panic'],
  ],
  ulang_meet: [
    ['D', 'Lho, iki Prabo, ta? Ayo, Le, mlebu.', 'warm'],
    ['D', 'Malam pertama maneh, yo?', 'cold'],
    ['D', 'Iki sing kaping pitu, Le. Kowe mesti lali.', 'cold'],
  ],
  end_ulang: [
    ['N', 'Malang. Musim hujan.'],
    ['T', 'Namaku Prabo. Mahasiswa rantau dari Kediri. Kiriman dari rumah telat tiga bulan.', 'quiet'],
    ['N', 'Di dinding gang ada tujuh poster orang hilang. Semuanya bernama Prabo.'],
    ['T', 'Agustus kemarin aku sempat narik ojol. Aku nggak terlalu ingat kenapa berhenti.', 'quiet'],
  ],

  // ---------------- small reusable lines ----------------
  marked_served: [['G', 'Iki... iki kulite sopo?!']],
  itch: [['T', 'Gatal. Kulitku gatal sekali.']],
  haunt_A: [['A', 'Dengkulku...']],
  haunt_M: [['M', 'Kembalikan kupu-kupuku...']],
  haunt_SL: [['SL', 'Pipiku... ndi pipiku...']],
  haunt_YG: [['YG', 'Singoku...']],
  darmo_idle: [['D', 'Sregep, Le. Pelanggan ojok dienteni suwe.']],
  lamp_low: [['T', 'Petromaksnya meredup. Pompa. Cepat.']],
};

// WhatsApp-style messages between nights (no voice)
export const PHONE = {
  after1: [
    ['Ibu', 'Le, wis mangan? Ojo lali sholat.'],
    ['Ibu', 'Kirimane minggu ngarep yo. Sepurane.'],
    ['Prabo', 'Nggih Bu. Aku wis kerja kok. Dapat makan.'],
  ],
  after1_ate: [['+62 8xx', 'kulitku']],
  after2: [
    ['Mbak Sari', 'Prabo, kamu masih kerja di Cak Darmo?'],
    ['Mbak Sari', 'Aku perlu ngomong. Soal Andik. Dan soal 14 Agustus.'],
  ],
  after2_ate: [['+62 8xx', 'kembalikan kulitku'], ['+62 8xx', 'kembalikan']],
  after3: [
    ['Grup Kos Ijen', 'Rek, onok sing weruh Pak Slamet tukang parkir? Wis seminggu gak ketok.'],
    ['Mbak Sari', 'Aku lihat namaku di buku itu? Kirim fotonya.'],
    ['Mbak Sari', 'Prabo, aku harus jujur. Mita itu adikku.'],
    ['Mbak Sari', 'Aku kerja dekat warung itu karena aku nyari siapa yang nabrak dia. Dan aku sudah tahu.'],
    ['Mbak Sari', 'Besok pagi aku ke polisi. Kamu ikut, atau aku bawa namamu sendiri.'],
  ],
  after3_ate: [['+62 8xx', 'kami menunggu di dalam kamu']],
  after4_w: [
    ['Mbak Sari', 'Aku di Surabaya. Aman. Makasih, Bo.'],
    ['Mbak Sari', 'Tapi Pak Hadi nggak pulang dari kemarin. Becaknya ketemu di Gang Kenari.'],
    ['Mbak Sari', 'Kita belum selesai. Soal 14 Agustus.'],
  ],
  after3_warn: [
    ['Mbak Sari', 'Hah? Namaku?'],
    ['Mbak Sari', 'Oke. Aku pergi malam ini. Ke Surabaya dulu.'],
    ['Mbak Sari', 'Tapi urusan kita belum selesai, Bo.'],
  ],
  after3_plead: [
    ['Mbak Sari', 'Besok jam 8. Depan Polsek Klojen.'],
    ['+62 8xx', 'dia nggak akan sampai'],
  ],
  after4: [
    ['Prabo', 'Mbak Sari? Jadi ke polisi?'],
    ['Prabo', 'Mbak?'],
    ['Mbak Sari', 'kulitku'],
  ],
  after4_photo: [['+62 8xx', '[foto]'], ['+62 8xx', 'noleh']],
  after5: [
    ['Ibu', 'Le, kok gak iso ditelpon? Ibu ngimpi elek.'],
    ['Cak Darmo', 'Jumat Kliwon. Nang makam. Ojok telat, Le.'],
  ],
};

export const TIPS = {
  marked: 'Kulit bertanda tidak boleh disajikan. Buang ke TEMPAT SAMPAH.',
  lamp: 'Petromaks meredup. Pompa supaya tetap terang.',
};

// hash of who + text: a voice clip is only played if it was recorded for exactly this line (FNV-1a)
export function lineHash(who, text) {
  let h = 0x811c9dc5; const s = who + '|' + text;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
}
