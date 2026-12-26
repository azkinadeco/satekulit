// Night scripts. Each night has its own core mechanic:
// 1 cooking tutorial · 2 marked skin (don't serve it) · 3 sneak into the gudang while Darmo is out
// 4 rain + dying charcoal, then the freezer · 5 return the skins to their owners, then run.
import * as THREE from 'three';
import { PHONE, TIPS, GHOSTS } from './script.js';
import { plateMesh } from './cook.js';
import { tex } from './tex.js';
import { makeHuman, poseStand } from './npc.js';
import { ensureModels } from './assets3d.js';
import { horrorFace } from './scare.js';


export const ENDINGS = [
  { id: 'pengakuan', title: 'Pengakuan', desc: 'Kamu mengakui malam 14 Agustus. Mereka pergi dengan tenang. Tapi warungnya buka lagi.', hint: 'Temukan kebenaran tentang dirimu, lalu jangan lari darinya.' },
  { id: 'kembali', title: 'Kulit Kembali', desc: 'Kamu tidak pernah menelan jatah. Tapi kamu tidak pernah bilang yang sebenarnya.', hint: 'Jangan makan satu pun jatah.' },
  { id: 'bekas', title: 'Bekas', desc: 'Kamu lolos dengan motor. Yang kamu telan tetap tinggal di kulitmu.', hint: 'Makan sedikit, lalu lari.' },
  { id: 'baru', title: 'Kulit Baru', desc: 'Kamu terlalu sering makan jatah. Sekarang kamu jatahnya.', hint: 'Makan terlalu banyak.' },
  { id: 'penerus', title: 'Penerus', desc: 'Kamu menerima tawaran Cak Darmo. Warung itu sekarang milikmu.', hint: 'Dengarkan tawaran Cak Darmo sampai habis.' },
  { id: 'joko', title: 'Putu', desc: 'Kamu memanggil nama yang sudah tiga puluh tahun dilupakan.', hint: 'Ikuti Cak Darmo ke makam, dan baca buku kasnya sampai halaman terakhir.' },
  { id: 'stok', title: 'Stok Baru', desc: 'Cak Darmo menemukanmu di gudang. Besok malam, kamu ada di menu.', hint: 'Jangan sampai Cak Darmo menemukanmu di gudang.', death: true },
  { id: 'tumpangan', title: 'Tumpangan', desc: 'Kamu naik truk yang sudah hancur sejak 2009.', hint: 'Terima ajakan orang yang terlalu baik di jalan makam.', death: true },
  { id: 'langganan', title: 'Langganan', desc: 'Kamu lapor ke polisi yang salah.', hint: 'Lapor polisi tanpa bukti.', death: true },
  { id: 'saksi', title: 'Saksi', desc: 'Cak Darmo ditangkap. Kamu juga.', hint: 'Bawa bukti dari gudang, lalu percayai orang yang tepat.' },
  { id: 'ulang', title: 'Malam Pertama', desc: 'Kamu membuang kebenaran itu. Jadi semuanya diulang. Lagi.', hint: 'Buang kebenaran itu, lalu lari.' },
  { id: 'kakak', title: 'Kakak', desc: 'Orang yang kamu selamatkan ternyata yang membawamu ke sini.', hint: 'Selamatkan seseorang, lalu akui semuanya di depannya.' },
];
const END = Object.fromEntries(ENDINGS.map(e => [e.id, e]));
export const NIGHTS = ['', 'Malam Pertama', 'Malam Kedua', 'Malam Ketiga', 'Malam Keempat', 'Malam Kelima', 'Malam Jumat Kliwon'];
const PLACE = ['', 'Gang Kenari, Kayutangan', 'Gang Kenari, Kayutangan', 'Gang Kenari, Kayutangan', 'Jalan Makam Kalisari', 'Gang Kenari, Kayutangan', 'Jalan Makam Kalisari'];

const LOOK = {
  hadi: { glb: 'civil_servant_man', height: 1.66, shirt: '#6a5a3a', stripe: '#3a2f1f', pants: '#2a2a2a', skin: '#94643f', hat: 'cap', capC: 0x2a2a44, face: { old: true }, seed: 21 },
  yogi: { glb: 'ojol_rider', height: 1.72, shirt: '#2f8a3f', shirtText: 'OJOL', pants: '#1f1f22', skin: '#b07a52', hat: 'helm', armMark: 'singa', seed: 22 },
  sari: { glb: 'shopkeeper', hairGlb: 'hair_long_straight', hideMeshes: ['apron', 'neck_strap', 'pocket', 'waist_strap'], height: 1.64, shirt: '#e6eef0', pants: '#dfe7ea', skin: '#c99a74', hair: '#120c0a', long: true, face: { lip: '#9a3b40' }, seed: 23 },
  mita: { glb: 'villager_woman', height: 1.58, ghostMode: 'white_red_eyes', shirt: '#d8d6cc', pants: '#d0cec4', skin: '#d8c6b4', hair: '#0a0808', long: true, veil: true, armMark: 'kupu', face: { eye: '#000' }, seed: 24 },
  faceless: { glb: 'ojol_rider_no_jacket', height: 1.74, ghostMode: 'bloody', shirt: '#3a3a3a', pants: '#252525', skin: '#cdb8a6', faceless: true, hair: '#0c0c0c', seed: 25 },
  supri: { glb: 'tax_officer', height: 1.70, shirt: '#4a5a6a', stripe: '#2a3a4a', pants: '#2a2622', skin: '#8f5f3a', hat: 'cap', capC: 0x8a6a20, face: { mustache: true, beard: true }, belly: true, seed: 27 },
  ginah: { glb: 'villager_woman', height: 1.55, tint: 0xbab2aa, shirt: '#6a4a5a', pants: '#3a2a22', sarung: '#5a3a2a', skin: '#a88a70', hair: '#cfcfc8', long: true, face: { old: true, pale: true, eye: '#555' }, thin: true, seed: 28 },
  gatot: { glb: 'police_officer', height: 1.75, shirt: '#6e5e3e', pants: '#3a3626', skin: '#a8754e', hat: 'cap', capC: 0x3a3626, face: { mustache: true }, seed: 26 },
};
const POSTER = {
  andik: { name: 'ANDIK SAPUTRA', info: ['20 th, pegawai warung', 'bekas jahitan di lutut'], portrait: 'assets/posters/andik.jpg', hair: '#1a1210', old2: true, seed: 31 },
  mita: { name: 'MITA AYU L.', info: ['19 th, mahasiswi', 'tato kupu-kupu'], portrait: 'assets/posters/mita.jpg', hair: '#0a0808', long: true, face: { lip: '#9a3b40' }, seed: 32 },
  slamet: { name: 'SLAMET', info: ['54 th, juru parkir', 'tahi lalat di pipi'], portrait: 'assets/posters/slamet.jpg', hair: '#555', face: { mole: true, old: true }, seed: 33 },
  yogi: { name: 'YOGI PRATAMA', info: ['27 th, ojek daring', 'tato singa di lengan'], portrait: 'assets/posters/yogi.jpg', hair: '#1a1210', seed: 34 },
  hadi: { name: 'HADI SUWITO', info: ['67 th, tukang becak', 'bekas luka bakar di lengan'], portrait: 'assets/posters/hadi.jpg', hair: '#bbb', face: { old: true }, seed: 36 },
  prabo: { name: 'PRABO', info: ['20 th, mahasiswa', 'bekas luka di dagu'], portrait: 'assets/posters/prabo.jpg', hair: '#1a1210', seed: 37 },
  sari: { name: 'SARI W.', info: ['26 th, perawat', 'tato hati di leher'], portrait: 'assets/posters/sari.jpg', hair: '#120c0a', long: true, face: { lip: '#9a3b40' }, seed: 35 },
};
const bloody = (o) => ({ ...o, blood: true });

export async function runNight(G, start, alive) {
  const nightChars = {
    0: ['civil_servant_man', 'ojol_rider', 'shopkeeper', 'hair_long_straight'],
    1: ['civil_servant_man', 'ojol_rider', 'shopkeeper', 'hair_long_straight'],
    2: ['civil_servant_man', 'shopkeeper', 'hair_long_straight', 'villager_woman'],
    3: ['civil_servant_man', 'shopkeeper', 'hair_long_straight', 'ojol_rider_no_jacket'],
    4: ['tax_officer', 'villager_woman'],
    5: ['police_officer', 'civil_servant_man'],
    6: ['shopkeeper', 'hair_long_straight', 'ojol_rider_no_jacket'],
  };
  await ensureModels(nightChars[start] || []);
  const A = async (p) => { const r = await p; if (!alive()) throw 'abort'; return r; };
  const K = { G, A, alive };
  let n = start;
  if (n === 0) { await prolog(K); n = 1; }
  while (n <= 6) {
    await ensureModels(nightChars[n] || []);
    G.state.night = n; G.save(n);
    G.resetNight(); G.ui.night(n); G.ui.money(G.state.money); G.setClock(23 * 60);
    G.ui.show(false);
    await A(G.ui.fade(1, 10));
    G.ui.fade(0, 10);
    if (n === 4) await cardLines(K, 'n4_card');
    await A(G.card(`<span class="big">${NIGHTS[n]}</span>${PLACE[n]} · Malang · 23.00`, 2600));
    await A(G.ui.fade(1, 10));
    G.ui.hideCard();
    G.ui.show(true);
    G.audio.set(G.audio.ambGain, 0.05); G.audio.set(G.audio.cricketGain, n >= 4 ? 0.01 : 0.035);
    await A(G.ui.fade(0, 1200));
    scareDirector(K, n);
    const fn = [null, night1, night2, night3, night4, night5, night6][n];
    const done = await fn(K);
    if (done === 'ended') return;
    n++;
  }
}

// ---------- helpers ----------
async function cardLines(K, key, lines) {
  const { G, A } = K;
  const { S, NAMES } = await import('./script.js');
  for (let i = 0; i < S[key].length; i++) {
    const [who, text] = S[key][i];
    { const vu = G.voiceUrl(key, i); if (vu) G.audio.voice(vu, GHOSTS.includes(who) ? 'ghost' : null); }
    const name = who === 'N' ? '' : `<small style="color:#ffb347;display:block;font-size:15px">${NAMES[who]}</small>`;
    const style = who === 'T' ? 'font-style:italic;color:#bcd0e6' : GHOSTS.includes(who) ? 'color:#ff8a7a' : '';
    await A(G.card(`${name}<span style="${style}">${esc(text)}</span>`));
    G.audio.stopVoice();
  }
}
const esc = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

async function prolog(K) {
  const { G, A } = K;
  G.ui.show(false);
  G.audio.set(G.audio.rainGain, 0.05);
  await cardLines(K, 'prolog');
  G.audio.set(G.audio.rainGain, 0);
}

function clockProgress(G, frac) { G.setClock(23 * 60 + Math.min(1, frac) * 235); }

// spawn a list of customers one after another; resolves when all have left
async function serveRound(K, list, total) {
  const { G, A } = K;
  let served = 0;
  const label = () => G.objective(`Layani pelanggan (${served}/${total})`);
  label();
  const all = [];
  for (const item of list) {
    if (item.delay) await A(G.wait(item.delay));
    if (item.before) await A(item.before());
    const c = G.spawn(item.def, item.seat);
    const p = item.flow ? item.flow(c) : (async () => {
      await c.served; served++; clockProgress(G, served / total); label();
      if (item.after) await item.after(c);
      await c.gone;
    })();
    all.push(p); p.catch(() => { });
    if (item.waitFor === 'ordered') await A(c.ordered);
    if (item.waitFor === 'served') await A(c.served);
  }
  await A(Promise.all(all));
}

async function eatScene(K, n, closeKey, eatKey, tossKey, mark) {
  const { G, A } = K;
  G.objective('');
  await A(G.ui.fade(1, 900));
  for (const c of [...G.customers]) G.removeCustomer(c);
  G.cook.setHand(null);
  G.teleport(0.98, 2.25, -Math.PI / 2, -0.45, 1.12); G.p.lock = true;
  G.darmoAt(2.35, 2.95, -Math.PI / 2, 'sit');
  const plate = plateMesh({ sate: { q: 'ok', mark }, sauce: 'kecap', side: null });
  plate.position.set(1.47, 0.775, 2.25); plate.scale.setScalar(1.3); G.scene.add(plate);
  // darker, glossier "special" skin
  plate.traverse(o => { if (o.material && o.material.color && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width > 0.02) o.material.color.set('#8a4a2a'); });
  await A(G.ui.fade(0, 900));
  await A(G.talk(closeKey, { look: G.darmo.rig.head, keepLock: true }));
  G.lookAtPoint(plate.position.clone());
  const ch = await A(G.choice(['Makan', 'Buang diam-diam']));
  G.lookTarget = null;
  if (ch === 0) {
    G.state.ate[n - 1] = true;
    G.audio.chew(); await A(G.wait(1.4)); G.ui.flashRed(); G.audio.heartbeat(3);
    plate.children.slice(1).forEach(o => (o.visible = false));
    await A(G.talk(eatKey, { keepLock: true }));
  } else {
    plate.children.slice(1).forEach(o => (o.visible = false));
    await A(G.talk(tossKey, { keepLock: true }));
  }
  G.ui.itch(G.eatCount());
  await A(G.ui.fade(1, 1200));
  G.scene.remove(plate);
}

async function phone(K, n) {
  const { G, A } = K;
  G.ui.show(false);
  const fl = (G.state.flags ||= {});
  const msgs = [...(n === 4 && fl.warned ? PHONE.after4_w : PHONE['after' + n])];
  if (G.state.ate[n - 1] && PHONE['after' + n + '_ate']) msgs.push(...PHONE['after' + n + '_ate']);
  if (n === 4) { try { const url = G.scares.photoBehind(G.ghostRig); msgs.push(['+62 8xx', { img: url }], ['+62 8xx', 'noleh']); } catch (e) { } }
  const time = ['', '03:41', '03:52', '04:07', '04:20', '04:33'][n];
  if (n === 3) {
    // Sari's ultimatum: what you answer decides whether she lives
    const replies = [], ids = [];
    if (fl.read) { replies.push('Mbak, jangan ke warung lagi. Namamu ada di buku Cak Darmo.'); ids.push('warn'); }
    replies.push('Jangan bawa namaku, Mbak. Aku mohon.'); ids.push('plead');
    const follow = (i) => [...(ids[i] === 'warn' ? PHONE.after3_warn : PHONE.after3_plead), ['Cak Darmo', 'Sesuk lapak pindah. Tak kirim lokasine.']];
    const pick = await A(G.ui.phone(msgs, time, replies, follow));
    if (ids[pick] === 'warn') fl.warned = true;
    return;
  }
  await A(G.ui.phone(msgs, time));
}

// Pak Supri's lift into town (night 4): the truck is the one that crashed into the cemetery wall in 2009
async function rideScene(K) {
  const { G, A } = K;
  K.ride = true; G.p.lock = true; G.objective('');
  await A(G.ui.fade(1, 900));
  for (const c of [...G.customers]) G.removeCustomer(c);
  G.ui.show(false); G.audio.engine(true); G.audio.set(G.audio.drone, 0.04, 2);
  await cardLines(K, 'supri_ride');
  G.ui.hideCard();
  G.pocongHide(); G.lampOn = false;
  G.teleport(0.6, -4, Math.PI, 0, 1.7);
  G.ui.fade(0, 60); G.audio.thunder();
  await A(G.scare('pocong', 1100));
  G.audio.burst({ freq: 180, type: 'lowpass', dur: 1.8, vol: 0.9, attack: 0.003 });
  G.audio.burst({ freq: 2600, q: 0.7, dur: 1.2, vol: 0.4, attack: 0.003 });
  G.shake = 2; await A(G.ui.fade(1, 60));
  G.audio.set(G.audio.drone, 0, 1);
  await A(G.wait(2.2));
  await cardLines(K, 'end_tumpangan');
  await endWith(K, 'tumpangan');
}

// unexpected scares sprinkled over every night (random timing so a replay is never the same)
function scareDirector(K, n) {
  const { G } = K;
  if (n === 1) return;
  const free = () => K.alive() && G.inGame && !G.p.lock && !G.ui.busy && !G.blackout;
  let next = G.time + 40 + Math.random() * 40, count = 0;
  const off = G.on('tick', () => {
    if (!K.alive()) return off();
    if (G.time < next || !free()) return;
    next = G.time + 55 + Math.random() * 60; count++;
    const r = Math.random();
    const kind = ['mita', 'mita', 'flayed', 'flayed', 'pocong', 'flayed', 'mita'][n] || 'mita';
    if (r < 0.35) { G.flicker(0.5); setTimeout(() => K.alive() && G.scares.subliminal(kind, 80), 250); }
    else if (r < 0.7 && G.env === 'gang') { G.scares.peripheral(G.ghostRig, 3.5 + Math.random() * 2); }
    else if (count > 1 && n >= 3) { G.scares.behind(G.ghostRig, kind); }
    else { G.audio.whisper(1.2); G.flicker(0.8); }
  });
}

function hauntFrom(K, delay) {
  // a previous victim whose skin you ate whispers to you
  const { G } = K;
  const keys = ['haunt_A', 'haunt_M', 'haunt_SL', 'haunt_YG', 'haunt_YG'];
  const eaten = G.state.ate.map((a, i) => a ? keys[i] : null).filter(Boolean);
  if (!eaten.length) return;
  setTimeout(() => { if (!K.alive()) return; G.audio.scratch(); G.caption(eaten[eaten.length - 1]); G.flicker(1.2); }, delay * 1000);
  setTimeout(() => { if (!K.alive()) return; G.audio.scratch(); G.caption('itch'); }, (delay + 40) * 1000);
}

// =====================================================================
async function night1(K) {
  const { G, A } = K;
  G.setPosters([POSTER.andik, POSTER.mita]);
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n1_meet', { look: G.darmo.rig.head }));
  G.p.lock = false;
  // ---- tutorial ----
  const steps = [
    ['Ambil tusukan mentah dari kotak es (di belakang kirimu).', 'takeRaw'],
    ['Taruh tusukan di panggangan.', 'placed'],
    ['Kipasi arang supaya tetap panas.', 'fan'],
    ['Tunggu sisi bawah kuning, lalu balik satenya.', 'flip'],
    ['Kalau kedua sisi sudah matang, angkat.', 'takeSate'],
    ['Taruh sate di piring (sebelah kanan panggangan).', 'plated'],
  ];
  for (const [t, ev] of steps) {
    G.objective(t);
    await A(G.once(ev));
    G.audio.tone({ freq: 880, dur: 0.12, vol: 0.05 });
  }
  G.objective('');
  await A(G.talk('n1_andik', { look: G.darmo.rig.head }));
  // optional clue: your own motorbike at the mouth of the alley
  G.motorLabel = () => (G.state.clues || []).includes('jepit') ? null : 'Periksa motormu';
  const offMotor = G.on('motor', async () => { if ((G.state.clues || []).includes('jepit') || G.ui.busy) return; G.clue('jepit'); G.audio.sting(0.5); await G.talk('n1_motor'); });
  G.darmoWalk([[-0.3, 4.2], [-2.4, 6.6]]).then(() => { G.darmoAt(-2.7, 6.9, Math.PI * 0.8, 'sit'); G.darmo.rig.g.position.y = 0; });
  // cat hisses at the cooler once
  let catDone = false;
  G.on('takeRaw', () => { if (catDone) return; catDone = true; G.audio.hiss(); G.caption('n1_cat'); });
  await serveRound(K, [
    { def: { name: 'Pak Hadi', look: LOOK.hadi, sauce: 'kacang', side: 'lontong', order: 'hadi_order', served: 'hadi_served' }, seat: 'A1', waitFor: 'served' },
    { def: { name: 'Mas Yogi', look: LOOK.yogi, sauce: 'kecap', side: 'nasi', order: 'yogi_order', served: 'yogi_served', speed: 1.6 }, seat: 'B2', delay: 2, before: async () => { G.caption('n1_radio'); }, waitFor: 'ordered' },
    { def: { name: 'Mbak Sari', look: LOOK.sari, sauce: 'kecap', side: 'lontong', order: 'sari_order', served: 'sari_served' }, seat: 'A2', delay: 8 },
  ], 3);
  G.setClock(2 * 60 + 58);
  G.motorLabel = null;
  await eatScene(K, 1, 'n1_close', 'n1_eat', 'n1_toss', 'jahitan');
  await phone(K, 1);
}

// =====================================================================
async function night2(K) {
  const { G, A } = K;
  G.setPosters([POSTER.andik, POSTER.mita]);
  G.W.refs.jacket.visible = true;
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n2_meet', { look: G.darmo.rig.head }));
  await A(G.talk(G.state.ate[0] ? 'n2_meet_ate' : 'n2_meet_toss', { look: G.darmo.rig.head }));
  G.lookAtPoint(G.W.refs.jacket.position.clone());
  await A(G.wait(1.2));
  await A(G.talk('n2_jacket', { look: G.W.refs.jacket.position.clone() }));
  G.p.lock = false;
  G.darmoWalk([[-0.3, 4.2], [-2.4, 6.6]]).then(() => G.darmoAt(-2.7, 6.9, Math.PI * 0.8, 'sit'));
  // core mechanic: marked skins
  G.cook.forceMark = 'kupu'; G.cook.markPool = ['kupu']; G.cook.markChance = 0;
  let markSeen = false;
  G.on('seeMark', async () => {
    if (markSeen) return; markSeen = true;
    G.audio.sting(0.6);
    await G.talk('n2_mark');
    G.ui.toast(TIPS.marked, 4200);
    G.cook.markChance = 0.3;
  });
  G.on('trash', (it) => { if ((it.mark) || (it.sate && it.sate.mark)) { G.ui.toast('Kulit bertanda dibuang.'); G.audio.whisper(0.8); } });
  G.on('markedServed', async (c) => {
    G.audio.sting(1); c.def.served = null;
    await G.talk('marked_served', { look: c.rig.head });
    G.state.money = Math.max(0, G.state.money - 15000); G.ui.money(G.state.money);
    G.leave(c);
  });
  hauntFrom(K, 25);
  // optional clue: a "witness wanted" flyer on the alley wall
  if (!G._flyer) {
    G._flyer = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.68), new THREE.MeshStandardMaterial({ map: tex('sign', { lines: [['DICARI SAKSI', 15], ['TABRAK LARI', 12], ['GANG KENARI', 10], ['14 AGUSTUS', 10], ['motor matic hitam', 8]], bg: '#efe9d8', fg: '#9a1010' }), roughness: 0.8 }));
    G._flyer.position.set(3.36, 1.5, -7.2); G._flyer.rotation.y = -Math.PI / 2; G.scene.add(G._flyer);
    G.W.addInteract(G._flyer, { label: () => G._flyer.visible && !(G.state.clues || []).includes('saksi') ? 'Baca selebaran' : null, act: async () => { if (G.ui.busy) return; G.clue('saksi'); await G.talk('n2_flyer', { look: G._flyer.position.clone() }); } });
  }
  G._flyer.visible = true;
  // behind you: once you've seen her table empty, she is at your back
  G.once('mitaGone').then(() => { if (K.alive()) G.scares.behind(G.ghostRig, 'mita'); });
  const mitaWatch = async (c) => {
    await c.ordered;
    let away = 0;
    await G.until(() => { away = G.lookingAt(c.rig.head.getWorldPosition(new THREE.Vector3()), 20, 0.6) ? 0 : away + 1 / 60; return away > 1.6; });
    G.removeCustomer(c); G.audio.whisper(1.6);
    const wet = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), new THREE.MeshLambertMaterial({ color: 0x1a2028, transparent: true, opacity: 0.8 }));
    wet.rotation.x = -Math.PI / 2; wet.position.set(2.35, 0.47, 6.25); G.scene.add(wet);
    (async () => {
      await G.until(() => Math.hypot(G.p.x - 2.0, G.p.z - 6.2) < 1.8);
      await G.talk('mita_gone', { look: wet.position.clone() });
      G.scene.remove(wet); G.emit('mitaGone');
    })();
  };
  await serveRound(K, [
    { def: { name: 'Pak Hadi', look: LOOK.hadi, sauce: 'kecap', side: 'nasi', order: 'hadi2_order', served: 'hadi2_served' }, seat: 'A1', waitFor: 'ordered', after: async () => { G.caption('n2_radio'); } },
    {
      def: { name: 'Perempuan', look: LOOK.mita, sauce: null, side: null, order: 'mita_order', ghost: true, instant: true, watch: true, stay: true }, seat: 'B2', delay: 10,
      before: async () => { await Promise.race([G.until(() => !G.lookingAt(new THREE.Vector3(2.35, 1.2, 6.25), 30, 0.3)), G.wait(20)]); },
      flow: mitaWatch,
    },
    { def: { name: 'Mbak Sari', look: LOOK.sari, sauce: 'kacang', side: 'lontong', order: 'sari2_order', served: 'sari2_served' }, seat: 'A2', delay: 14, waitFor: 'ordered' },
  ], 2);
  // the skinless one under the street lamp
  G.showFigure(G.W.refs.figureSpot, Math.PI);
  G.objective('');
  await A(Promise.race([G.until(() => G.lookingAt(new THREE.Vector3(-2.2, 1.5, -21.4), 40, 0.985)), G.wait(25)]));
  if (G.figure.on) { G.audio.sting(0.9); await A(G.talk('n2_figure', { look: new THREE.Vector3(-2.2, 1.5, -21.4) })); G.hideFigure(); G.flicker(1); }
  G.setClock(2 * 60 + 58);
  await eatScene(K, 2, 'n2_close', 'n2_eat', 'n2_toss', 'kupu');
  await phone(K, 2);
}

// =====================================================================
async function night3(K) {
  const { G, A } = K;
  G.setPosters([POSTER.andik, POSTER.mita, POSTER.yogi, POSTER.slamet]);
  G.W.refs.jacket.visible = true;
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n3_meet', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.darmoWalk([[0.6, 1.4], [0.6, -31]]).then(() => G.darmoHide());
  G.cook.markPool = ['kupu', 'tahilalat']; G.cook.markChance = 0.25;
  G.on('markedServed', async (c) => { G.audio.sting(1); c.def.served = null; await G.talk('marked_served', { look: c.rig.head }); G.leave(c); });
  hauntFrom(K, 30);
  // look at the posters once → thought
  (async () => { await G.until(() => G.lookingAt(G.W.refs.posterSlots[2], 7, 0.97)); if (K.alive()) G.talk('n3_poster'); })();
  G.caption('n3_radio');
  await serveRound(K, [
    {
      def: { name: 'Pak Hadi', look: LOOK.hadi, order: 'hadi3_order', noTicket: true }, seat: 'A1', waitFor: 'ordered',
      flow: async (c) => { await c.ordered; G.leave(c); await c.gone; },
    },
    {
      def: { name: '???', look: LOOK.faceless, sauce: 'kecap', side: 'nasi', order: 'g_order', ghost: true, watch: true, stay: true }, seat: 'B1', delay: 6, waitFor: 'ordered',
      flow: async (c) => { await c.served; await G.wait(1.2); G.p.lock = true; await G.scare('flayed', 1000); G.removeCustomer(c); G.p.lock = false; },
    },
    { def: { name: 'Mbak Sari', look: LOOK.sari, sauce: 'kecap', side: 'nasi', order: 'sari3_order', served: 'sari3_served' }, seat: 'A2', delay: 4 },
  ], 1);
  // ---- the gudang ----
  G.setClock(2 * 60 + 20);
  const fl = (G.state.flags ||= {});
  G.doorLabel = () => G.doorOpen ? null : 'Buka pintu gudang';
  G.on('door', () => { if (!G.doorOpen) { G.setDoor(true); G.audio.door(); G.talk('n3_gudang'); } });
  G.ledgerOn = true;
  G.objective('Cak Darmo belum kembali. Gudang… (atau tunggu di gerobak)');
  const t0 = G.time, back = { t: 115 };       // seconds until Darmo is back
  let reading = false;
  G.once('ledger').then(async () => {
    reading = true; G.ledgerOn = false; G.audio.sting(0.8);
    await G.talk('n3_ledger', { look: G.W.refs.ledger.position.clone() });
    G.clue('buku'); fl.joko = true; fl.read = true;
    setTimeout(() => K.alive() && G.scares.subliminal('flayed', 90), 1500);
    const tear = await G.choice(['Sobek halaman itu (bukti)', 'Kembalikan bukunya seperti semula']);
    if (tear === 0) { fl.page = true; G.audio.burst({ freq: 2600, q: 0.8, dur: 0.4, vol: 0.2 }); await G.talk('n3_tear'); }
    else await G.talk('n3_leave_page');
    G.audio.heartbeat(5);
    back.t = Math.min(back.t, G.time - t0 + 9);   // he is already in the alley
    await G.talk('n3_steps');
    G.objective('Keluar dari gudang. Sekarang!'); reading = false;
  });
  // a whistle from the alley mouth, a few seconds before he walks in
  (async () => {
    await G.until(() => G.time - t0 > back.t - 12);
    if (!K.alive() || fl.read) return;
    G.audio.tone({ freq: 1250, type: 'sine', dur: 0.5, vol: 0.05, to: 1500, verb: 0.7 }); G.audio.tone({ freq: 1100, type: 'sine', dur: 0.6, vol: 0.05, to: 950, verb: 0.7, delay: 0.6 });
    if (G.p.z > 8.7) G.talk('n3_whistle');
  })();
  await A(G.until(() => G.time - t0 > back.t && !reading && !G.ui.busy));
  const inside = G.p.z > 8.7;
  G.objective('');
  if (inside) {
    // caught: no second chance
    G.ledgerOn = false; G.doorLabel = null;
    await A(skinned(K, 'death_grab', 'stok'));
    await cardLines(K, 'end_stok');
    await endWith(K, 'stok');
    return 'ended';
  } else {
    G.setDoor(false);
    G.darmoAt(0.6, -12, 0); await A(G.darmoWalk([[0.6, 1.4], [-0.25, 1.95]]));
    G.darmo.rig.g.rotation.y = -Math.PI * 0.6;
    await A(G.talk(fl.page ? 'n3_back_page' : 'n3_back', { look: G.darmo.rig.head }));
  }
  G.ledgerOn = false; G.doorLabel = null;
  G.setClock(2 * 60 + 58);
  await eatScene(K, 3, 'n3_close', 'n3_eat', 'n3_toss', 'tahilalat');
  await phone(K, 3);
}

// =====================================================================
// =====================================================================
// NIGHT 4 — the stall moves to a lonely road beside an old cemetery.
// Core mechanic: keep the petromaks pumped; in the dark the pocong comes closer.
async function night4(K) {
  const { G, A } = K;
  G.setEnv('makam');
  G.lampOn = true; G.lampDecay = 0.035; G.pressure = 1;
  G.audio.set(G.audio.cricketGain, 0.05); G.audio.set(G.audio.drone, 0.015, 3);
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n4_meet', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.darmoWalk([[-0.3, 4.2], [-2.4, 6.6]]).then(() => G.darmoAt(-2.7, 6.9, Math.PI * 0.8, 'sit'));
  G.ui.toast(TIPS.lamp, 4200);
  pocongDirector(K);
  hauntFrom(K, 35);
  const ambient = setInterval(() => { if (!K.alive()) return clearInterval(ambient); const r = Math.random(); if (r < 0.3) G.audio.howl(); else if (r < 0.5) G.audio.gamelan(); else if (r < 0.7) G.audio.bamboo(); }, 14000);
  try { await serveRound(K, [
    {
      def: { name: 'Pak Supri', look: LOOK.supri, sauce: 'kecap', side: 'nasi', order: 'supri_order', served: 'supri_served', eatTime: 6 }, seat: 'A1', waitFor: 'served',
      after: async (c) => {
        await G.talk('supri_offer', { look: c.rig.head });
        if (await G.choice(['Ikut Pak Supri ke kota', 'Tetap di warung']) === 0) { await rideScene(K); throw 'ride'; }
        // a pocong hops across the road behind him
        await G.wait(4);
        G.pocongShow(new THREE.Vector3(-3.0, 0, -9), true);
        G.audio.sting(0.7); G.audio.thump();
        const t0 = G.time;
        await G.until(() => { const p = G.pocong.position; p.x += 0.02; return p.x > 3.4 || G.time - t0 > 9; });
        G.pocongHide();
      },
    },
    {
      before: async () => { if (K.ride) throw 'ride'; },
      def: { name: 'Mbah Ginah', look: LOOK.ginah, sauce: 'kacang', side: 'lontong', order: 'ginah_order', ghost: true, speed: 0.7, watch: true }, seat: 'B1', delay: 6,
      flow: async (c) => {
        await c.served;
        await G.wait(1.5);
        await G.talk('ginah_served', { look: c.rig.head });
        if (c.plate) { G.scene.remove(c.plate); c.plate = null; }
        c.state = 'leave'; c.def.speed = 0.6;
        c.path = [new THREE.Vector3(0.6, 0, c.seat.z), new THREE.Vector3(0.6, 0, -7), new THREE.Vector3(-3.6, 0, -7), new THREE.Vector3(-9, 0, -7), new THREE.Vector3(-12, 0, -4)];
        G.audio.whisper(2);
        await c.gone;
      },
    },
  ], 1); } catch (e) { if (e === 'ride') { clearInterval(ambient); return 'ended'; } throw e; }
  // ---- Darmo goes into the cemetery ----
  G.setClock(0 * 60 + 40);
  G.p.lock = true;
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  await A(G.talk('n4_darmo_go', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.darmoWalk([[0.6, 1.2], [0.6, -7], [-3.6, -7], [-8.5, -6], [-9.4, 4.2]]).then(() => { G.darmoAt(-9.4, 4.4, Math.PI * 0.85, 'sit'); G.darmo.rig.g.position.y = -0.45; });
  G.objective('Ikuti Cak Darmo ke makam… atau jaga petromaks.');
  await A(G.wait(2.5));
  G.talk('n4_follow');
  let followed = false;
  const kuntiP = (async () => {
    await G.until(() => G.p.x < -3.8);
    if (!K.alive()) return;
    const k = G.W.refs.kunti; k.g.visible = true; G.audio.laugh2(); G.flicker(0.6);
    await G.talk('n4_kunti', { look: k.head });
  })();
  const ritual = G.until(() => Math.hypot(G.p.x + 9.6, G.p.z - 3.2) < 5.5).then(() => 'near');
  const res = await A(Promise.race([ritual, G.wait(75).then(() => 'timeout')]));
  if (res === 'near') {
    followed = true; G.state.flags = G.state.flags || {}; G.state.flags.followed = true;
    const gw = G.W.refs.genderuwo; gw.visible = true;
    G.p.lock = true; G.audio.set(G.audio.drone, 0.06, 0.5);
    G.audio.incense && G.audio.incense();
    await A(G.talk('n4_ritual', { look: new THREE.Vector3(-12.3, 2.6, 7.6) }));
    G.audio.heartbeat(4);
    await A(G.talk('n4_seen', { look: new THREE.Vector3(-12.3, 3.0, 7.6) }));
    await A(G.scare('gw', 1100));
    await A(G.ui.fade(1, 600));
    gw.visible = false; G.W.refs.kunti.g.visible = false;
    G.teleport(-1.2, 1.55, 0); G.audio.set(G.audio.drone, 0.015, 1);
    await A(G.ui.fade(0, 800));
    G.p.lock = false;
  }
  G.objective('');
  // Darmo comes back from the graves
  G.darmoAt(-3.6, -7, Math.PI / 2);
  await A(G.darmoWalk([[0.6, -7], [0.6, 1.2], [-0.25, 1.95]]));
  G.darmo.rig.g.rotation.y = -Math.PI * 0.6;
  G.p.lock = true;
  await A(G.talk('n4_back', { look: G.darmo.rig.head }));
  G.p.lock = false;
  clearInterval(ambient);
  G.setClock(2 * 60 + 58);
  await eatScene(K, 4, 'n4_close', 'n4_eat', 'n4_toss', 'singa');
  await phone(K, 4);
}

// pocong creeps closer every time the petromaks runs low
function pocongDirector(K) {
  const { G } = K;
  let stage = -1, lowT = 0, said = 0;
  G.on('tick', (dt) => {
    if (!G.lampOn || G.p.lock || G.ui.busy) return;
    if (G.pressure < 0.32) lowT += dt; else lowT = 0;
    if (G.pressure < 0.32 && G.pressure > 0.3 && !said) { said = 1; G.caption('lamp_low'); }
    if (lowT > 1.6) {
      lowT = -3; stage++;
      const stages = G.W.refs.pocongStages;
      if (stage >= stages.length) {
        stage = -1; G.pocongHide(); G.scare('pocong', 900); G.pressure = 0.7;
        return;
      }
      G.pocongShow(stages[stage]);
      G.audio.thump(); G.audio.sting(0.4 + stage * 0.2); G.flicker(0.5);
      if (stage === 0) G.talk('n4_pocong'); else if (stage === 2) G.talk('n4_pocong2');
    }
  });
  G.on('pump', () => { if (G.pressure > 0.6 && stage >= 0 && Math.random() < 0.4) { G.pocongHide(); } });
}

// =====================================================================
// NIGHT 5 — back in the gang, rain. Sari is gone. The freezer.
async function night5(K) {
  const { G, A } = K;
  const fl = (G.state.flags ||= {});
  G.setPosters([POSTER.andik, POSTER.mita, POSTER.yogi, fl.warned ? POSTER.hadi : POSTER.sari]);
  G.fx.setRain(true); G.audio.set(G.audio.rainGain, 0.12); G.cook.decay = 0.06; G.scene.fog.density = 0.1;
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n5_meet', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.darmoWalk([[-0.3, 4.2], [-2.4, 6.6]]).then(() => G.darmoAt(-2.7, 6.9, Math.PI * 0.8, 'sit'));
  hauntFrom(K, 20);
  (async () => { await G.until(() => G.lookingAt(G.W.refs.posterSlots[3], 7, 0.97)); if (K.alive()) { G.audio.sting(0.5); G.talk(fl.warned ? 'n5_poster_hadi' : 'n5_poster'); } })();
  const storm = setInterval(() => { if (!K.alive()) return clearInterval(storm); if (Math.random() < 0.4) { G.audio.thunder(); G.flicker(0.8); } }, 9000);
  await serveRound(K, [
    {
      def: { name: 'Pak Gatot', look: LOOK.gatot, sauce: 'kacang', side: 'lontong', order: fl.warned ? 'gatot_order_w' : 'gatot_order', served: 'gatot_served' }, seat: 'A1', waitFor: 'ordered',
      after: async (c) => {
        // tell the police? Without proof, you are telling the wrong policeman
        if (await G.choice(['Laporkan Cak Darmo (berbisik)', 'Diam saja']) !== 0) return;
        if (fl.page) { await G.talk('gatot_report_page', { look: c.rig.head }); fl.gatot = true; }
        else { await G.talk('gatot_report_nopage', { look: c.rig.head }); fl.snitch = true; }
      },
    },
  ], 1);
  G.setClock(1 * 60 + 40);
  await eatScene(K, 5, 'n5_close', fl.warned ? 'n5_eat_h' : 'n5_eat', fl.warned ? 'n5_toss_h' : 'n5_toss', fl.warned ? 'parut' : 'hati');
  G.teleport(-1.2, 1.55, 0); G.darmoAt(-0.25, 1.95, -Math.PI * 0.6); G.p.lock = true;
  await A(G.ui.fade(0, 800));
  await A(G.talk('n5_freezer', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.setDoor(true); G.darmoHide();
  G.objective('Ambil stok dari freezer di gudang.');
  G.freezerOpened = false;
  G.freezerLabel = () => G.freezerOpened ? null : 'Buka freezer';
  await A(G.once('freezer'));
  G.freezerOpened = true;
  G.setFreezer(true); G.audio.door(); G.flicker(2);
  G.p.lock = true;
  await A(G.talk('n5_open', { look: G.W.refs.freezer.position.clone().add(new THREE.Vector3(0, 0.5, 0)) }));
  G.clue('helm'); G.flicker(1.5); G.audio.heartbeat(5);
  await A(G.talk('n5_helmet', { look: G.W.refs.freezer.position.clone().add(new THREE.Vector3(0, 0.3, 0)) }));
  if (await A(G.choice(['Simpan helm itu', 'Buang helm ke selokan. Lupakan.'])) === 1) {
    fl.denial = true; await A(G.talk('n5_deny')); G.scares.subliminal('mita', 120);
  } else { fl.denial = false; await A(G.talk('n5_keep')); }
  G.showSkins(true);
  G.audio.set(G.audio.drone, 0.05, 1);
  G.p.lock = false; G.objective('');
  await A(Promise.race([G.until(() => G.lookingAt(G.W.refs.skinWirePos[1], 4, 0.8)), G.wait(7)]));
  await A(G.scare('flayed', 900));
  G.darmoAt(-1.9, 8.2, 0);
  G.p.lock = true;
  if (fl.snitch) {
    clearInterval(storm);
    await A(skinned(K, 'n5_langganan', 'langganan'));
    await cardLines(K, 'end_langganan');
    await endWith(K, 'langganan');
    return 'ended';
  }
  await A(G.talk('n5_reveal', { look: G.darmo.rig.head }));
  G.audio.laugh();
  clearInterval(storm);
  await A(G.ui.fade(1, 1500));
  G.audio.set(G.audio.drone, 0, 1);
  await phone(K, 5);
}

// =====================================================================
// NIGHT 6 — Jumat Kliwon at the cemetery. Return the skins, face Darmo and the guardian.
async function night6(K) {
  const { G, A } = K;
  G.setEnv('makam');
  G.fx.setRain(true); G.audio.set(G.audio.rainGain, 0.06); G.audio.set(G.audio.drone, 0.035, 2);
  G.lampOn = true; G.lampDecay = 0.012; G.pressure = 1;
  G.darmoHide(); G.coolerLocked = true;
  const fl = (G.state.flags ||= {});
  const ghosts = [
    { seat: 'A1', mark: 'jahitan', order: 'a6', name: 'Andik' },
    { seat: 'A2', mark: 'kupu', order: 'm6', name: 'Mita' },
    { seat: 'B1', mark: 'tahilalat', order: 'sl6', name: 'Slamet' },
    { seat: 'B2', mark: 'singa', order: 'yg6', name: 'Yogi' },
    fl.warned ? { seat: 'C1', mark: 'parut', order: 'hd6', name: 'Hadi', standing: true } : { seat: 'C1', mark: 'hati', order: 'sr6', name: 'Sari', standing: true },
  ].map((g, i) => G.spawn({ name: g.name, look: { flayed: true, thin: true, seed: 50 + i, long: g.name === 'Mita' || g.name === 'Sari' }, order: g.order, ghostWant: g.mark, instant: true, watch: true, stay: true, flayedGhost: true, standing: g.standing }, g.seat));
  G.p.lock = true;
  await A(G.wait(0.8));
  G.lookAtPoint(new THREE.Vector3(1.65, 1.0, 4.2));
  await A(G.talk('n6_start'));
  G.lookTarget = null; G.p.lock = false;
  const pool = ['jahitan', 'kupu', 'tahilalat', 'singa', fl.warned ? 'parut' : 'hati'];
  const label = { kupu: 'Kulit bertato kupu-kupu', singa: 'Kulit bertato singa', tahilalat: 'Kulit dengan tahi lalat', jahitan: 'Kulit dengan bekas jahitan', hati: 'Kulit bertato hati kecil', parut: 'Kulit dengan bekas luka bakar' };
  G.coolerLabel = () => G.cook.hand ? null : (pool.length ? 'Ambil kulit dari kotak es' : null);
  G.coolerAct = async () => {
    if (G.cook.hand || !pool.length) return;
    const i = await G.choice(pool.map(m => label[m]).concat(['Batal']));
    if (i >= pool.length) return;
    const m = pool.splice(i, 1)[0];
    G.cook.setHand({ type: 'skin', mark: m }); G.audio.pick();
  };
  let returned = 0;
  const obj = () => G.objective(`Kembalikan kulit ke pemiliknya (${returned}/5). Dengarkan mereka.`);
  obj();
  G.on('giveSkin', async ({ c, mark }) => {
    if (mark === c.def.ghostWant) {
      await G.talk('ok6', { look: c.rig.head });
      G.audio.tone({ freq: 220, dur: 2, vol: 0.08, to: 440, verb: 0.8 });
      G.removeCustomer(c); returned++; obj();
    } else {
      pool.push(mark);
      G.talk('bad6', { look: c.rig.head });
      await G.scare('skin', 700);
    }
  });
  await A(G.until(() => returned >= 5));
  G.objective(''); G.coolerLabel = null; G.coolerAct = null;
  await A(G.wait(1.5));
  // Darmo arrives with the guardian behind him
  G.darmoAt(0.6, -3.5, 0);
  const gw = G.W.refs.genderuwo; gw.position.set(0.6, 0, -6.5); gw.rotation.y = 0; gw.visible = true;
  G.p.lock = true;
  G.audio.sting(1); G.audio.set(G.audio.drone, 0.07, 0.5);
  await A(G.talk('n6_darmo', { look: G.darmo.rig.head }));
  await A(G.talk('n6_offer', { look: G.darmo.rig.head }));
  // Sari followed you here (only if you warned her on night 3)
  let sari = null;
  if (fl.warned) {
    sari = G.spawn({ name: 'Mbak Sari', look: LOOK.sari, instant: true, noBubble: true, standing: true }, 'C1');
    G.audio.sting(0.6);
    await A(G.talk('n6_sari', { look: sari.rig.head }));
  }
  const eaten = G.eatCount(), clues = (G.state.clues || []).length;
  const opts = [], ids = [];
  if (clues >= 3 && !fl.denial) { opts.push('Akui: "Aku yang menabrak Mita."'); ids.push('confess'); }
  if (fl.joko && fl.followed) { opts.push('Panggil namanya: "Joko!"'); ids.push('joko'); }
  if (fl.gatot) { opts.push('Teriak: "Pak Gatot, sekarang!"'); ids.push('gatot'); }
  opts.push('Terima tawaran Cak Darmo'); ids.push('accept');
  opts.push('Lari'); ids.push('run');
  const pick = ids[await A(G.choice(opts))];
  const gwHead = new THREE.Vector3(0.6, 3, -6.5);
  const closeOut = async () => { G.darmoHide(); gw.visible = false; if (sari) G.removeCustomer(sari); G.setBlackout(false); await A(G.ui.fade(1, 1500)); G.ui.show(false); };
  if (pick === 'confess') {
    await A(G.talk('n6_confess', { look: gwHead }));
    if (sari) {
      await A(G.talk('n6_confess_sari', { look: sari.rig.head }));
      G.audio.sfx('scream_gw', 0.7, 0.3); await A(G.scare('gw', 1000));
      await closeOut(); await cardLines(K, 'end_kakak');
      return endWith(K, 'kakak');
    }
    if (eaten <= 1) {
      G.audio.scare(); G.setBlackout(true); await A(G.wait(2.4));
      await closeOut(); await cardLines(K, 'end_confess');
      return endWith(K, 'pengakuan');
    }
  } else if (pick === 'joko') {
    await A(G.talk('n6_joko', { look: gwHead }));
    G.audio.sfx('scream_gw', 1, 0.4); G.shake = 1; G.setBlackout(true); await A(G.wait(2));
    await closeOut(); await cardLines(K, 'end_joko');
    return endWith(K, 'joko');
  } else if (pick === 'gatot') {
    G.torch(true);
    await A(G.talk('n6_gatot', { look: G.darmo.rig.head }));
    for (let i = 0; i < 2; i++) { G.audio.burst({ freq: 1200, q: 0.4, dur: 0.3, vol: 1, attack: 0.001 }); G.ui.flashRed(); G.shake = 1.2; await A(G.wait(0.5)); }
    G.audio.sfx('scream_gw', 1, 0.2); G.setBlackout(true); await A(G.wait(2));
    await closeOut(); G.torch(false); await cardLines(K, 'end_saksi');
    return endWith(K, 'saksi');
  } else if (pick === 'accept') {
    await A(G.talk('n6_accept', { look: G.darmo.rig.head }));
    await A(G.scare('darmo', 1000));
    await closeOut(); await cardLines(K, 'end_heir');
    return endWith(K, 'penerus');
  } else if (fl.denial) {
    // you threw the truth into the gutter: night one, again
    await A(G.talk('n6_deny'));
    await A(G.ui.fade(1, 300)); G.audio.scare();
    gw.visible = false; if (sari) G.removeCustomer(sari);
    for (const c of [...G.customers]) G.removeCustomer(c);
    G.setEnv('gang'); G.fx.setRain(false); G.audio.set(G.audio.rainGain, 0); G.audio.set(G.audio.drone, 0.02, 1); G.lampOn = false;
    G.setPosters(Array(6).fill(POSTER.prabo));
    G.darmoAt(-0.25, 1.95, -Math.PI * 0.6); G.teleport(-1.2, 1.55, 0, -0.1);
    G.ui.night(1); G.setClock(23 * 60);
    await A(G.wait(1.2)); await A(G.ui.fade(0, 1400));
    await A(G.talk('ulang_meet', { look: G.darmo.rig.head }));
    G.scares.subliminal('prabo', 200);
    await A(G.ui.fade(1, 1500)); G.ui.show(false);
    await cardLines(K, 'end_ulang');
    return endWith(K, 'ulang');
  }
  if (eaten === 0) {
    await A(G.talk('n6_clean', { look: gwHead }));
    G.audio.scare(); G.setBlackout(true); await A(G.wait(2.4));
    G.darmoHide(); gw.visible = false; G.setBlackout(false);
    await A(G.ui.fade(1, 1500));
    G.ui.show(false);
    await cardLines(K, 'end_clean');
    return endWith(K, 'kembali');
  }
  await A(G.talk('n6_left'));
  G.darmoHide(); gw.visible = false;
  G.setBlackout(true); G.torch(true);
  G.p.lock = false; G.runSpeed = 2.7;
  G.objective('Lari ke motormu di ujung jalan!');
  const chaser = G.figure; G.showFigure(new THREE.Vector3(0.6, 0, 10), Math.PI); G.figureNear = -1;
  const speed = 1.4 + eaten * 0.25;
  let caught = false, started = false, kicks = 0;
  G.motorLabel = () => started ? null : 'Nyalakan motor';
  G.on('motor', async () => {
    kicks++;
    if (eaten >= 3) { G.audio.engine(false); if (kicks === 1) G.talk('n6_motor_fail'); return; }
    if (kicks < 3) { G.audio.engine(false); G.ui.toast('Ayo… nyala! (' + kicks + '/3)'); return; }
    started = true; G.audio.engine(true);
  });
  const off = G.on('tick', (dt) => {
    const f = chaser.rig.g, dx = G.p.x - f.position.x, dz = G.p.z - f.position.z, d = Math.hypot(dx, dz) || 1;
    chaser.rig.t += dt;
    f.position.x += dx / d * speed * dt; f.position.z += dz / d * speed * dt; f.rotation.y = Math.atan2(dx, dz);
    poseStand(chaser.rig, chaser.rig.t * 1.4, 1); chaser.rig.arms.forEach(a => (a.ap.rotation.x = -1.3));
    if (d < 0.75) caught = true;
    G.fear = Math.max(0, 0.6 - d * 0.08);
    if (Math.random() < dt * 0.8) G.audio.whisper(0.6);
  });
  for (; ;) {
    await A(G.until(() => caught || started));
    if (started) break;
    G.p.lock = true;
    await A(G.scare('flayed', 1000));
    if (eaten >= 3) { off(); return endNew(K); }
    await A(G.ui.fade(1, 400));
    caught = false; kicks = 0;
    G.teleport(-1.2, 1.55, 0); chaser.rig.g.position.set(0.6, 0, 10);
    await A(G.ui.fade(0, 400)); G.p.lock = false;
    G.ui.toast('Jangan berhenti. Lari ke motor!');
  }
  off(); G.hideFigure(); G.p.lock = true; G.fear = 0;
  await A(G.wait(1.5));
  await A(G.ui.fade(1, 1500));
  G.ui.show(false); G.torch(false);
  await cardLines(K, 'end_scar');
  return endWith(K, 'bekas');
}

async function endNew(K) {
  const { G, A } = K;
  await A(G.ui.fade(1, 1200));
  G.ui.show(false); G.torch(false); G.fear = 0;
  await cardLines(K, 'end_new');
  return endWith(K, 'baru');
}

// ---------- death: caught → dragged to the table in the gudang → skinned ----------
async function skinned(K, grabKey, id) {
  const { G, A } = K;
  G.p.lock = true; G.objective(''); G.ui.prompt('');
  const death = document.getElementById('death');
  // 1. he is right behind you
  if (grabKey) {
    let dx = G.p.x - Math.sin(G.p.yaw) * 0.9, dz = G.p.z - Math.cos(G.p.yaw) * 0.9;
    if (G.p.z > 8.7) { dx = Math.min(-0.25, Math.max(-3.15, dx)); dz = Math.min(12.8, Math.max(8.85, dz)); }
    G.darmoAt(dx, dz, Math.atan2(G.p.x - dx, G.p.z - dz));
    G.lookAtPoint(G.darmo.rig.head); G.audio.sting(1);
    await A(G.wait(0.5));
    await A(G.talk(grabKey, { look: G.darmo.rig.head, keepLock: true }));
  }
  G.audio.scare(); G.audio.sfx('scream_ghost', 0.5); G.shake = 1.4; G.ui.flashRed();
  await A(G.scare('darmo', 1000));
  await A(G.ui.fade(1, 80)); G.audio.thump(); G.lookTarget = null;
  await A(G.wait(1.6));
  // 2. on the butcher's table, looking up at the bulb
  for (const c of [...G.customers]) G.removeCustomer(c);
  G.setEnv('gang'); G.setDoor(false); G.fx.setRain(false); G.torch(false); G.blackout = false; G.hideFigure();
  const table = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.6 }));
  table.position.set(-1.5, 0.78, 11.2); G.scene.add(table);
  // the bulb hangs behind his head: he is a silhouette with a lit rim, the face only shows when it swings
  const bulb = new THREE.PointLight(0xffb070, 4, 4, 1.8); bulb.position.set(-1.5, 2.25, 10.1); G.scene.add(bulb);
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8 })); bulbMesh.position.copy(bulb.position); G.scene.add(bulbMesh);
  const under = new THREE.PointLight(0x9a1408, 1.6, 2.2, 2); under.position.set(-1.5, 0.9, 10.9); G.scene.add(under);
  // his real face
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.36), new THREE.MeshStandardMaterial({ map: horrorFace('darmo', 0), transparent: true, alphaTest: 0.1, roughness: 0.55 }));
  mask.position.set(0, 0.02, 0.135); G.darmo.rig.head.add(mask);
  const worldLights = []; G.scene.traverse(o => { if (o.isLight && o !== bulb && o !== under && o.intensity > 0 && !o.isAmbientLight && !o.isHemisphereLight && o.parent !== G.camera) { worldLights.push([o, o.intensity]); o.intensity *= 0.15; } });
  const knife = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.006), new THREE.MeshStandardMaterial({ color: 0xd8dce0, metalness: 1, roughness: 0.18, emissive: 0x2a2a2a }));
  blade.position.y = -0.22; knife.add(blade);
  const smear = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.14), new THREE.MeshBasicMaterial({ color: 0x5a0000, transparent: true, opacity: 0.85 }));
  smear.position.set(0.004, -0.3, 0.0035); knife.add(smear);
  knife.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.025), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 })));
  const arm = G.darmo.rig.arms[1] || G.darmo.rig.arms[0];
  knife.scale.setScalar(1.3); G.darmo.rig.g.add(knife);
  G.teleport(-1.5, 11.65, 0, 0.9, 0.95);
  G.darmoAt(-1.5, 10.35, 0, 'hold'); G.darmo.rig.g.rotation.x = 0.28;
  G.lookAtPoint(G.darmo.rig.head);
  G.audio.set(G.audio.drone, 0.06, 0.5); G.audio.heartbeat(8);
  G.ui.show(false); death.style.opacity = 0.45;
  let t0 = G.time, phase = 0;
  const off = G.on('tick', (dt) => {
    const t = G.time - t0;
    bulb.position.x = -1.5 + Math.sin(t * 1.3) * 0.35; bulbMesh.position.x = bulb.position.x;   // the bulb swings
    bulb.position.z = 10.1 + Math.cos(t * 1.3) * 0.25; bulbMesh.position.z = bulb.position.z;
    bulb.intensity = 4 * (0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 2.3));
    // the knife comes up beside his face, then down
    // the knife: held up beside his face, turning so the blade catches the bulb, then it comes down
    const sw = phase ? Math.abs(Math.sin(t * 7)) : 0;
    knife.position.set(0.2 - sw * 0.15, 1.62 + Math.sin(t * 0.8) * 0.03 - sw * 0.45, 0.32 + sw * 0.4);
    knife.rotation.set(Math.PI + 0.25 + sw * 1.2, Math.sin(t * 1.7) * 0.6, 0.35);
    arm.ap.rotation.x = phase ? -1.1 - sw * 0.6 : -0.9;
    G.darmo.rig.neck.rotation.z = Math.sin(t * 0.6) * 0.25;                                     // head tilts, curious
    G.p.yaw += Math.sin(t * 13) * 0.002 * (1 + phase);                                       // struggling
  });
  await A(G.ui.fade(0, 900));
  await A(G.talk('death_table', { look: G.darmo.rig.head, keepLock: true }));
  // 3. the cut
  phase = 1; G.lookTarget = null; G.p.pitch = 0.35;
  for (let i = 0; i < 3; i++) {
    G.audio.burst({ freq: 3200, q: 2.5, dur: 0.35, vol: 0.35, attack: 0.01 });
    G.audio.sfx('scream_ghost', 0.8, 0.2 + i * 0.1); G.ui.flashRed(); G.shake = 1;
    death.style.opacity = 0.55 + i * 0.15; G.fear = 0.5 + i * 0.2;
    await A(G.wait(0.7));
  }
  G.scares.subliminal('prabo', 260);
  await A(G.wait(0.4));
  await A(G.ui.fade(1, 200));
  off(); G.darmo.rig.g.remove(knife); G.darmo.rig.head.remove(mask); G.darmo.rig.g.rotation.x = 0; G.darmo.rig.neck.rotation.z = 0;
  worldLights.forEach(([o, v]) => (o.intensity = v));
  G.scene.remove(table, bulb, bulbMesh, under); death.style.opacity = 0; G.fear = 0;
  G.audio.set(G.audio.drone, 0, 1);
  await A(G.wait(1.2));
  G.ui.show(false);
  return id;
}

const endWith = (K, id) => finish(K, END[id].death ? 'Mati' : 'Akhir', END[id].title, END[id].desc, id);
async function finish(K, kicker, title, sub, id) {
  const { G } = K;
  if (id) G.gotEnding(id);
  const got = G.endingsGot().length;
  G.ui.hideCard(); G.inGame = false;
  G.ui.fade(0, 300);
  G.ui.ending(kicker, title, sub, `Jatah dimakan: ${G.eatCount()}/5 · Penghasilan: Rp ${G.state.money.toLocaleString('id-ID')}. Petunjuk: ${(G.state.clues || []).length}/4 · Akhir ditemukan: ${got}/${ENDINGS.length}.`);
  const fl = G.state.flags || {}, path = [];
  if (fl.read) path.push(fl.page ? 'menyobek buku kas' : 'membaca buku kas');
  if (fl.warned) path.push('memperingatkan Sari');
  if (fl.followed) path.push('mengikuti Darmo ke makam');
  if (fl.gatot || fl.snitch) path.push('lapor Pak Gatot');
  if (fl.denial === true) path.push('membuang helm'); else if (fl.denial === false) path.push('menyimpan helm');
  if (path.length) document.getElementById('end-stats').textContent += ' Jalanmu: ' + path.join(' · ') + '.';
  const dead = id && END[id] && END[id].death;
  document.getElementById('btn-end-retry').hidden = !dead;
  // a death keeps the save so the same night can be tried again
  if (!dead) try { localStorage.removeItem('satekulit_v1'); } catch (e) { }
  return 'ended';
}

// test hooks (headless screenshots)
export const __debug = { skinned, cardLines, endWith };
