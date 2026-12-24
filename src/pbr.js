// Upgrades the whole scene to physically based shading: every Lambert material becomes a
// MeshStandardMaterial with a normal map and roughness map derived from its canvas texture
// (Sobel on luminance), plus a dim blue environment map for night reflections.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SURF = {
  // kind: [roughness, metalness, normal strength]
  asphalt: [0.78, 0, 2.2], metal: [0.45, 0.75, 1.2], wood: [0.72, 0, 2.0], wall: [0.9, 0, 2.4], tile: [0.35, 0, 1.0],
  brick: [0.85, 0, 2.8], dirt: [0.95, 0, 2.6], stone: [0.8, 0, 2.6], bark: [0.9, 0, 3.0], bamboo: [0.55, 0, 1.4],
  tarp: [0.65, 0, 1.2], skin: [0.42, 0, 1.6], flesh: [0.3, 0, 2.0], cloth: [0.95, 0, 1.4], facade: [0.85, 0, 2.0],
  angkot: [0.4, 0.3, 0.8], sign: [0.55, 0, 0.6], poster: [0.7, 0, 0.6], shroud: [0.95, 0, 1.2],
};
const nmCache = new Map();

function maps(tex, strength) {
  const key = tex.uuid + strength;
  if (nmCache.has(key)) return nmCache.get(key);
  const img = tex.image;
  if (!img || !img.getContext && !(img instanceof HTMLCanvasElement)) { nmCache.set(key, null); return null; }
  const w = Math.min(img.width, 512), h = Math.min(img.height, 512);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const src = g.getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  const at = (x, y) => L[((y + h) % h) * w + ((x + w) % w)];
  const nm = g.createImageData(w, h), rm = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * strength, ny = dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4;
    nm.data[i] = (nx * 0.5 + 0.5) * 255; nm.data[i + 1] = (ny * 0.5 + 0.5) * 255; nm.data[i + 2] = (nz * 0.5 + 0.5) * 255; nm.data[i + 3] = 255;
    // darker crevices = rougher, bright smooth bits = slightly glossier; edges rough
    const v = 0.55 + (0.5 - L[y * w + x]) * 0.5 + Math.min(0.3, Math.abs(dx) + Math.abs(dy));
    const rv = Math.max(0, Math.min(1, v)) * 255;
    rm.data[i] = rv; rm.data[i + 1] = rv; rm.data[i + 2] = rv; rm.data[i + 3] = 255;
  }
  const mkT = (data, srgb) => {
    const cc = document.createElement('canvas'); cc.width = w; cc.height = h; cc.getContext('2d').putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(cc);
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.anisotropy = 4;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = tex.flipY;
    return t;
  };
  const out = { normal: mkT(nm), rough: mkT(rm) };
  nmCache.set(key, out);
  return out;
}

const matCache = new Map();
export function toPBR(m) {
  if (!m || !m.isMeshLambertMaterial) return m;
  if (matCache.has(m)) return matCache.get(m);
  const kind = m.map?.userData?.kind || '';
  const [rough, metal, ns] = SURF[kind] || [0.8, 0, 1.4];
  const s = new THREE.MeshStandardMaterial({
    color: m.color, map: m.map, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side,
    emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, depthWrite: m.depthWrite, fog: m.fog,
    roughness: rough, metalness: metal, envMapIntensity: 0.6,
  });
  if (m.map && m.map.image && !m.transparent) {
    const mp = maps(m.map, ns);
    if (mp) { s.normalMap = mp.normal; s.roughnessMap = mp.rough; s.normalScale.set(0.9, 0.9); }
  }
  s.name = kind; s.userData = { ...m.userData, baseRough: rough };
  matCache.set(m, s);
  return s;
}

export function upgradeScene(root) {
  root.traverse(o => {
    if (!o.isMesh || o.userData.noPBR) return;
    if (Array.isArray(o.material)) o.material = o.material.map(toPBR); else o.material = toPBR(o.material);
  });
}

export function nightEnv(renderer, scene) {
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.12;
  scene.environmentRotation = new THREE.Euler(0, 0.6, 0);
  pm.dispose();
  return env;
}

// rain makes ground and metal wet: lower roughness so lamps streak across the asphalt
export function setWet(root, wet) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material; if (!m || !m.isMeshStandardMaterial || m.userData.baseRough == null) return;
    if (['asphalt', 'tile', 'metal', 'dirt', 'stone', 'tarp', 'wood'].includes(m.name)) {
      m.roughness = wet ? m.userData.baseRough * 0.35 : m.userData.baseRough;
      m.envMapIntensity = wet ? 1.6 : 0.6;
    }
  });
}
