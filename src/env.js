// Extra environments: Malang details for the gang, the roadside by the old cemetery, sky, light shafts.
import * as THREE from 'three';
import { tex, rng } from './tex.js';
import { makeHuman, makeGenderuwo, poseStand } from './npc.js';
import { dressGhost, horrorFace } from './scare.js';
import { cloneModel, hasModel } from './assets3d.js';

import { toPBR } from './pbr.js';
const lam = (o) => toPBR(new THREE.MeshLambertMaterial(o));
const basic = (o) => new THREE.MeshBasicMaterial(o);

export function buildSky(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    basic({ map: tex('sky'), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.material.map.wrapS = THREE.RepeatWrapping; sky.material.map.repeat.x = 2;
  sky.renderOrder = -10; scene.add(sky);
  return sky;
}

// additive cone under a lamp — fake volumetric light
export function lightShaft(parent, x, y, z, h, r, color, op = 0.08) {
  const g = new THREE.ConeGeometry(r, h, 20, 1, true);
  g.translate(0, -h / 2, 0);
  const m = new THREE.Mesh(g, basic({ color, map: shaftTex(), transparent: true, opacity: op * 3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, y, z); parent.add(m);
  return m;
}

let _shaft = null;
function shaftTex() {
  if (_shaft) return _shaft;
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  _shaft = new THREE.CanvasTexture(c); _shaft.flipY = false; return _shaft;
}
// low drifting mist sprites
export function mist(parent, n, area, seed = 1) {
  const r = rng(seed), arr = [];
  const mat = new THREE.SpriteMaterial({ map: tex('smoke'), color: 0x9aa4b4, transparent: true, opacity: 0.16, depthWrite: false, fog: true });
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(mat); const sc = 3 + r() * 4; s.scale.set(sc, sc * 0.45, 1);
    s.position.set(area[0] + r() * (area[1] - area[0]), 0.3 + r() * 0.5, area[2] + r() * (area[3] - area[2]));
    s.userData.v = 0.1 + r() * 0.2; parent.add(s); arr.push(s);
  }
  return arr;
}

export function buildGangExtras(W) {
  const { box, plane, col } = W; const R = W.refs; const gang = W.gang;
  W.setParent(gang, 'gang');
  // Kayutangan colonial shopfronts across the main road
  const fac = [['TOKO SINAR 1938', '#cfc6ae'], ['KAJOETANGAN', '#bdb6a0'], ['APOTEK MERDEKA', '#c9c2b0'], ['TOKO MAS', '#c4b9a0']];
  const colModels = ['colonial_long_block', 'colonial_corner_building', 'colonial_house', 'colonial_long_block'];
  if (hasModel('colonial_long_block') && hasModel('colonial_house')) {
    colModels.forEach((mkKey, i) => {
      const x = -13 + i * 8.8;
      if (hasModel(mkKey)) {
        const b = cloneModel(mkKey, { height: 7.4, env: 0.25 });
        b.position.set(x, 0, -45.5); gang.add(b);
      }
    });
  } else {
    fac.forEach(([t, c], i) => {
      const x = -13 + i * 8.5;
      box(8.4, 7, 0.5, lam({ map: tex('facade', { text: t, c, seed: 120 + i, lit: i === 1 }) }), x, 3.5, -42.5);
      box(8.4, 0.4, 0.8, lam({ color: 0x9a9280 }), x, 7.1, -42.3);
    });
  }
  plane(30, 2.5, lam({ color: 0x77736a }), 0, 0.02, -41, 0, -Math.PI / 2);
  // blue angkot (route ADL) parked on Jl. Basuki Rahmat
  if (hasModel('angkot')) {
    const ang = cloneModel('angkot', { height: 1.85, env: 0.45 });
    ang.position.set(5.5, 0, -37.6); ang.rotation.y = Math.PI / 2; gang.add(ang);
  } else {
    const ang = new THREE.Group();
    const aTex = lam({ map: tex('angkot', { code: 'ADL' }) });
    box(4.2, 1.6, 1.7, aTex, 0, 1.05, 0, ang);
    box(1.0, 1.1, 1.7, lam({ color: 0x1f5fb0 }), 2.55, 0.8, 0, ang);
    box(0.05, 0.6, 1.5, lam({ color: 0x0c1a2a }), 3.06, 1.1, 0, ang);
    for (const [wx, wz] of [[-1.3, 0.85], [1.6, 0.85], [-1.3, -0.85], [1.6, -0.85]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 14), lam({ color: 0x111111 })); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.33, wz); ang.add(w);
    }
    ang.position.set(5.5, 0, -37.6); gang.add(ang);
  }
  // parked becak near the alley mouth
  if (hasModel('becak')) {
    const bc = cloneModel('becak', { height: 1.35, env: 0.35 });
    bc.position.set(-2.45, 0, -31.2); bc.rotation.y = 0.25; gang.add(bc);
    col(-2.9, -2.0, -32.1, -30.3);
  }
  // street name sign
  const jl = plane(1.6, 0.42, lam({ map: tex('sign', { lines: [['JL. BASUKI RAHMAT', 13], ['KAYUTANGAN', 10]], bg: '#174a8a', fg: '#ffffff' }), side: THREE.DoubleSide }), -3.2, 2.9, -33.6);
  box(0.06, 3, 0.06, lam({ color: 0x555555 }), -3.2, 1.5, -33.6);
  // graffiti & walikan stickers on alley walls
  plane(2.6, 0.65, lam({ map: tex('graffiti', { text: 'KERA NGALAM', c: '#2a6fd0' }), transparent: true }), -3.39, 1.3, -10, Math.PI / 2);
  plane(2.2, 0.55, lam({ map: tex('graffiti', { text: 'NAKAM SATE', c: '#d04a2a' }), transparent: true }), 3.39, 1.1, -17, -Math.PI / 2);
  plane(1.8, 0.45, lam({ map: tex('graffiti', { text: 'OYI SAM', c: '#e0c030' }), transparent: true }), -3.39, 1.9, -25, Math.PI / 2);
  plane(1.1, 0.5, lam({ map: tex('sign', { lines: [['KOS PUTRA', 14], ['AREK NGALAM', 11]], bg: '#f1ede0', fg: '#1a3a7a' }) }), 3.39, 2.1, -8, -Math.PI / 2);
  plane(1.0, 0.45, lam({ map: tex('sign', { lines: [['BAKSO', 15], ['CAK MAT', 11]], bg: '#c8261c', fg: '#fff2c0' }) }), -3.39, 2.2, -19, Math.PI / 2);
  // pos ronda with a kentongan
  if (hasModel('guard_post')) {
    const pos = cloneModel('guard_post', { height: 2.5, env: 0.3 });
    pos.position.set(2.45, 0, -14.5); pos.rotation.y = -Math.PI / 2; gang.add(pos);
  } else {
    const pos = new THREE.Group();
    const wd = lam({ map: tex('wood', { c: '#5a4028' }) });
    box(1.8, 0.08, 1.4, wd, 0, 0.5, 0, pos);
    for (const [px, pz] of [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]]) box(0.08, 2.2, 0.08, wd, px, 1.1, pz, pos);
    const roof = box(2.2, 0.06, 1.8, lam({ map: tex('metal', { c: '#5a4a3a' }) }), 0, 2.25, 0, pos); roof.rotation.z = 0.12;
    const ken = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 10), lam({ map: tex('wood', { c: '#8a6a3a' }) })); ken.position.set(0.85, 1.4, -0.65); pos.add(ken);
    pos.position.set(2.4, 0, -14.5); pos.rotation.y = Math.PI / 2; gang.add(pos);
  }
  col(1.6, 3.3, -15.5, -13.5);
  // parked motorbikes & potted plants along the alley
  for (const [x, z, ry] of [[-2.7, -6, 0.2], [-2.6, -18, -0.1], [2.7, -24, 0.1]]) {
    if (hasModel('underbone_motorcycle')) {
      const m = cloneModel('underbone_motorcycle', { height: 1.05, env: 0.4, tint: [0x9a3030, 0x444444, 0xd0d0d0][Math.abs(z | 0) % 3] });
      m.position.set(x, 0, z); m.rotation.y = ry; gang.add(m);
    } else {
      const m = new THREE.Group();
      box(0.25, 0.32, 1.1, lam({ color: [0x7a1010, 0x222222, 0xd0d0d0][Math.abs(z | 0) % 3] }), 0, 0.55, 0, m);
      for (const zz of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 14), lam({ color: 0x0b0b0b })); w.rotation.y = Math.PI / 2; w.position.set(0, 0.28, zz); m.add(w); }
      m.position.set(x, 0, z); m.rotation.y = ry; gang.add(m);
    }
    col(x - 0.3, x + 0.3, z - 0.7, z + 0.7);
  }
  for (const [x, z] of [[-3.1, -3.5], [-3.1, -12], [3.1, -20.5], [3.1, -9.5]]) {
    if (hasModel('potted_plant')) {
      const pp = cloneModel('potted_plant', { height: 0.95, env: 0.3 });
      pp.position.set(x, 0, z); gang.add(pp);
    } else {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 10), lam({ color: 0x7a3a1a })); pot.position.set(x, 0.17, z); gang.add(pot);
      const leaf = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('leaves', { seed: z | 0 }), alphaTest: 0.5 })); leaf.scale.set(0.9, 0.9, 1); leaf.position.set(x, 0.75, z); gang.add(leaf);
    }
  }
  // laundry line between the houses
  box(6.6, 0.01, 0.01, basic({ color: 0x111111 }), 0, 3.0, -11.5);
  [['#a83232', -1.8], ['#e8e8e0', -0.6], ['#2f5f8f', 0.7], ['#d8b030', 1.9]].forEach(([c, x]) => { const cl = plane(0.55, 0.75, lam({ map: tex('cloth', { c }), side: THREE.DoubleSide }), x, 2.6, -11.5); cl.userData.sway = true; });
  // light shafts
  R.bulbShaft = lightShaft(W.scene, 0.2, 2.2, 2.6, 2.2, 2.3, 0xffb870, 0.05);
  R.streetShaft = lightShaft(gang, -2.3, 3.85, -22, 3.85, 2.2, 0x9fe0c0, 0.06);
  W.setParent(W.scene, null);
}

export function buildMakam(W) {
  const scene = W.scene, R = W.refs, { box, plane, col } = W;
  const mk = new THREE.Group(); mk.name = 'makam'; mk.visible = false; scene.add(mk); W.makam = mk;
  W.setParent(mk, 'makam');
  const r = rng(404);
  // cracked village road + dirt shoulders
  plane(6.4, 80, lam({ map: tex('asphalt', { rep: [3, 34] }), color: 0x9a9a9a }), 0.3, 0.002, -5, 0, -Math.PI / 2);
  plane(60, 80, lam({ map: tex('dirt', { rep: [24, 32] }) }), 0, 0, -5, 0, -Math.PI / 2);
  // cemetery wall on the left, gate at z -8..-6
  const wallM = lam({ map: tex('wall', { c: '#a8a496', seed: 501, rep: [3, 1] }) });
  for (const [z0, z1] of [[-45, -8], [-6, 35]]) {
    const len = z1 - z0; box(0.3, 0.95, len, wallM, -3.6, 0.47, (z0 + z1) / 2); col(-3.8, -3.4, z0, z1);
  }
  for (const z of [-8.2, -5.8]) { box(0.5, 1.9, 0.5, wallM, -3.6, 0.95, z); box(0.6, 0.15, 0.6, wallM, -3.6, 1.95, z); }
  const gateSign = plane(2.2, 0.5, lam({ map: tex('sign', { lines: [['MAKAM UMUM', 16], ['DESA KALISARI', 10]], bg: '#e8e4d4', fg: '#2a2a2a' }), side: THREE.DoubleSide }), -3.6, 2.3, -7, Math.PI / 2);
  box(0.05, 0.05, 2.4, lam({ color: 0x333333 }), -3.6, 2.05, -7);
  // graves: Javanese mounds with head/foot stones, a few with white cloth
  R.graves = [];
  for (let i = 0; i < 70; i++) {
    const x = -5.5 - r() * 15, z = -30 + r() * 48;
    if (Math.hypot(x + 11, z - 6) < 3.2) continue; // keep the beringin clear
    if (Math.abs(z + 7) < 1.2 && x > -9) continue; // path from the gate
    const g = new THREE.Group();
    const mound = box(0.7, 0.25, 1.7, lam({ map: tex('dirt', { rep: [1, 2] }) }), 0, 0.12, 0, g);
    const stoneM = lam({ map: tex('stone', { seed: 600 + i, c: ['#9a9a92', '#b0aca0', '#7a7a72'][i % 3], text: i % 4 === 0 ? ['R.I.P', '1987'] : null }) });
    const h = 0.55 + r() * 0.35;
    box(0.42, h, 0.12, stoneM, 0, h / 2 + 0.1, -0.8, g).rotation.z = (r() - 0.5) * 0.25;
    box(0.36, h * 0.7, 0.1, stoneM, 0, h * 0.35 + 0.1, 0.8, g).rotation.z = (r() - 0.5) * 0.3;
    if (r() < 0.25) { const cl = plane(0.5, 0.7, lam({ map: tex('shroud'), side: THREE.DoubleSide }), 0, h * 0.55 + 0.1, -0.73, 0, 0, g); }
    if (r() < 0.3) for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), lam({ color: k % 2 ? 0xd8302a : 0xf0e8d0 })); f.position.set((r() - 0.5) * 0.5, 0.26, (r() - 0.5) * 1.2); g.add(f); } // kembang setaman
    g.position.set(x, 0, z); g.rotation.y = (r() - 0.5) * 0.3; mk.add(g); R.graves.push(g);
  }
  // kamboja (frangipani) trees
  for (let i = 0; i < 12; i++) {
    const x = -5 - r() * 15, z = -28 + r() * 44;
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 7), lam({ map: tex('bark', { c: '#5a5048' }) })); trunk.position.y = 1.1; trunk.rotation.z = (r() - 0.5) * 0.4; t.add(trunk);
    for (let k = 0; k < 3; k++) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('leaves', { seed: 700 + k, flowers: true }), alphaTest: 0.5, color: 0x8a9a8a })); l.scale.set(2, 1.6, 1); l.position.set((r() - 0.5) * 1.2, 2.2 + r() * 0.6, (r() - 0.5) * 1.2); t.add(l); }
    t.position.set(x, 0, z); mk.add(t);
  }
  // the old beringin (banyan) with hanging roots — the guardian lives here
  const ber = new THREE.Group();
  const bark = lam({ map: tex('bark', { c: '#2e2822', rep: [2, 3] }) });
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 6, 12), bark); tr.position.y = 3; ber.add(tr);
  for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 4, 6), bark); const a = k / 7 * Math.PI * 2; b.position.set(Math.cos(a) * 1.6, 5.5, Math.sin(a) * 1.6); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); ber.add(b); }
  for (let k = 0; k < 40; k++) { const rt = box(0.03, 2 + r() * 3, 0.03, lam({ color: 0x241e18 }), (r() - 0.5) * 7, 4.5 - r(), (r() - 0.5) * 7, ber); }
  for (let k = 0; k < 9; k++) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('leaves', { seed: 800 + k }), alphaTest: 0.5, color: 0x55604f })); l.scale.set(5, 3.5, 1); l.position.set((r() - 0.5) * 6, 6.5 + r() * 1.5, (r() - 0.5) * 6); ber.add(l); }
  ber.position.set(-11, 0, 6); mk.add(ber); col(-12.5, -9.5, 4.5, 7.5);
  R.beringin = ber;
  // offerings at its roots: sesajen tray, incense
  const tray = box(0.5, 0.05, 0.5, lam({ color: 0x6a8a3a }), -9.4, 0.03, 5.2);
  R.incense = new THREE.Vector3(-9.4, 0.3, 5.2);
  // kuntilanak on the branch (hidden until her moment)
  const kunti = makeHuman({ shirt: '#e0ddd2', pants: '#d8d5ca', skin: '#d9cfc4', hair: '#050404', long: true, veil: true, face: { eye: '#000', pale: true }, seed: 77 });
  dressGhost(kunti, 'kunti', { hair: true, cover: 0.3, hairLen: 1.1, hairN: 120, glow: 0x330000, robe: true, robeColor: 0xe8e4da });
  kunti.g.position.set(-10.2, 3.6, 5.2); kunti.g.rotation.y = 1.2; kunti.g.visible = false; mk.add(kunti.g); R.kunti = kunti;
  // the guardian (hidden)
  const gw = makeGenderuwo();
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), new THREE.MeshStandardMaterial({ map: horrorFace('gw', 0), transparent: true, alphaTest: 0.1, emissive: 0x220000, roughness: 0.8 })); f.position.set(0, 2.95, 0.31); gw.add(f); } gw.position.set(-12.3, 0, 7.6); gw.rotation.y = 0.9; gw.visible = false; mk.add(gw); R.genderuwo = gw;
  // bamboo grove on the right
  if (hasModel('bamboo_clump')) {
    for (let i = 0; i < 16; i++) {
      const bc = cloneModel('bamboo_clump', { height: 6.5 + r() * 3.5, env: 0.25 });
      bc.position.set(5 + r() * 5, 0, -38 + i * 4.4 + (r() - 0.5) * 1.5);
      bc.rotation.y = r() * Math.PI * 2;
      mk.add(bc);
    }
  } else {
    const bam = lam({ map: tex('bamboo') });
    for (let i = 0; i < 70; i++) {
      const x = 4 + r() * 7, z = -40 + r() * 70; const h = 6 + r() * 5;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 6), bam); b.position.set(x, h / 2, z); b.rotation.set((r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15); mk.add(b);
    }
    for (let i = 0; i < 18; i++) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('leaves', { seed: 900 + i }), alphaTest: 0.5, color: 0x4a5a3a })); l.scale.set(4, 3, 1); l.position.set(5 + r() * 6, 7 + r() * 3, -38 + r() * 66); mk.add(l); }
  }
  // banana plants, grass clumps & boulders along the cemetery road and beringin
  if (hasModel('banana_plant')) {
    for (let i = 0; i < 8; i++) {
      const bp = cloneModel('banana_plant', { height: 2.0 + r() * 0.9, env: 0.25 });
      bp.position.set(i < 4 ? (3.8 + r() * 1.5) : (-4.2 - r() * 2), 0, -28 + i * 5.5);
      bp.rotation.y = r() * Math.PI * 2; mk.add(bp);
    }
  }
  if (hasModel('grass_clump')) {
    for (let i = 0; i < 20; i++) {
      const gc = cloneModel('grass_clump', { height: 0.45 + r() * 0.35, env: 0.25 });
      gc.position.set(-3.2 + (r() < 0.5 ? -0.4 : 6.8) + (r() - 0.5) * 0.8, 0, -32 + r() * 44);
      gc.rotation.y = r() * Math.PI * 2; mk.add(gc);
    }
  }
  if (hasModel('boulders')) {
    const bd = cloneModel('boulders', { height: 1.1, env: 0.25 });
    bd.position.set(-9.2, 0, 7.2); bd.rotation.y = 0.7; mk.add(bd);
  }
  if (hasModel('rain_tree')) {
    for (const [tx, tz] of [[-15.5, -18], [-16.5, 14]]) {
      const rt = cloneModel('rain_tree', { height: 8.5, env: 0.2 });
      rt.position.set(tx, 0, tz); mk.add(rt);
    }
  }
  col(3.6, 12, -45, 35);
  // leaning street lamp
  box(0.1, 4.2, 0.1, lam({ map: tex('metal') }), 3.3, 2.1, -12).rotation.z = 0.06;
  box(0.25, 0.08, 0.18, basic({ color: 0xcfe8d8 }), 2.9, 4.05, -12);
  R.makamShaft = lightShaft(mk, 2.9, 4.0, -12, 4, 2.4, 0x9fd0b8, 0.05);
  // the end of the road: darkness, a barrier
  col(-4, 4, 12.5, 13.5); col(-4, 4, -45, -36);
  box(6, 0.8, 0.2, lam({ map: tex('wood', { c: '#6a5a40' }) }), 0, 0.6, 13);
  // drifting ground mist
  R.mist = mist(mk, 26, [-20, 4, -30, 14], 5);
  // petromaks lamp hanging in the tent
  const pet = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10), basic({ color: 0xfff8e8 })); pet.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 10), lam({ color: 0x9a9a9a })); cap.position.y = 0.11; pet.add(cap);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 10), lam({ color: 0xb0b0b0 })); base.position.y = -0.15; pet.add(base);
  pet.position.set(0.2, 2.15, 2.6); mk.add(pet); R.petromaks = pet; R.petGlass = glass;
  R.petHit = box(0.4, 0.5, 0.4, basic({ visible: false }), 0.2, 2.1, 2.6);
  // pocong stage positions on the road edge, getting closer
  R.pocongStages = [new THREE.Vector3(-2.7, 0, -18), new THREE.Vector3(-2.6, 0, -10), new THREE.Vector3(-2.2, 0, -4.5), new THREE.Vector3(-1.0, 0, -1.4)];
  W.setParent(scene, null);
}
