// Scares: hi-res procedural horror faces, lunge jumpscares, subliminal frames,
// "behind you" ghosts, peripheral apparitions, ghost photo on the phone, hair & face for ghost rigs.
import * as THREE from 'three';
import { rng } from './tex.js';

// ---------------------------------------------------------------- faces
const faceCache = new Map();
function lerp(a, b, t) { return a + (b - a) * t; }

function veins(g, r, n, x, y, w, h, col) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let px = x + r() * w, py = y + r() * h, a = r() * 6.28;
    g.lineWidth = 0.6 + r() * 2.2; g.globalAlpha = 0.25 + r() * 0.4; g.beginPath(); g.moveTo(px, py);
    for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.1; px += Math.cos(a) * 9; py += Math.sin(a) * 9; g.lineTo(px, py); }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function speckle(g, r, W, H, n, cols, s = 3) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = r() * 0.25; g.fillRect(r() * W, r() * H, 1 + r() * s, 1 + r() * s); }
  g.globalAlpha = 1;
}
function eyeSocket(g, x, y, rx, ry, depth) {
  const gr = g.createRadialGradient(x, y, 2, x, y, rx * 1.6);
  gr.addColorStop(0, `rgba(0,0,0,${depth})`); gr.addColorStop(0.55, `rgba(20,5,8,${depth * 0.7})`); gr.addColorStop(1, 'rgba(30,10,10,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx * 1.6, ry * 1.7, 0, 0, 7); g.fill();
}
function eyeball(g, x, y, rx, ry, o) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
  const wg = g.createRadialGradient(x - rx * 0.2, y - ry * 0.3, 1, x, y, rx * 1.2);
  if (o.black) { wg.addColorStop(0, '#1a0c0c'); wg.addColorStop(1, '#000'); }
  else { wg.addColorStop(0, o.white || '#f2ead8'); wg.addColorStop(0.8, '#c9b9a0'); wg.addColorStop(1, '#6a4a40'); }
  g.fillStyle = wg; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  if (!o.black) {
    const r = rng(x | 0); veins(g, r, 10, x - rx, y - ry, rx * 2, ry * 2, '#b0201a');
    if (o.pupil !== false) {
      const pr = rx * (o.pupilR || 0.16);
      g.fillStyle = o.iris || '#2a1a12'; g.beginPath(); g.arc(x + (o.look || 0) * rx * 0.3, y, pr * 1.8, 0, 7); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.arc(x + (o.look || 0) * rx * 0.3, y, pr, 0, 7); g.fill();
    }
    if (o.glow) { g.fillStyle = o.glow; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, rx * 0.45, 0, 7); g.fill(); g.globalAlpha = 1; }
  }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - rx * 0.3, y - ry * 0.35, Math.max(1.5, rx * 0.08), 0, 7); g.fill();
  if (o.tears) { g.strokeStyle = o.tears; g.lineWidth = rx * 0.18; g.globalAlpha = 0.85; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(x + (k - 0.5) * rx * 0.5, y + ry); g.bezierCurveTo(x + (k - 0.5) * rx * 0.7, y + ry * 4, x + (k - 0.5) * rx * 0.3, y + ry * 6, x + (k - 0.5) * rx * 0.6, y + ry * 9); g.stroke(); } g.globalAlpha = 1; }
}
function mouth(g, x, y, w, h, o) {
  // dark cavity, stretched too far
  g.save();
  const gr = g.createRadialGradient(x, y, 2, x, y, w);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#120203'); gr.addColorStop(1, '#3a0a0a');
  g.fillStyle = gr; g.beginPath();
  g.moveTo(x - w, y); g.bezierCurveTo(x - w * 0.6, y - h * 0.55, x + w * 0.6, y - h * 0.55, x + w, y);
  g.bezierCurveTo(x + w * 0.5, y + h * 1.0, x - w * 0.5, y + h * 1.0, x - w, y); g.fill();
  g.clip();
  // teeth
  const r = rng((x + y) | 0);
  const n = o.teeth || 14;
  for (let i = 0; i < n; i++) {
    const tx = x - w * 0.85 + (i / (n - 1)) * w * 1.7, tw = w * 1.7 / n * 0.9;
    const th = h * (0.25 + r() * 0.2) * (o.fangs && (i === 3 || i === n - 4) ? 2.2 : 1);
    const ty = y - h * 0.42 + Math.abs(i - n / 2) * h * 0.02;
    const tg = g.createLinearGradient(0, ty, 0, ty + th); tg.addColorStop(0, '#d8ccb0'); tg.addColorStop(1, o.rot ? '#6a5a30' : '#b8a888');
    g.fillStyle = tg; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + tw, ty); g.lineTo(tx + tw * 0.75, ty + th); g.lineTo(tx + tw * 0.25, ty + th); g.fill();
    const by = y + h * 0.62 - Math.abs(i - n / 2) * h * 0.02;
    g.fillStyle = o.rot ? '#7a6a40' : '#c0b090'; g.beginPath(); g.moveTo(tx, by); g.lineTo(tx + tw, by); g.lineTo(tx + tw * 0.7, by - th * 0.8); g.lineTo(tx + tw * 0.3, by - th * 0.8); g.fill();
  }
  g.restore();
  // lips torn at the corners
  g.strokeStyle = o.lip || '#5a1414'; g.lineWidth = 3; g.globalAlpha = 0.8;
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * w, y); g.quadraticCurveTo(x + sx * w * 1.25, y - h * 0.1, x + sx * w * (1.35 + o.tear), y - h * 0.25); g.stroke(); }
  g.globalAlpha = 1;
}
function hair(g, r, W, H, n, over, col = '#050303') {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x0 = W * (0.15 + r() * 0.7), y0 = H * 0.02;
    const side = x0 < W / 2 ? -1 : 1;
    const covers = r() < over;
    const x1 = covers ? x0 + (r() - 0.5) * W * 0.25 : x0 + side * W * (0.25 + r() * 0.2);
    g.lineWidth = 0.8 + r() * 3; g.globalAlpha = 0.5 + r() * 0.5;
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + side * W * 0.1, H * 0.3, x1 + (r() - 0.5) * 40, H * 0.6, x1 + (r() - 0.5) * 60, H * (0.9 + r() * 0.2)); g.stroke();
  }
  g.globalAlpha = 1;
}
function blood(g, r, W, H, n) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = H * (0.2 + r() * 0.6), len = 30 + r() * 220, w = 2 + r() * 7;
    const bg = g.createLinearGradient(0, y, 0, y + len); bg.addColorStop(0, '#5a0606'); bg.addColorStop(1, 'rgba(60,0,0,0)');
    g.fillStyle = bg; g.fillRect(x, y, w, len); g.beginPath(); g.arc(x + w / 2, y + len * 0.95, w * 0.7, 0, 7); g.fill();
  }
}

// kinds: mita, flayed, pocong, kunti, gw, darmo, prabo   variant 1 = the "stutter" frame (wider jaw, eyes rolled)
function soft(g, x, y, rx, ry, col, a0, a1 = 0) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, col.replace('A', a0)); gr.addColorStop(1, col.replace('A', a1));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
}
export function horrorFace(kind = 'mita', variant = 0) {
  const key = kind + variant;
  if (faceCache.has(key)) return faceCache.get(key);
  const W = 768, H = 1024, cx = W / 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const r = rng(kind.length * 97 + 7);
  const P = {
    mita: { skin: [218, 212, 204], dark: [70, 72, 80], eye: 'black', jaw: 0.2, hair: 0.1, blood: 3 },
    kunti: { skin: [232, 226, 218], dark: [90, 88, 92], eye: 'red', jaw: 0.14, hair: 0.18, blood: 2, grin: true },
    flayed: { skin: [150, 40, 34], dark: [40, 6, 6], eye: 'lidless', jaw: 0.22, hair: 0, blood: 10, muscle: true },
    pocong: { skin: [120, 118, 100], dark: [30, 30, 22], eye: 'lidless', jaw: 0.16, hair: 0, blood: 2, shroud: true, rot: true },
    gw: { skin: [44, 30, 24], dark: [6, 3, 2], eye: 'glow', jaw: 0.18, hair: 0, blood: 0, fur: true, fangs: true },
    darmo: { skin: [168, 113, 76], dark: [40, 20, 12], eye: 'black', jaw: 0.24, hair: 0, blood: 4, grin: true },
    prabo: { skin: [192, 138, 100], dark: [60, 34, 22], eye: 'lidless', jaw: 0.1, hair: 0, blood: 1 },
  }[kind];
  const rgb = (a, k = 1) => `rgb(${a.map(v => Math.round(v * k)).join(',')})`;
  const jaw = P.jaw * (variant ? 1.6 : 1);
  // skull silhouette: narrow chin, jaw dropped
  g.save();
  g.beginPath();
  g.moveTo(cx, H * 0.06);
  g.bezierCurveTo(cx + W * 0.4, H * 0.06, cx + W * 0.42, H * 0.45, cx + W * 0.33, H * (0.62 + jaw * 0.3));
  g.bezierCurveTo(cx + W * 0.22, H * (0.86 + jaw * 0.5), cx - W * 0.22, H * (0.86 + jaw * 0.5), cx - W * 0.33, H * (0.62 + jaw * 0.3));
  g.bezierCurveTo(cx - W * 0.42, H * 0.45, cx - W * 0.4, H * 0.06, cx, H * 0.06);
  g.clip();
  const sg = g.createRadialGradient(cx, H * 0.38, 30, cx, H * 0.5, W * 0.62);
  sg.addColorStop(0, rgb(P.skin, 1.05)); sg.addColorStop(0.6, rgb(P.skin, 0.78)); sg.addColorStop(1, rgb(P.dark));
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  // mottling
  for (let i = 0; i < 260; i++) soft(g, r() * W, r() * H, 10 + r() * 60, 8 + r() * 50, P.rot ? 'rgba(50,60,25,A)' : 'rgba(80,40,60,A)', 0.06 + r() * 0.1);
  speckle(g, r, W, H, 9000, ['#000', '#2a1010', '#fff'], 3);
  if (P.muscle) for (let i = 0; i < 420; i++) { g.strokeStyle = r() < 0.5 ? '#d8604a' : '#4a0806'; g.globalAlpha = 0.3; g.lineWidth = 2 + r() * 5; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (x < cx ? 30 : -30), y + 50, x + (r() - 0.5) * 30, y + 110); g.stroke(); g.globalAlpha = 1; }
  if (P.fur) for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.6 ? '#000' : '#3a281c'; g.globalAlpha = 0.55; g.lineWidth = 1 + r() * 2.5; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y + 18 + r() * 26); g.stroke(); g.globalAlpha = 1; }
  if (!P.fur) veins(g, r, 40, 0, H * 0.05, W, H * 0.8, P.rot ? '#1e2a12' : '#3a3a6a');
  // cheekbones hollow, temples sunken
  for (const sx of [-1, 1]) { soft(g, cx + sx * W * 0.26, H * 0.6, W * 0.12, H * 0.12, 'rgba(0,0,0,A)', 0.5); soft(g, cx + sx * W * 0.34, H * 0.3, W * 0.1, H * 0.14, 'rgba(0,0,0,A)', 0.35); }
  // brow ridge highlight
  soft(g, cx, H * 0.27, W * 0.3, H * 0.05, 'rgba(255,255,255,A)', P.fur ? 0 : 0.12);
  // eye sockets: very deep
  const ey = H * 0.4, ex = W * 0.165;
  for (const sx of [-1, 1]) {
    const x = cx + sx * ex;
    soft(g, x, ey, W * 0.12, H * 0.085, 'rgba(0,0,0,A)', 0.97, 0);
    soft(g, x, ey, W * 0.08, H * 0.055, 'rgba(0,0,0,A)', 1, 0.8);
    if (P.eye === 'black') {
      soft(g, x, ey + (variant ? H * 0.01 : 0), W * 0.055, H * 0.04, 'rgba(8,2,2,A)', 1, 0.9);
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - W * 0.018, ey - H * 0.012, 4, 0, 7); g.fill();
      // black tears
      g.strokeStyle = 'rgba(5,0,0,0.85)'; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) { g.lineWidth = 3 + r() * 6; g.beginPath(); const tx = x + (r() - 0.5) * W * 0.06; g.moveTo(tx, ey + H * 0.03); g.bezierCurveTo(tx + (r() - 0.5) * 20, ey + H * 0.12, tx + (r() - 0.5) * 30, ey + H * 0.2, tx + (r() - 0.5) * 20, ey + H * (0.26 + r() * 0.14)); g.stroke(); }
    } else {
      // small bulging eyeball, tiny pupil, bloodshot; variant 1: rolled up (white only)
      const er = W * (P.eye === 'glow' ? 0.035 : 0.045);
      const wg = g.createRadialGradient(x - er * 0.3, ey - er * 0.3, 1, x, ey, er);
      if (P.eye === 'glow') { wg.addColorStop(0, '#fff0c0'); wg.addColorStop(0.4, '#ff3010'); wg.addColorStop(1, 'rgba(120,0,0,0)'); }
      else { wg.addColorStop(0, '#f4ecdc'); wg.addColorStop(0.75, '#cbb89a'); wg.addColorStop(1, '#5a3a30'); }
      g.fillStyle = wg; g.beginPath(); g.arc(x, ey, er, 0, 7); g.fill();
      if (P.eye !== 'glow') {
        veins(g, rng(x | 0), 8, x - er, ey - er, er * 2, er * 2, '#a0140e');
        if (!variant) { g.fillStyle = P.eye === 'red' ? '#7a0000' : '#1a100a'; g.beginPath(); g.arc(x + sx * er * 0.15, ey + er * 0.1, er * 0.32, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x + sx * er * 0.15, ey + er * 0.1, er * 0.14, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x - er * 0.35, ey - er * 0.35, 3, 0, 7); g.fill();
      } else soft(g, x, ey, er * 3, er * 3, 'rgba(255,40,10,A)', 0.35);
    }
  }
  // nose: collapsed, dark nostrils
  soft(g, cx, H * 0.55, W * 0.05, H * 0.06, 'rgba(0,0,0,A)', 0.25);
  for (const sx of [-1, 1]) soft(g, cx + sx * W * 0.025, H * 0.585, W * 0.018, H * 0.014, 'rgba(0,0,0,A)', 0.95, 0.3);
  // mouth: gaping, jaw dropped far too low
  const my = H * 0.7, mw = W * (P.grin ? 0.2 : 0.1) * (variant ? 1.15 : 1), mh = H * jaw;
  g.save();
  g.beginPath(); g.moveTo(cx - mw, my);
  g.bezierCurveTo(cx - mw * 0.9, my - mh * 0.18, cx + mw * 0.9, my - mh * 0.18, cx + mw, my);
  g.bezierCurveTo(cx + mw * 0.85, my + mh, cx - mw * 0.85, my + mh, cx - mw, my); g.closePath();
  const mg = g.createRadialGradient(cx, my + mh * 0.4, 2, cx, my + mh * 0.4, mw * 1.4);
  mg.addColorStop(0, '#000'); mg.addColorStop(0.75, '#0c0102'); mg.addColorStop(1, '#3a0808');
  g.fillStyle = mg; g.fill(); g.clip();
  const n = P.fangs ? 8 : 12;
  for (let i = 0; i < n; i++) {
    const tx = cx - mw * 0.9 + (i / (n - 1)) * mw * 1.8, tw = mw * 1.8 / n * 0.85;
    const fang = P.fangs && (i === 1 || i === n - 2);
    const th = mh * (fang ? 0.45 : 0.12 + r() * 0.08);
    g.fillStyle = P.rot ? '#7a6a3a' : '#cfc2a2';
    g.beginPath(); g.moveTo(tx, my - mh * 0.12); g.lineTo(tx + tw, my - mh * 0.12); g.lineTo(tx + tw * 0.6, my - mh * 0.12 + th); g.lineTo(tx + tw * 0.4, my - mh * 0.12 + th); g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(40,5,5,0.9)'; g.lineWidth = 4;
  if (P.grin) for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * mw, my); g.quadraticCurveTo(cx + sx * mw * 1.3, my - H * 0.04, cx + sx * mw * 1.55, my - H * 0.1); g.stroke(); }
  // blood running from eyes / mouth
  for (let i = 0; i < P.blood; i++) {
    const x = cx + (r() - 0.5) * W * 0.5, y = H * (0.4 + r() * 0.35), len = 60 + r() * 260, w = 3 + r() * 8;
    const bg = g.createLinearGradient(0, y, 0, y + len); bg.addColorStop(0, 'rgba(70,4,4,0.95)'); bg.addColorStop(1, 'rgba(60,0,0,0)');
    g.fillStyle = bg; g.fillRect(x, y, w, len);
  }
  g.restore();
  if (P.shroud) {
    // shroud wraps everything but an oval opening
    const sc = document.createElement('canvas'); sc.width = W; sc.height = H; const s2 = sc.getContext('2d');
    s2.fillStyle = '#cfc8b4'; s2.fillRect(0, 0, W, H);
    speckle(s2, r, W, H, 5000, ['#6a5a3a', '#3a2a1a', '#fff'], 6);
    for (let i = 0; i < 60; i++) { s2.strokeStyle = `rgba(80,60,30,${0.1 + r() * 0.3})`; s2.lineWidth = 1 + r() * 4; s2.beginPath(); const x = r() * W; s2.moveTo(x, 0); s2.bezierCurveTo(x + 30, H * 0.3, x - 30, H * 0.6, x + (r() - 0.5) * 80, H); s2.stroke(); }
    for (let i = 0; i < 12; i++) soft(s2, r() * W, r() * H, 30 + r() * 90, 30 + r() * 90, 'rgba(70,40,20,A)', 0.35);
    s2.globalCompositeOperation = 'destination-out';
    soft(s2, cx, H * 0.52, W * 0.34, H * 0.36, 'rgba(0,0,0,A)', 1, 1);
    g.drawImage(sc, 0, 0);
  }
  if (P.hair) {
    // clumped wet strands: frame the face, a few fall across it
    g.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const left = r() < 0.5, x0 = cx + (left ? -1 : 1) * W * (0.05 + r() * 0.35), over = r() < P.hair;
      const x1 = over ? cx + (r() - 0.5) * W * 0.5 : x0 + (left ? -1 : 1) * W * (0.05 + r() * 0.15);
      g.strokeStyle = r() < 0.15 ? '#1a1414' : '#030202'; g.globalAlpha = 0.55 + r() * 0.45; g.lineWidth = 2 + r() * (over ? 4 : 9);
      g.beginPath(); g.moveTo(x0, H * 0.02); g.bezierCurveTo(x0, H * 0.25, x1 + (r() - 0.5) * 40, H * 0.55, x1 + (r() - 0.5) * 50, H * (0.85 + r() * 0.2)); g.stroke();
    }
    g.globalAlpha = 1;
  }
  if (kind === 'darmo') { g.fillStyle = '#0c0c0c'; g.beginPath(); g.ellipse(cx, H * 0.07, W * 0.36, H * 0.08, 0, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-in';
  const ag = g.createRadialGradient(cx, H * 0.5, W * 0.34, cx, H * 0.5, W * 0.66);
  ag.addColorStop(0, 'rgba(0,0,0,1)'); ag.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ag; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faceCache.set(key, t);
  return t;
}

// face plane with a stretch/warp shader (mouth widens, eyes swim)
function faceMaterial(kind) {
  return new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { map: { value: horrorFace(kind, 0) }, map2: { value: horrorFace(kind, 1) }, t: { value: 0 }, swap: { value: 0 }, bright: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D map2; uniform float t; uniform float swap; uniform float bright; varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        float m = 1.0 - smoothstep(0.2, 0.45, abs(uv.y - 0.3));
        uv.x = 0.5 + (uv.x - 0.5) * (1.0 - m * 0.18 * (0.5 + 0.5 * sin(t * 31.0)));
        uv += vec2(sin(t * 47.0 + uv.y * 20.0), cos(t * 53.0 + uv.x * 18.0)) * 0.004;
        vec4 a = texture2D(map, uv), b = texture2D(map2, uv);
        vec4 c = mix(a, b, swap);
        gl_FragColor = vec4(c.rgb * bright, c.a);
      }`,
  });
}

// ---------------------------------------------------------------- ghost dressing
// hangs a horror face + hair strands on a makeHuman rig head
export function dressGhost(rig, kind = 'mita', o = {}) {
  const head = rig.head; if (!head) return;
  const fm = new THREE.MeshStandardMaterial({ map: horrorFace(kind, o.variant || 0), transparent: true, alphaTest: 0.08, roughness: 0.5, emissive: new THREE.Color(o.glow || 0x000000), emissiveIntensity: 0.25 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34, 8, 8), fm);
  const p = face.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getX(i) * 5.5, 2) * 0.05);
  face.geometry.computeVertexNormals();
  face.position.set(0, 0.02, 0.135); head.add(face); rig.face = face;
  if (o.hair) {
    const hm = new THREE.MeshStandardMaterial({ color: 0x040303, roughness: 0.35, side: THREE.DoubleSide });
    const r = rng(o.seed || 5);
    const strands = new THREE.Group();
    for (let i = 0; i < (o.hairN || 70); i++) {
      const len = 0.35 + r() * (o.hairLen || 0.6);
      const geo = new THREE.PlaneGeometry(0.012 + r() * 0.02, len, 1, 6); geo.translate(0, -len / 2, 0);
      const pp = geo.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); pp.setZ(k, Math.sin(y * 7 + i) * 0.015 - y * y * 0.05); }
      const m = new THREE.Mesh(geo, hm);
      const a = r() * Math.PI * 2, front = Math.cos(a) > 0.2 && r() < (o.cover || 0.5);
      m.position.set(Math.sin(a) * 0.12, 0.15, front ? 0.15 : Math.cos(a) * 0.13);
      m.rotation.set(front ? -0.1 : (Math.cos(a) * 0.2), a, (r() - 0.5) * 0.2);
      m.userData.ph = r() * 6;
      strands.add(m);
    }
    head.add(strands); rig.hair = strands;
  }
  if (o.robe) {
    // long burial dress / kafan: hides the legs, hem drags on the ground
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.19 + Math.pow(t, 1.6) * 0.22 + Math.sin(t * 9) * 0.008, 1.47 - t * 1.46)); }
    const geo = new THREE.LatheGeometry(pts, 24);
    const pp = geo.attributes.position, r = rng(o.seed || 3);
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < 0.5) { const a = Math.atan2(pp.getZ(i), pp.getX(i)); const k = 1 + Math.sin(a * 7 + r()) * 0.06 * (0.5 - y); pp.setX(i, pp.getX(i) * k); pp.setZ(i, pp.getZ(i) * k); } }
    geo.computeVertexNormals();
    const dm = new THREE.MeshStandardMaterial({ map: o.robeMap || null, color: o.robeColor || 0xd8d3c4, roughness: 0.95, side: THREE.DoubleSide });
    const dress = new THREE.Mesh(geo, dm); rig.g.add(dress); rig.robe = dress;
    if (rig.legs) rig.legs.forEach(l => (l.lp ? l.lp.visible = false : (l.visible = false)));
    if (rig.torso && rig.torso.isMesh) { rig.torso.material = rig.torso.material.clone(); rig.torso.material.visible = false; }
    if (rig.hips && rig.hips.children) rig.hips.children.forEach(c => { if (c.isMesh) { c.material = c.material.clone(); c.material.visible = false; } });
  }
  rig.ghostKind = kind;
}
// jerky, unnatural motion: occasional neck snaps & limb tremor
export function twitch(rig, t, amt = 1) {
  if (!rig.neck) return;
  const k = Math.floor(t * 2.3);
  const snap = (Math.sin(k * 91.7) * 43758.5) % 1;
  rig.neck.rotation.z = (Math.abs(snap) > 0.7 ? (snap > 0 ? 0.9 : -0.7) : 0.25) * amt + Math.sin(t * 40) * 0.02 * amt;
  rig.neck.rotation.x = Math.sin(t * 0.7) * 0.15 * amt;
  if (rig.hair) rig.hair.children.forEach(s => (s.rotation.x = Math.sin(t * 1.3 + s.userData.ph) * 0.05));
}

// ---------------------------------------------------------------- scare director
export class Scares {
  constructor(G) {
    this.G = G;
    const cam = G.camera;
    this.root = new THREE.Group(); cam.add(this.root);
    this.mat = {};
    this.lunge = null;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.33), faceMaterial('mita'));
    this.face.renderOrder = 999; this.face.visible = false; this.face.frustumCulled = false; this.root.add(this.face);
    this.behindArm = null; this.peri = null;
  }
  setKind(kind) {
    if (!this.mat[kind]) this.mat[kind] = faceMaterial(kind);
    this.face.material = this.mat[kind];
  }
  // full jumpscare: lunge from the dark, stutter between two frames, white flash, cut to black
  jump(kind = 'mita', ms = 1100, loud = true) {
    const G = this.G;
    this.setKind(kind);
    this.face.visible = true;
    this.lunge = { t: 0, ms: ms / 1000 };
    G.fear = 0.3; G.shake = 0.9;
    G.post.mFinal.uniforms.flash.value = 0.85;
    if (loud) { G.audio.scare(); G.audio.sfx('scream_' + (kind === 'pocong' || kind === 'gw' ? kind : 'ghost'), 1.0, 0.2); }
    if (navigator.vibrate) try { navigator.vibrate([60, 30, 200]); } catch (e) { }
    return new Promise(res => setTimeout(() => {
      this.face.visible = false; this.lunge = null;
      G.ui.fade(1, 10); setTimeout(() => { G.ui.fade(0, 500); G.fear = 0; res(); }, 260);
    }, ms));
  }
  // one or two frames of a face, no warning
  subliminal(kind = 'mita', ms = 90) {
    this.setKind(kind); this.face.visible = true; this.lunge = { t: 0.4, ms: 99, still: true };
    this.G.audio.thump && this.G.audio.thump();
    setTimeout(() => { if (this.lunge && this.lunge.still) { this.face.visible = false; this.lunge = null; } }, ms);
  }
  // arms a ghost that appears right in front of the player after they turn around
  behind(rig, kind, cb) {
    this.behindArm = { yaw: this.G.p.yaw, rig, kind, cb, t: 0 };
    rig.g.visible = false;
  }
  // apparition at the edge of vision that is gone when looked at
  peripheral(rig, dist = 4) {
    const G = this.G, p = G.p;
    const side = Math.random() < 0.5 ? -1 : 1, a = p.yaw + side * 1.05;
    rig.g.position.set(p.x - Math.sin(a) * dist, 0, p.z - Math.cos(a) * dist);
    rig.g.rotation.y = Math.atan2(p.x - rig.g.position.x, p.z - rig.g.position.z);
    rig.g.visible = true; this.peri = { rig, t: 0 };
  }
  update(dt) {
    const G = this.G;
    const u = G.post.mFinal.uniforms;
    u.flash.value = Math.max(0, u.flash.value - dt * 5);
    if (this.lunge && this.face.visible) {
      const L = this.lunge; L.t += dt;
      const k = Math.min(1, L.t / 0.12);
      const e = 1 - Math.pow(1 - k, 3);
      const z = L.still ? -0.5 : lerp(-3.2, -0.5, e);
      this.face.position.set((Math.random() - 0.5) * 0.03 * e, -0.03 + (Math.random() - 0.5) * 0.03 * e, z);
      this.face.rotation.z = (Math.random() - 0.5) * 0.12 * e;
      const s = L.still ? 0.6 : lerp(0.3, 0.6, e); this.face.scale.set(s, s * (1 + Math.sin(L.t * 60) * 0.04), 1);
      const m = this.face.material.uniforms; if (m) m.t.value = L.t; if (m) m.swap.value = (Math.floor(L.t * 14) % 2); if (m) m.bright.value = L.still ? 0.9 : 0.4 + e * 1.1;
      G.camera.fov = G.baseFov - 10 * e; G.camera.updateProjectionMatrix();
    } else if (G.camera.fov !== G.baseFov && G.baseFov) { G.camera.fov += (G.baseFov - G.camera.fov) * Math.min(1, dt * 8); if (Math.abs(G.camera.fov - G.baseFov) < 0.05) G.camera.fov = G.baseFov; G.camera.updateProjectionMatrix(); }
    // behind-you
    const B = this.behindArm;
    if (B) {
      let d = Math.abs(((G.p.yaw - B.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
      if (d > 2.3 && !G.p.lock) {
        const p = G.p, a = p.yaw;
        B.rig.g.position.set(p.x - Math.sin(a) * 0.8, 0, p.z - Math.cos(a) * 0.8);
        B.rig.g.rotation.y = a; B.rig.g.visible = true;
        this.behindArm = null;
        G.audio.sting(1); G.audio.sfx('scream_ghost', 0.9, 0.2); G.shake = 0.7; G.fear = 0.8; u.flash.value = 0.4;
        setTimeout(() => { G.flicker(0.4); setTimeout(() => { B.rig.g.visible = false; G.fear = 0; B.cb && B.cb(); }, 300); }, 700);
      }
    }
    // peripheral
    const P = this.peri;
    if (P) {
      P.t += dt;
      const p = G.p, dx = P.rig.g.position.x - p.x, dz = P.rig.g.position.z - p.z, l = Math.hypot(dx, dz) || 1;
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      if ((dx * fx + dz * fz) / l > 0.82 || P.t > 12) { P.rig.g.visible = false; this.peri = null; if (P.t <= 12) { G.audio.whisper(0.8); G.subtleFear = 1; } }
    }
  }
  // renders a "photo" from behind the player with a ghost standing at their back
  photoBehind(rig) {
    const G = this.G, R = G.renderer, p = G.p;
    const cam = new THREE.PerspectiveCamera(60, 3 / 4, 0.05, 40);
    const back = 2.2, a = p.yaw;
    cam.position.set(p.x + Math.sin(a) * back, 1.55, p.z + Math.cos(a) * back);
    cam.lookAt(p.x, 1.35, p.z);
    rig.g.position.set(p.x + Math.sin(a) * 0.4 + Math.cos(a) * 0.3, 0.06, p.z + Math.cos(a) * 0.4 - Math.sin(a) * 0.3); rig.g.rotation.y = a; rig.g.visible = true;
    const me = G.photoDouble; me.g.visible = true; me.g.position.set(p.x, 0, p.z); me.g.rotation.y = a + Math.PI;
    const W = 360, H = 480;
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    const tm = R.toneMapping; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 2.2;
    const flash = new THREE.PointLight(0xffffff, 12, 6, 1.5); flash.position.copy(cam.position); G.scene.add(flash);
    R.setRenderTarget(rt); R.render(G.scene, cam); R.setRenderTarget(null); R.toneMapping = tm;
    G.scene.remove(flash);
    const buf = new Uint8Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); rt.dispose();
    rig.g.visible = false; me.g.visible = false;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(255,120,40,0.85)'; g.font = '16px monospace'; g.fillText('03:13  ' + new Date().toLocaleDateString('id-ID'), 10, H - 12);
    return c.toDataURL('image/jpeg', 0.85);
  }
}
