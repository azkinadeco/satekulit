// Low-poly humans, ghosts and floating skins.
import * as THREE from 'three';
import { tex } from './tex.js';
import { horrorFace } from './scare.js';
import { hasModel, makeGLBHuman } from './assets3d.js';

import { toPBR } from './pbr.js';
const lam = (o) => toPBR(new THREE.MeshLambertMaterial(o));

// box whose corners are pushed toward a sphere: keeps per-face UVs/material groups (face texture)
export function roundBox(w, h, d, k = 0.55, seg = 5) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) / (w / 2), p.getY(i) / (h / 2), p.getZ(i) / (d / 2));
    n.copy(v).normalize().multiplyScalar(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)));
    v.lerp(n, k);
    p.setXYZ(i, v.x * w / 2, v.y * h / 2, v.z * d / 2);
  }
  g.computeVertexNormals();
  return g;
}
const limbGeo = new Map();
function limb(w, h) {
  const key = w.toFixed(3) + h.toFixed(3);
  if (!limbGeo.has(key)) limbGeo.set(key, new THREE.CapsuleGeometry(w / 2, Math.max(0.01, h - w), 3, 8));
  return limbGeo.get(key);
}

// opts: shirt, pants, skin, hair, face{}, hat, long, faceless, flayed, scale, sarung
export function makeHuman(o = {}) {
  if (o.glb && !o.flayed && !o.faceless && hasModel(o.glb)) {
    const glbRig = makeGLBHuman(o.glb, o);
    if (glbRig) return glbRig;
  }
  const g = new THREE.Group();
  const s = o.scale || 1;
  const skinC = o.skin || '#c08a64';
  const flesh = o.flayed ? lam({ map: tex('flesh') }) : null;
  const skinM = flesh || lam({ color: skinC });
  const shirtM = flesh || lam({ map: tex('cloth', { c: o.shirt || '#556', stripe: o.stripe, text: o.shirtText, seed: o.seed }) });
  const pantsM = flesh || lam({ map: tex('cloth', { c: o.pants || '#2a2a33', check: o.sarung, seed: (o.seed || 1) + 3 }) });
  const part = (w, h, d, m, x, y, z, parent, round = 0.5) => {
    const geo = (h > w * 1.8 && Math.abs(w - d) < 0.05) ? limb((w + d) / 2, h) : roundBox(w, h, d, round, 3);
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  // hips pivot at y=0.9
  const hips = new THREE.Group(); hips.position.y = 0.9; g.add(hips);
  const legs = [];
  for (const sx of [-0.1, 0.1]) {
    const lp = new THREE.Group(); lp.position.set(sx, 0, 0); hips.add(lp);
    part(0.15, 0.48, 0.16, pantsM, 0, -0.24, 0, lp);
    const knee = new THREE.Group(); knee.position.y = -0.46; lp.add(knee);
    part(0.13, 0.44, 0.14, o.sarung ? pantsM : pantsM, 0, -0.22, 0, knee);
    part(0.13, 0.06, 0.24, lam({ color: o.flayed ? 0x5a1010 : 0x1a1a1a }), 0, -0.44, 0.05, knee);
    legs.push({ lp, knee });
  }
  const torso = new THREE.Group(); hips.add(torso);
  const chest = part(0.42, o.thin ? 0.6 : 0.56, o.thin ? 0.18 : 0.24, shirtM, 0, 0.3, 0, torso);
  if (o.belly) part(0.38, 0.22, 0.12, shirtM, 0, 0.18, 0.13, torso);
  const arms = [];
  for (const sx of [-0.27, 0.27]) {
    const ap = new THREE.Group(); ap.position.set(sx, 0.54, 0); torso.add(ap);
    part(0.12, 0.32, 0.12, o.sleeveless ? skinM : shirtM, 0, -0.16, 0, ap);
    const el = new THREE.Group(); el.position.y = -0.32; ap.add(el);
    const fore = part(0.11, 0.3, 0.11, skinM, 0, -0.15, 0, el);
    if (o.armMark && sx > 0) {
      const mk = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.12), lam({ map: tex('skin', { c: skinC, mark: o.armMark }), transparent: true }));
      mk.position.set(0.056, -0.12, 0); mk.rotation.y = Math.PI / 2; el.add(mk);
    }
    if (o.long_arms) { fore.scale.y = 1.6; fore.position.y = -0.24; }
    arms.push({ ap, el });
  }
  const neck = new THREE.Group(); neck.position.y = 0.6; torso.add(neck);
  const faceTex = tex('face', { ...(o.face || {}), skin: o.flayed ? '#6e1414' : skinC, faceless: o.faceless, hollow: o.hollow, seed: o.seed });
  const headMats = [skinM, skinM, skinM, skinM, lam({ map: faceTex }), skinM];
  const head = new THREE.Mesh(roundBox(0.24, 0.29, 0.26, 0.62, 6), headMats);
  // ears + hands
  for (const sx of [-0.125, 0.125]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), skinM); e.scale.set(0.5, 1, 0.8); e.position.set(sx, 0.17, 0); neck.add(e); }
  arms.forEach(a => { const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skinM); hnd.scale.set(0.8, 1.1, 0.6); hnd.position.y = -0.33; a.el.add(hnd); });
  head.position.y = 0.17; neck.add(head);
  if (!o.flayed && o.hair !== false) {
    const hm = lam({ color: o.hair || '#141010' });
    part(0.28, 0.08, 0.29, hm, 0, 0.33, -0.005, neck);
    part(0.28, 0.2, 0.05, hm, 0, 0.22, -0.14, neck);
    if (o.long) { part(0.3, 0.55, 0.06, hm, 0, 0.05, -0.15, neck); part(0.05, 0.5, 0.2, hm, -0.15, 0.08, -0.03, neck); part(0.05, 0.5, 0.2, hm, 0.15, 0.08, -0.03, neck); }
    if (o.veil) { const v = part(0.3, 0.6, 0.02, hm, 0, 0.07, 0.15, neck); v.material = lam({ color: o.hair || '#141010', transparent: true, opacity: 0.85 }); }
  }
  if (o.hat === 'peci') part(0.27, 0.1, 0.25, lam({ color: 0x111111 }), 0, 0.36, 0, neck);
  if (o.hat === 'helm') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6, 0, 7, 0, 1.7), lam({ color: 0x2f9a3f })); h.position.y = 0.25; neck.add(h); }
  if (o.hat === 'cap') { part(0.28, 0.08, 0.29, lam({ color: o.capC || 0x8a1d1d }), 0, 0.35, 0, neck); part(0.26, 0.02, 0.12, lam({ color: o.capC || 0x8a1d1d }), 0, 0.32, 0.18, neck); }
  if (o.flayed) {
    // glowing pin-prick eyes
    for (const sx of [-0.06, 0.06]) part(0.03, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0xffeedd }), sx, 0.2, 0.14, neck);
  }
  g.scale.setScalar(s);
  if (o.thin) g.scale.x *= 0.85;
  const rig = { g, hips, legs, arms, torso, neck, head, t: Math.random() * 10 };
  g.userData.rig = rig;
  return rig;
}

export function poseStand(rig, t, walk = 0) {
  if (rig.isGLB) {
    const dt = rig._lastT == null ? 0.016 : Math.max(0, Math.min(0.1, t - rig._lastT));
    rig._lastT = t;
    rig.model.position.y = 0;
    rig.play(walk > 0.5 ? 'walk' : (rig.talking ? 'talk' : 'idle'), walk > 0.5 ? 1.05 : 1);
    rig.mixer.update(dt);
    return;
  }
  const sw = Math.sin(t * 7) * 0.55 * walk;
  rig.hips.position.y = 0.9 + Math.abs(Math.sin(t * 7)) * 0.03 * walk;
  rig.legs[0].lp.rotation.x = sw; rig.legs[1].lp.rotation.x = -sw;
  rig.legs[0].knee.rotation.x = Math.max(0, -sw) * 0.8; rig.legs[1].knee.rotation.x = Math.max(0, sw) * 0.8;
  rig.arms[0].ap.rotation.x = -sw * 0.7; rig.arms[1].ap.rotation.x = sw * 0.7;
  rig.arms[0].el.rotation.x = 0; rig.arms[1].el.rotation.x = 0;
  rig.torso.rotation.x = 0;
  rig.neck.rotation.x = Math.sin(t * 0.8) * 0.03;
}

export function poseSit(rig, t, eating = false) {
  if (rig.isGLB) {
    const dt = rig._lastT == null ? 0.016 : Math.max(0, Math.min(0.1, t - rig._lastT));
    rig._lastT = t;
    if (rig.actions.sit) {
      rig.model.position.y = -0.02;
      rig.play('sit', 1);
      rig.mixer.update(dt);
    } else {
      rig.model.position.y = -0.44;
      rig.play(rig.talking ? 'talk' : 'idle', 1);
      rig.mixer.update(dt);
      // Bend hips and knees forward for seated bench pose
      for (const l of rig.legs) {
        if (l.lp) l.lp.rotation.x = -Math.PI * 0.48;
        if (l.knee) l.knee.rotation.x = Math.PI * 0.48;
      }
      if (eating && rig.arms[1]?.ap) {
        const e = Math.max(0, Math.sin(t * 3));
        rig.arms[1].ap.rotation.x -= 0.45 + e * 0.35;
        rig.arms[1].el.rotation.x -= 0.6 + e * 0.45;
      }
    }
    return;
  }
  rig.hips.position.y = 0.47;
  for (const l of rig.legs) { l.lp.rotation.x = -Math.PI / 2; l.knee.rotation.x = Math.PI / 2; }
  rig.torso.rotation.x = 0.08;
  const e = eating ? Math.max(0, Math.sin(t * 3)) : 0;
  rig.arms[0].ap.rotation.x = -0.6; rig.arms[0].el.rotation.x = -0.7;
  rig.arms[1].ap.rotation.x = -0.6 - e * 0.6; rig.arms[1].el.rotation.x = -0.9 - e * 0.9;
  rig.neck.rotation.x = eating ? 0.25 - e * 0.15 : Math.sin(t * 0.7) * 0.05;
}

// ---- ghostly peeled skin that floats and ripples ----
export function makeSkinSheet(mark, seed = 1, c) {
  const geo = new THREE.PlaneGeometry(0.75, 1.15, 6, 10);
  const mat = new THREE.MeshLambertMaterial({ map: tex('peelskin', { mark, seed, c }), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.userData.base = geo.attributes.position.array.slice();
  m.userData.t = Math.random() * 10;
  return m;
}

export function rippleSkin(m, dt, amt = 1) {
  m.userData.t += dt;
  const t = m.userData.t, a = m.geometry.attributes.position, b = m.userData.base;
  for (let i = 0; i < a.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1];
    a.array[i * 3 + 2] = (Math.sin(t * 2.2 + y * 4 + x * 3) * 0.05 + Math.sin(t * 3.7 + x * 6) * 0.025) * amt * (0.6 - y * 0.4);
  }
  a.needsUpdate = true;
}

// ---- pocong: a shrouded corpse that hops ----
export function makePocong() {
  const g = new THREE.Group();
  const cloth = lam({ map: tex('shroud') });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.2, 4, 10), cloth);
  body.position.y = 0.85; body.scale.z = 0.85; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), cloth); head.position.y = 1.72; g.add(head);
  // dark rotting face opening
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshStandardMaterial({ map: horrorFace('pocong', 0), transparent: true, alphaTest: 0.1, roughness: 0.6 }));
  face.position.set(0, 1.71, 0.168); g.add(face);
  // stains of grave dirt and old blood on the shroud
  const stain = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 1.2, 4, 10), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, transparent: true, opacity: 0.35, roughness: 1, depthWrite: false }));
  stain.position.y = 0.6; stain.scale.set(1.01, 0.6, 0.86); g.add(stain);
  // knots (top and bottom ties)
  for (const y of [1.93, 0.1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), cloth); k.position.y = y; k.scale.set(1, 1.5, 1); g.add(k); }
  const neckTie = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 12), cloth); neckTie.rotation.x = Math.PI / 2; neckTie.position.y = 1.55; g.add(neckTie);
  g.userData.t = Math.random() * 5;
  return g;
}
export function hopPocong(p, dt, speed = 0) {
  p.userData.t += dt;
  const ph = (p.userData.t * 1.6) % 1;
  p.position.y = Math.sin(ph * Math.PI) * (speed ? 0.35 : 0.04);
  p.rotation.z = Math.sin(p.userData.t * 0.9) * 0.04;
}

// ---- genderuwo: the hairy giant that "guards" the warung (sing mbaurekso) ----
export function makeGenderuwo() {
  const g = new THREE.Group();
  const fur = new THREE.MeshLambertMaterial({ color: 0x0b0806 });
  const body = new THREE.Mesh(roundBox(1.2, 1.8, 0.8, 0.7, 4), fur); body.position.y = 1.7; g.add(body);
  const head = new THREE.Mesh(roundBox(0.7, 0.7, 0.6, 0.7, 4), fur); head.position.y = 2.95; g.add(head);
  for (const sx of [-0.15, 0.15]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a10 })); e.position.set(sx, 3.0, 0.3); g.add(e);
  }
  for (const sx of [-0.75, 0.75]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.6, 3, 8), fur); a.position.set(sx, 1.4, 0); a.rotation.z = sx * 0.12; g.add(a); }
  for (const sx of [-0.3, 0.3]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 3, 8), fur); l.position.set(sx, 0.45, 0); g.add(l); }
  return g;
}
