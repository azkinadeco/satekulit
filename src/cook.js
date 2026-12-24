// Grill, hand item and plating.
import * as THREE from 'three';
import { tex } from './tex.js';

const RAW = new THREE.Color('#d9a49a'), GOLD = new THREE.Color('#c27a30'), BURNT = new THREE.Color('#2a1a10');
import { toPBR } from './pbr.js';
const lam = (o) => toPBR(new THREE.MeshLambertMaterial(o));
const stickMat = lam({ color: 0xcaa978 });

export function makeBundle(mark) {
  const g = new THREE.Group();
  const mat = lam({ map: tex('satekulit', { c: '#ffffff' }), color: RAW.clone() });
  const markMat = mark ? lam({ map: tex('satekulit', { c: '#ffffff', mark }), color: RAW.clone() }) : null;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.05;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.36), stickMat); st.position.set(x, 0, 0.03); g.add(st);
    for (let k = 0; k < 4; k++) {
      const m = (markMat && i === 2 && k === 1) ? markMat : mat;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.022, 0.045), m);
      c.position.set(x, 0.005, -0.1 + k * 0.05); c.rotation.y = (k % 2 ? 0.2 : -0.15); g.add(c);
    }
  }
  g.userData.mats = markMat ? [mat, markMat] : [mat];
  return g;
}
export function colorBundle(b, d) {
  const c = d < 1 ? RAW.clone().lerp(GOLD, Math.min(1, d / 0.95)) : GOLD.clone().lerp(BURNT, Math.min(1, (d - 1.05) / 0.4));
  for (const m of b.userData.mats) m.color.copy(c);
}

export class Cook {
  constructor(G) {
    this.G = G; this.heat = 0.8; this.decay = 0.025;
    this.slots = [null, null, null];
    this.hand = null; this.handMesh = null;
    this.forceMark = null; this.markChance = 0;
    this.served = 0;
  }
  reset() {
    for (const s of this.slots) if (s) this.G.scene.remove(s.mesh);
    this.slots = [null, null, null]; this.setHand(null); this.heat = 0.8;
  }
  // ---------- hand ----------
  setHand(item) {
    const G = this.G;
    if (this.handMesh) { G.handRoot.remove(this.handMesh); this.handMesh = null; }
    this.hand = item;
    if (item) { this.handMesh = this.buildHandMesh(item); G.handRoot.add(this.handMesh); }
    G.ui.hand(item ? this.describe(item) : '');
  }
  describe(it) {
    if (it.type === 'raw') return 'Tusukan kulit mentah';
    if (it.type === 'sate') return 'Sate kulit ' + ({ ok: 'matang', under: 'kurang matang', burnt: 'gosong' })[it.q];
    if (it.type === 'plate') {
      const p = ['Piring: sate'];
      p.push(it.sauce ? (it.sauce === 'kacang' ? 'bumbu kacang' : 'kecap') : 'tanpa bumbu');
      p.push(it.side || 'tanpa lontong/nasi');
      return p.join(' • ');
    }
    if (it.type === 'skin') return 'Kulit terlipat (' + ({ kupu: 'tato kupu-kupu', singa: 'tato singa', tahilalat: 'tahi lalat', jahitan: 'bekas jahitan', hati: 'tato hati', parut: 'bekas luka bakar' })[it.mark] + ')';
    if (it.type === 'jatah') return 'Jatah sate';
    return '';
  }
  buildHandMesh(it) {
    const g = new THREE.Group();
    if (it.type === 'raw' || it.type === 'sate') {
      const b = makeBundle(it.mark); colorBundle(b, it.type === 'raw' ? 0 : it.q === 'burnt' ? 1.5 : it.q === 'under' ? 0.5 : 0.95);
      b.rotation.set(0.5, 0.3, 0); g.add(b);
    } else if (it.type === 'plate') {
      g.add(plateMesh(it));
      g.rotation.x = 0.35;
    } else if (it.type === 'skin') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), lam({ map: tex('skin', { mark: it.mark, c: '#c99b7c' }) }));
      m.rotation.set(0.4, 0.2, 0); g.add(m);
    }
    g.position.set(0.22, -0.24, -0.5);
    return g;
  }
  // ---------- actions ----------
  takeRaw() {
    if (this.hand) { this.G.ui.toast('Tanganmu penuh.'); return; }
    let mark = null;
    if (this.forceMark) { mark = this.forceMark; this.forceMark = null; }
    else if (this.markChance && Math.random() < this.markChance) mark = this.markPool[(Math.random() * this.markPool.length) | 0];
    this.setHand({ type: 'raw', mark }); this.G.audio.pick();
    this.G.emit('takeRaw');
  }
  slotAct(i) {
    const s = this.slots[i];
    if (!s) {
      if (this.hand?.type !== 'raw') { this.G.ui.toast(this.hand ? 'Itu tidak bisa dibakar.' : 'Panggangan kosong. Ambil tusukan di kotak es.'); return; }
      const mesh = makeBundle(this.hand.mark);
      const p = this.G.W.refs.grillSlots[i]; mesh.position.copy(p); this.G.scene.add(mesh);
      this.slots[i] = { mark: this.hand.mark, a: 0, b: 0, down: 'a', mesh, seen: false };
      this.setHand(null); this.G.audio.place();
      this.G.emit('placed', i);
      return;
    }
    if (this.hand) { this.G.ui.toast('Tanganmu penuh.'); return; }
    const other = s.down === 'a' ? s.b : s.a;
    if (other < 0.55) this.flip(i); else this.take(i);
  }
  slotLabel(i) {
    const s = this.slots[i];
    if (!s) return this.hand?.type === 'raw' ? 'Taruh di panggangan' : 'Panggangan';
    if (this.hand) return 'Tanganmu penuh';
    const other = s.down === 'a' ? s.b : s.a;
    if (other < 0.55) return 'Balik sate';
    return 'Angkat sate';
  }
  flip(i) {
    const s = this.slots[i]; s.down = s.down === 'a' ? 'b' : 'a';
    s.mesh.rotation.z += Math.PI; s.mesh.position.y = this.G.W.refs.grillSlots[i].y;
    this.G.audio.burst({ freq: 3000, q: 1, dur: 0.4, vol: 0.2 });
    this.G.fx.sparks(s.mesh.position);
    this.G.emit('flip', i);
  }
  take(i) {
    const s = this.slots[i];
    const lo = Math.min(s.a, s.b), hi = Math.max(s.a, s.b);
    const q = hi > 1.3 ? 'burnt' : lo < 0.7 ? 'under' : 'ok';
    this.G.scene.remove(s.mesh); this.slots[i] = null;
    this.setHand({ type: 'sate', q, mark: s.mark }); this.G.audio.pick();
    this.G.emit('takeSate', q);
  }
  fan() {
    this.heat = Math.min(1, this.heat + 0.34); this.G.audio.fan();
    this.G.fx.sparks(new THREE.Vector3(-1.65, 1.05, 0.5), 10);
    this.G.W.refs.fan.rotation.z = 0.6; setTimeout(() => (this.G.W.refs.fan.rotation.z = 0), 160);
    this.G.emit('fan');
  }
  plate() {
    if (this.hand?.type !== 'sate') { this.G.ui.toast(this.hand ? 'Taruh dulu yang kamu pegang.' : 'Bawa sate matang ke sini.'); return; }
    const s = this.hand; this.setHand({ type: 'plate', sate: { q: s.q, mark: s.mark }, sauce: null, side: null }); this.G.audio.plate();
    this.G.emit('plated');
  }
  addSauce(kind) {
    if (this.hand?.type !== 'plate') { this.G.ui.toast('Siapkan piring sate dulu.'); return; }
    this.hand.sauce = kind; this.setHand(this.hand); this.G.audio.place();
    this.G.emit('sauce', kind);
  }
  addSide(kind) {
    if (this.hand?.type !== 'plate') { this.G.ui.toast('Siapkan piring sate dulu.'); return; }
    this.hand.side = kind; this.setHand(this.hand); this.G.audio.place();
    this.G.emit('side', kind);
  }
  trash() {
    if (!this.hand) { this.G.ui.toast('Tempat sampah. Baunya busuk.'); return; }
    const it = this.hand;
    this.setHand(null); this.G.audio.burst({ freq: 400, dur: 0.3, vol: 0.2 });
    this.G.emit('trash', it);
  }
  // ---------- per frame ----------
  update(dt) {
    const G = this.G, R = G.W.refs;
    this.heat = Math.max(0.05, this.heat - this.decay * dt);
    const flick = 0.85 + Math.sin(G.time * 13) * 0.08 + Math.random() * 0.07;
    R.ember.material.color.setScalar(0.25 + this.heat * 0.75 * flick);
    R.grillLight.intensity = (0.4 + this.heat * 2.2) * flick;
    let cooking = 0;
    this.slots.forEach((s, i) => {
      if (!s) return;
      cooking++;
      s[s.down] += dt * 0.12 * (0.2 + this.heat);
      const top = s.down === 'a' ? s.b : s.a;
      colorBundle(s.mesh, Math.max(s[s.down] * 0.7 + top * 0.3, top));
      // show the down side colour a bit when flipping: approximate with max
      if (Math.random() < dt * 3) G.fx.smoke(s.mesh.position, s[s.down] > 1.2);
      if (s.mark && !s.seen && G.lookingAt(s.mesh.position, 1.5, 0.95)) { s.seen = true; G.emit('seeMark', s.mark); }
      if (s[s.down] > 1.3 && !s.warned) { s.warned = true; G.ui.toast('Ada sate yang gosong!'); }
    });
    G.audio.set(G.audio.sizzle, cooking ? 0.05 + 0.04 * cooking * this.heat : 0, 0.2);
    G.ui.heat(this.heat, this.slots);
  }
}

export function plateMesh(it) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.014, 14), lam({ color: 0xeeeee6 }));
  g.add(plate);
  if (it.sate) {
    const b = makeBundle(it.sate.mark);
    colorBundle(b, it.sate.q === 'burnt' ? 1.5 : it.sate.q === 'under' ? 0.5 : 0.95);
    b.scale.setScalar(0.7); b.position.y = 0.015; g.add(b);
  }
  if (it.sauce) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 10), lam({ color: it.sauce === 'kacang' ? 0x8a5424 : 0x1a0c06 }));
    s.position.set(-0.03, 0.03, 0); g.add(s);
  }
  if (it.side === 'lontong') { for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), lam({ color: 0xd9e0c0 })); l.position.set(0.07, 0.025, -0.04 + i * 0.04); g.add(l); } }
  if (it.side === 'nasi') { const n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 5, 0, 7, 0, 1.4), lam({ color: 0xf4f2ea })); n.position.set(0.07, 0.008, 0); g.add(n); }
  return g;
}
