// Night scripts. Each night has its own core mechanic:
// 1 cooking tutorial · 2 marked skin (don't serve it) · 3 sneak into the gudang while Darmo is out
// 4 rain + dying charcoal, then the freezer · 5 return the skins to their owners, then run.
import * as THREE from 'three';
import { PHONE, TIPS, GHOSTS } from './script.js';
import { plateMesh } from './cook.js';
import { tex } from './tex.js';
import { makeHuman, poseStand } from './npc.js';


export const ENDINGS = [
  { id: 'pengakuan', title: 'Pengakuan', desc: 'Kamu mengakui malam 14 Agustus. Mereka pergi dengan tenang. Tapi warungnya buka lagi.', hint: 'Temukan kebenaran tentang dirimu, lalu jangan lari darinya.' },
  { id: 'kembali', title: 'Kulit Kembali', desc: 'Kamu tidak pernah menelan jatah. Tapi kamu tidak pernah bilang yang sebenarnya.', hint: 'Jangan makan satu pun jatah.' },
  { id: 'bekas', title: 'Bekas', desc: 'Kamu lolos dengan motor. Yang kamu telan tetap tinggal di kulitmu.', hint: 'Makan sedikit, lalu lari.' },
  { id: 'baru', title: 'Kulit Baru', desc: 'Kamu terlalu sering makan jatah. Sekarang kamu jatahnya.', hint: 'Makan terlalu banyak.' },
  { id: 'penerus', title: 'Penerus', desc: 'Kamu menerima tawaran Cak Darmo. Warung itu sekarang milikmu.', hint: 'Dengarkan tawaran Cak Darmo sampai habis.' },
  { id: 'joko', title: 'Putu', desc: 'Kamu memanggil nama yang sudah tiga puluh tahun dilupakan.', hint: 'Ikuti Cak Darmo ke makam, dan baca buku kasnya sampai halaman terakhir.' },
];
export const NIGHTS = ['', 'Malam Pertama', 'Malam Kedua', 'Malam Ketiga', 'Malam Keempat', 'Malam Kelima', 'Malam Jumat Kliwon'];
const PLACE = ['', 'Gang Kenari, Kayutangan', 'Gang Kenari, Kayutangan', 'Gang Kenari, Kayutangan', 'Jalan Makam Kalisari', 'Gang Kenari, Kayutangan', 'Jalan Makam Kalisari'];

const LOOK = {
  hadi: { shirt: '#6a5a3a', stripe: '#3a2f1f', pants: '#2a2a2a', skin: '#94643f', hat: 'cap', capC: 0x2a2a44, face: { old: true }, seed: 21 },
  yogi: { shirt: '#2f8a3f', shirtText: 'OJOL', pants: '#1f1f22', skin: '#b07a52', hat: 'helm', armMark: 'singa', seed: 22 },
  sari: { shirt: '#e6eef0', pants: '#dfe7ea', skin: '#c99a74', hair: '#120c0a', long: true, face: { lip: '#9a3b40' }, seed: 23 },
  mita: { shirt: '#d8d6cc', pants: '#d0cec4', skin: '#d8c6b4', hair: '#0a0808', long: true, veil: true, armMark: 'kupu', face: { eye: '#000' }, seed: 24 },
  faceless: { shirt: '#3a3a3a', pants: '#252525', skin: '#cdb8a6', faceless: true, hair: '#0c0c0c', seed: 25 },
  supri: { shirt: '#4a5a6a', stripe: '#2a3a4a', pants: '#2a2622', skin: '#8f5f3a', hat: 'cap', capC: 0x8a6a20, face: { mustache: true, beard: true }, belly: true, seed: 27 },
  ginah: { shirt: '#6a4a5a', pants: '#3a2a22', sarung: '#5a3a2a', skin: '#a88a70', hair: '#cfcfc8', long: true, face: { old: true, pale: true, eye: '#555' }, thin: true, seed: 28 },
  gatot: { shirt: '#6e5e3e', pants: '#3a3626', skin: '#a8754e', hat: 'cap', capC: 0x3a3626, face: { mustache: true }, seed: 26 },
};
const POSTER = {
  andik: { name: 'ANDIK SAPUTRA', info: ['20 th, pegawai warung', 'bekas jahitan di lutut'], hair: '#1a1210', old2: true, seed: 31 },
  mita: { name: 'MITA AYU L.', info: ['19 th, mahasiswi', 'tato kupu-kupu'], hair: '#0a0808', long: true, face: { lip: '#9a3b40' }, seed: 32 },
  slamet: { name: 'SLAMET', info: ['54 th, juru parkir', 'tahi lalat di pipi'], hair: '#555', face: { mole: true, old: true }, seed: 33 },
  yogi: { name: 'YOGI PRATAMA', info: ['27 th, ojek daring', 'tato singa di lengan'], hair: '#1a1210', seed: 34 },
  sari: { name: 'SARI W.', info: ['26 th, perawat', 'tato hati di leher'], hair: '#120c0a', long: true, face: { lip: '#9a3b40' }, seed: 35 },
};
const bloody = (o) => ({ ...o, blood: true });

export async function runNight(G, start, alive) {
  const A = async (p) => { const r = await p; if (!alive()) throw 'abort'; return r; };
  const K = { G, A, alive };
  let n = start;
  if (n === 0) { await prolog(K); n = 1; }
  while (n <= 6) {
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
    all.push(p);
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
  const msgs = [...PHONE['after' + n]];
  if (G.state.ate[n - 1] && PHONE['after' + n + '_ate']) msgs.push(...PHONE['after' + n + '_ate']);
  if (n === 4) { try { const url = G.scares.photoBehind(G.ghostRig); msgs.push(['+62 8xx', { img: url }], ['+62 8xx', 'noleh']); } catch (e) { } }
  await A(G.ui.phone(msgs, ['', '03:41', '03:52', '04:07', '04:20', '04:33'][n]));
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
  let inside = false, read = false;
  G.doorLabel = () => G.doorOpen ? null : 'Buka pintu gudang';
  G.on('door', () => { if (!G.doorOpen) { G.setDoor(true); G.audio.door(); G.talk('n3_gudang'); } });
  G.ledgerOn = true;
  G.objective('Cak Darmo belum kembali. Gudang… (atau tunggu di gerobak)');
  let reading = false;
  const readP = G.once('ledger').then(async () => {
    read = true; reading = true; G.ledgerOn = false; G.audio.sting(0.8);
    await G.talk('n3_ledger', { look: G.W.refs.ledger.position.clone() });
    G.clue('buku'); G.state.flags = G.state.flags || {}; G.state.flags.joko = true;
    setTimeout(() => K.alive() && G.scares.subliminal('flayed', 90), 1500);
    G.audio.heartbeat(5);
    await G.talk('n3_steps');
    G.objective('Keluar dari gudang. Sekarang!'); reading = false;
  });
  const timer = (async () => { await G.wait(110); await G.until(() => !reading && !G.ui.busy); })();
  await A(Promise.race([readP.then(() => G.wait(9)), timer]));
  inside = G.p.z > 8.7;
  G.objective('');
  if (inside) {
    G.darmoAt(-1.9, 8.1, 0); G.audio.door();
    G.p.lock = true; await A(G.scare('darmo', 1000)); await A(G.talk('n3_caught', { look: G.darmo.rig.head })); G.audio.sting(1);
    await A(G.ui.fade(1, 500)); G.teleport(-1.2, 1.55, 0); G.setDoor(false); G.darmoAt(-0.25, 1.95, -Math.PI * 0.6); await A(G.ui.fade(0, 500));
    G.p.lock = false;
  } else {
    G.setDoor(false);
    G.darmoAt(0.6, -12, 0); await A(G.darmoWalk([[0.6, 1.4], [-0.25, 1.95]]));
    G.darmo.rig.g.rotation.y = -Math.PI * 0.6;
    await A(G.talk('n3_back', { look: G.darmo.rig.head }));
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
  await serveRound(K, [
    {
      def: { name: 'Pak Supri', look: LOOK.supri, sauce: 'kecap', side: 'nasi', order: 'supri_order', served: 'supri_served', eatTime: 6 }, seat: 'A1', waitFor: 'served',
      after: async () => {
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
  ], 1);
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
  G.setPosters([POSTER.andik, POSTER.mita, POSTER.yogi, POSTER.sari]);
  G.fx.setRain(true); G.audio.set(G.audio.rainGain, 0.12); G.cook.decay = 0.06; G.scene.fog.density = 0.1;
  G.darmoAt(-0.25, 1.95, -Math.PI * 0.6);
  G.p.lock = true;
  await A(G.talk('n5_meet', { look: G.darmo.rig.head }));
  G.p.lock = false;
  G.darmoWalk([[-0.3, 4.2], [-2.4, 6.6]]).then(() => G.darmoAt(-2.7, 6.9, Math.PI * 0.8, 'sit'));
  hauntFrom(K, 20);
  (async () => { await G.until(() => G.lookingAt(G.W.refs.posterSlots[3], 7, 0.97)); if (K.alive()) { G.audio.sting(0.5); G.talk('n5_poster'); } })();
  const storm = setInterval(() => { if (!K.alive()) return clearInterval(storm); if (Math.random() < 0.4) { G.audio.thunder(); G.flicker(0.8); } }, 9000);
  await serveRound(K, [
    {
      def: { name: 'Pak Gatot', look: LOOK.gatot, sauce: 'kacang', side: 'lontong', order: 'gatot_order', served: 'gatot_served' }, seat: 'A1', waitFor: 'ordered',
      after: null,
    },
  ], 1);
  G.setClock(1 * 60 + 40);
  await eatScene(K, 5, 'n5_close', 'n5_eat', 'n5_toss', 'hati');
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
  G.showSkins(true);
  G.audio.set(G.audio.drone, 0.05, 1);
  G.p.lock = false; G.objective('');
  await A(Promise.race([G.until(() => G.lookingAt(G.W.refs.skinWirePos[1], 4, 0.8)), G.wait(7)]));
  await A(G.scare('flayed', 900));
  G.darmoAt(-1.9, 8.2, 0);
  G.p.lock = true;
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
  const ghosts = [
    { seat: 'A1', mark: 'jahitan', order: 'a6', name: 'Andik' },
    { seat: 'A2', mark: 'kupu', order: 'm6', name: 'Mita' },
    { seat: 'B1', mark: 'tahilalat', order: 'sl6', name: 'Slamet' },
    { seat: 'B2', mark: 'singa', order: 'yg6', name: 'Yogi' },
    { seat: 'C1', mark: 'hati', order: 'sr6', name: 'Sari', standing: true },
  ].map((g, i) => G.spawn({ name: g.name, look: { flayed: true, thin: true, seed: 50 + i, long: g.name === 'Mita' || g.name === 'Sari' }, order: g.order, ghostWant: g.mark, instant: true, watch: true, stay: true, flayedGhost: true, standing: g.standing }, g.seat));
  G.p.lock = true;
  await A(G.wait(0.8));
  G.lookAtPoint(new THREE.Vector3(1.65, 1.0, 4.2));
  await A(G.talk('n6_start'));
  G.lookTarget = null; G.p.lock = false;
  const pool = ['jahitan', 'kupu', 'tahilalat', 'singa', 'hati'];
  const label = { kupu: 'Kulit bertato kupu-kupu', singa: 'Kulit bertato singa', tahilalat: 'Kulit dengan tahi lalat', jahitan: 'Kulit dengan bekas jahitan', hati: 'Kulit bertato hati kecil' };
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
  const eaten = G.eatCount(), clues = (G.state.clues || []).length, fl = G.state.flags || {};
  const opts = [], ids = [];
  if (clues >= 3) { opts.push('Akui: "Aku yang menabrak Mita."'); ids.push('confess'); }
  if (fl.joko && fl.followed) { opts.push('Panggil namanya: "Joko!"'); ids.push('joko'); }
  opts.push('Terima tawaran Cak Darmo'); ids.push('accept');
  opts.push('Lari'); ids.push('run');
  const pick = ids[await A(G.choice(opts))];
  const gwHead = new THREE.Vector3(0.6, 3, -6.5);
  if (pick === 'confess') {
    await A(G.talk('n6_confess', { look: gwHead }));
    if (eaten <= 1) {
      G.audio.scare(); G.setBlackout(true); await A(G.wait(2.4));
      G.darmoHide(); gw.visible = false; G.setBlackout(false);
      await A(G.ui.fade(1, 1500)); G.ui.show(false);
      await cardLines(K, 'end_confess');
      return finish(K, 'Akhir', 'Pengakuan', ENDINGS[0].desc, 'pengakuan');
    }
  } else if (pick === 'joko') {
    await A(G.talk('n6_joko', { look: gwHead }));
    G.audio.sfx('scream_gw', 1, 0.4); G.shake = 1; G.setBlackout(true); await A(G.wait(2));
    G.darmoHide(); gw.visible = false; G.setBlackout(false);
    await A(G.ui.fade(1, 1500)); G.ui.show(false);
    await cardLines(K, 'end_joko');
    return finish(K, 'Akhir', 'Putu', ENDINGS[5].desc, 'joko');
  } else if (pick === 'accept') {
    await A(G.talk('n6_accept', { look: G.darmo.rig.head }));
    await A(G.scare('darmo', 1000));
    await A(G.ui.fade(1, 1500)); G.ui.show(false);
    await cardLines(K, 'end_heir');
    return finish(K, 'Akhir', 'Penerus', ENDINGS[4].desc, 'penerus');
  }
  if (eaten === 0) {
    await A(G.talk('n6_clean', { look: gwHead }));
    G.audio.scare(); G.setBlackout(true); await A(G.wait(2.4));
    G.darmoHide(); gw.visible = false; G.setBlackout(false);
    await A(G.ui.fade(1, 1500));
    G.ui.show(false);
    await cardLines(K, 'end_clean');
    return finish(K, 'Akhir', 'Kulit Kembali', ENDINGS[1].desc, 'kembali');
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
  return finish(K, 'Akhir', 'Bekas', ENDINGS[2].desc, 'bekas');
}

async function endNew(K) {
  const { G, A } = K;
  await A(G.ui.fade(1, 1200));
  G.ui.show(false); G.torch(false); G.fear = 0;
  await cardLines(K, 'end_new');
  return finish(K, 'Akhir', 'Kulit Baru', ENDINGS[3].desc, 'baru');
}

async function finish(K, kicker, title, sub, id) {
  const { G } = K;
  if (id) G.gotEnding(id);
  const got = G.endingsGot().length;
  G.ui.hideCard(); G.inGame = false;
  G.ui.fade(0, 300);
  G.ui.ending(kicker, title, sub, `Jatah dimakan: ${G.eatCount()}/5 · Penghasilan: Rp ${G.state.money.toLocaleString('id-ID')}. Petunjuk: ${(G.state.clues || []).length}/4 · Akhir ditemukan: ${got}/${ENDINGS.length}.`);
  try { localStorage.removeItem('satekulit_v1'); } catch (e) { }
  return 'ended';
}
