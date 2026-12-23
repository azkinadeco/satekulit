// Particles: smoke, sparks, rain. Cheap pooled sprites.
import * as THREE from 'three';
import { tex } from './tex.js';

export class FX {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera;
    this.smokes = []; this.sparksArr = [];
    const smat = new THREE.SpriteMaterial({ map: tex('smoke'), depthWrite: false, transparent: true, opacity: 0.4 });
    for (let i = 0; i < 28; i++) { const s = new THREE.Sprite(smat.clone()); s.visible = false; scene.add(s); this.smokes.push({ s, life: 0 }); }
    const kmat = new THREE.SpriteMaterial({ color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(kmat); s.scale.setScalar(0.018); s.visible = false; scene.add(s); this.sparksArr.push({ s, v: new THREE.Vector3(), life: 0 }); }
    // rain: line segments following the player
    const N = 700, pos = new Float32Array(N * 6);
    this.rainGeo = new THREE.BufferGeometry(); this.rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(this.rainGeo, new THREE.LineBasicMaterial({ color: 0x8c9ab0, transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    this.rainN = N; this.rainSeed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.rainSeed[i * 3] = Math.random() * 14 - 7; this.rainSeed[i * 3 + 1] = Math.random() * 6; this.rainSeed[i * 3 + 2] = Math.random() * 14 - 7; }
  }
  smoke(p, dark) {
    const o = this.smokes.find(x => x.life <= 0); if (!o) return;
    o.life = 1.8; o.s.visible = true; o.s.position.set(p.x + (Math.random() - 0.5) * 0.15, p.y + 0.05, p.z + (Math.random() - 0.5) * 0.1);
    o.s.material.color.setScalar(dark ? 0.25 : 0.9); o.s.scale.setScalar(0.15);
  }
  sparks(p, n = 6) {
    for (let i = 0; i < n; i++) {
      const o = this.sparksArr.find(x => x.life <= 0); if (!o) return;
      o.life = 0.5 + Math.random() * 0.5; o.s.visible = true; o.s.position.copy(p);
      o.v.set((Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 1.2, (Math.random() - 0.5) * 0.6);
    }
  }
  setRain(on) { this.rain.visible = on; }
  update(dt, t, player) {
    for (const o of this.smokes) if (o.life > 0) {
      o.life -= dt; o.s.position.y += dt * 0.35; o.s.position.x += Math.sin(t + o.life * 3) * dt * 0.05;
      o.s.scale.setScalar(0.15 + (1.8 - o.life) * 0.35); o.s.material.opacity = Math.max(0, o.life / 1.8) * 0.35;
      if (o.life <= 0) o.s.visible = false;
    }
    for (const o of this.sparksArr) if (o.life > 0) {
      o.life -= dt; o.v.y -= dt * 2.5; o.s.position.addScaledVector(o.v, dt);
      if (o.life <= 0) o.s.visible = false;
    }
    if (this.rain.visible) {
      const a = this.rainGeo.attributes.position.array, sd = this.rainSeed;
      for (let i = 0; i < this.rainN; i++) {
        let y = (sd[i * 3 + 1] - t * 9) % 6; if (y < 0) y += 6;
        const x = player.x + sd[i * 3], z = player.z + sd[i * 3 + 2];
        // no rain under the tent roof / inside the gudang
        const covered = x > -3.2 && x < 3.2 && z > -0.2 && z < 13.2 && y > 0;
        const yy = covered ? -10 : y;
        a[i * 6] = x; a[i * 6 + 1] = yy + 0.25; a[i * 6 + 2] = z;
        a[i * 6 + 3] = x - 0.02; a[i * 6 + 4] = yy; a[i * 6 + 5] = z;
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    }
  }
}
