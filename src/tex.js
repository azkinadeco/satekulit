// Procedural canvas textures (PS1-style: small, nearest-filtered, noisy)
import * as THREE from 'three';

const cache = new Map();

// HD: every texture is drawn at up to 4x its logical size, then a fine grain pass is
// added at full resolution so surfaces don't look like blown-up pixels.
export const ALL = [];
function mk(w, h, draw, repeat, opt = {}) {
  const S = opt.s || Math.max(1, Math.min(4, Math.round(256 / Math.max(w, h))));
  const c = document.createElement('canvas');
  c.width = w * S; c.height = h * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.scale(S, S);
  draw(g, w, h);
  if (S > 1 && !opt.clean) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const r = rng(w * 31 + h);
    for (let i = 0; i < c.width * c.height / 9; i++) {
      const v = r();
      g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.06})` : `rgba(0,0,0,${(0.5 - v) * 0.09})`;
      g.fillRect(r() * c.width | 0, r() * c.height | 0, 1, 1);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  ALL.push(t);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData = { canvas: c };
  return t;
}

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function noise(g, w, h, base, amt, seed = 1, size = 1) {
  const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // large soft stains
  for (let i = 0; i < 14; i++) {
    const x = r() * w, y = r() * h, rad = (0.1 + r() * 0.35) * Math.max(w, h), v = (r() - 0.5) * amt * 1.4;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, v > 0 ? `rgba(255,255,255,${v / 400})` : `rgba(0,0,0,${-v / 300})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const v = (r() - 0.5) * amt;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 320})` : `rgba(0,0,0,${-v / 320})`;
    g.fillRect(x + r() * 0.5, y + r() * 0.5, size * (0.5 + r() * 0.8), size * (0.5 + r() * 0.8));
  }
}

export function tex(name, opts = {}) {
  const key = name + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const t = build(name, opts);
  if (t) t.userData.kind = name;
  cache.set(key, t);
  return t;
}

function build(name, o) {
  switch (name) {
    case 'asphalt': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, '#2b2a2c', 40, 3);
      const r = rng(9);
      for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.3})`; g.fillRect(r() * w | 0, r() * h | 0, 2 + r() * 6 | 0, 1); }
      g.fillStyle = 'rgba(80,90,100,.25)'; g.fillRect(20, 10, 14, 30); // puddle sheen
    }, o.rep || [4, 20]);
    case 'wall': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, o.c || '#8d8a7c', 30, o.seed || 4);
      const r = rng(o.seed || 4);
      g.fillStyle = 'rgba(40,50,30,.35)';
      for (let i = 0; i < 8; i++) g.fillRect(r() * w | 0, h - (r() * 20 | 0), 3 + r() * 10 | 0, 20); // moss
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 6, w, 6);
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(r() * w | 0, r() * h | 0, 1, 8 + r() * 14 | 0); }
    }, o.rep || [6, 1]);
    case 'brick': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, '#6d3b2a', 30, 5);
      g.fillStyle = 'rgba(30,20,15,.6)';
      for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8); }
    }, o.rep || [4, 2]);
    case 'tarp': return mk(64, 64, (g, w, h) => {
      for (let x = 0; x < w; x += 16) { g.fillStyle = '#1d4f8a'; g.fillRect(x, 0, 8, h); g.fillStyle = '#c9c4b8'; g.fillRect(x + 8, 0, 8, h); }
      noise(g, 0, 0, '#000', 0);
      const r = rng(7); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(r() * w | 0, r() * h | 0, 2, 2); }
    }, o.rep || [4, 4]);
    case 'wood': return mk(32, 64, (g, w, h) => {
      noise(g, w, h, o.c || '#6b4a2c', 30, 11);
      const r = rng(12);
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${r() * 0.18})`; g.fillRect(x, 0, 1, h); }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 31, w, 1);
    }, o.rep || [1, 1]);
    case 'metal': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, o.c || '#6f7378', 35, 13);
      g.fillStyle = 'rgba(90,50,20,.3)'; g.fillRect(2, 20, 10, 8);
    });
    case 'grill': return mk(32, 32, (g, w, h) => {
      g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 4) { g.fillStyle = '#4a4a4a'; g.fillRect(x, 0, 1, h); }
    });
    case 'ember': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, '#2a0d05', 60, 17, 2);
      const r = rng(18);
      for (let i = 0; i < 40; i++) { g.fillStyle = r() > .5 ? '#ff5a12' : '#ffae3a'; g.fillRect(r() * w | 0, r() * h | 0, 2, 2); }
    });
    case 'skin': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, o.c || '#c58f6b', 26, o.seed || 21);
      const r = rng(22);
      for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(80,30,20,.25)'; g.fillRect(r() * w | 0, r() * h | 0, 1, 1); } // pores
      if (o.raw) { g.fillStyle = 'rgba(200,120,110,.35)'; g.fillRect(0, 0, w, h); }
      if (o.mark) drawMark(g, o.mark, w, h);
    });
    case 'satekulit': return mk(32, 32, (g, w, h) => {
      // grilled chicken-skin look
      const c = o.c || '#c88a52';
      noise(g, w, h, c, 40, 25, 2);
      g.fillStyle = 'rgba(40,15,0,.5)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h);
      if (o.mark) drawMark(g, o.mark, w, h, 0.6);
    });
    case 'flesh': return mk(32, 64, (g, w, h) => {
      noise(g, w, h, '#6e1414', 50, 31);
      const r = rng(32);
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${150 + r() * 60 | 0},40,40,${0.25 + r() * 0.3})`; g.fillRect(x, 0, 1, h); }
      for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(230,210,170,.35)'; g.fillRect(r() * w | 0, r() * h | 0, 1, 3); }
    });
    case 'face': return mk(32, 32, (g, w, h) => drawFace(g, w, h, o));
    case 'cloth': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, o.c || '#555', 30, o.seed || 41);
      if (o.stripe) { g.fillStyle = o.stripe; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2); }
      if (o.check) { g.fillStyle = o.check; for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) g.fillRect(x, y, 8, 8); }
      if (o.text) { g.fillStyle = '#fff'; g.font = 'bold 7px monospace'; g.fillText(o.text, 2, 18); }
    });
    case 'banner': return mk(256, 48, (g, w, h) => {
      g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b21d17'; g.font = 'bold 26px Impact, "Arial Black", sans-serif';
      g.textAlign = 'center'; g.fillText('SATE KULIT', w / 2, 26);
      g.fillStyle = '#1b2a6b'; g.font = 'bold 13px Arial, sans-serif';
      g.fillText('CAK DARMO  •  KHAS NGALAM  •  BUKA 23.00', w / 2, 42);
      const r = rng(51); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,40,20,${r() * 0.12})`; g.fillRect(r() * w | 0, r() * h | 0, 2, 2); }
    });
    case 'sign': return mk(128, 64, (g, w, h) => {
      g.fillStyle = o.bg || '#e3dcc7'; g.fillRect(0, 0, w, h);
      g.fillStyle = o.fg || '#222'; g.textAlign = 'center';
      const lines = o.lines || [];
      lines.forEach((l, i) => { g.font = `bold ${l[1] || 14}px Arial, sans-serif`; g.fillText(l[0], w / 2, 18 + i * 18); });
      const r = rng(53); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(40,30,10,${r() * 0.15})`; g.fillRect(r() * w | 0, r() * h | 0, 2, 2); }
    });
    case 'poster': return mk(64, 96, (g, w, h) => drawPoster(g, w, h, o));
    case 'ledger': return mk(64, 64, (g, w, h) => {
      g.fillStyle = '#d9cfae'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#334'; for (let y = 8; y < h; y += 6) g.fillRect(4, y, 40 + (y * 7) % 18, 1);
      g.fillStyle = '#7a1010'; g.fillRect(48, 20, 10, 2); g.fillRect(48, 38, 10, 2);
    });
    case 'door': return mk(32, 64, (g, w, h) => {
      noise(g, w, h, '#4b3b2b', 30, 61);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.strokeRect(3, 4, w - 6, 26); g.strokeRect(3, 34, w - 6, 26);
      g.fillStyle = '#bba25a'; g.fillRect(w - 7, 32, 3, 3);
    });
    case 'window': return mk(32, 32, (g, w, h) => {
      g.fillStyle = o.lit ? '#d9b66a' : '#101318'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2219'; g.fillRect(0, 15, w, 2); g.fillRect(15, 0, 2, h);
      if (o.lit) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(6, 4, 6, 26); }
    });
    case 'styro': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, '#e8e8e0', 20, 71);
      g.fillStyle = '#c33'; g.font = 'bold 8px Arial'; g.fillText('ES', 10, 20);
    });
    case 'freezer': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, '#d8dcd6', 16, 73);
      g.fillStyle = 'rgba(120,80,40,.35)'; g.fillRect(0, 24, w, 8);
      g.fillStyle = '#334'; g.fillRect(4, 4, 24, 3);
    });
    case 'tile': return mk(32, 32, (g, w, h) => {
      noise(g, w, h, '#77786c', 18, 81);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(0, 16, w, 1); g.fillRect(16, 0, 1, h);
    }, o.rep || [6, 6]);
    case 'glow': return mk(64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, o.c || 'rgba(255,210,140,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, null, { clean: true });
    case 'smoke': return mk(32, 32, (g, w, h) => {
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(200,200,200,.5)'); gr.addColorStop(1, 'rgba(200,200,200,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, null, { clean: true });
    case 'drop': return mk(4, 16, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(180,190,210,0)'); gr.addColorStop(1, 'rgba(200,210,230,.7)');
      g.fillStyle = gr; g.fillRect(1, 0, 2, h);
    }, null, { clean: true });
    case 'peelskin': return mk(64, 96, (g, w, h) => {
      // a flayed human skin sheet: torso outline with eye/mouth holes
      g.clearRect(0, 0, w, h);
      const r = rng(o.seed || 91);
      g.fillStyle = o.c || '#c99b7c';
      g.beginPath();
      g.ellipse(32, 14, 10, 12, 0, 0, Math.PI * 2); // head
      g.moveTo(14, 26); g.lineTo(50, 26); g.lineTo(60, 44); g.lineTo(52, 46); g.lineTo(46, 34);
      g.lineTo(46, 70); g.lineTo(42, 94); g.lineTo(34, 94); g.lineTo(32, 72); g.lineTo(30, 94); g.lineTo(22, 94);
      g.lineTo(18, 70); g.lineTo(18, 34); g.lineTo(12, 46); g.lineTo(4, 44); g.closePath();
      g.fill();
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,40,30,${r() * 0.25})`; g.fillRect(r() * w | 0, r() * h | 0, 1, 2); }
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.ellipse(27, 12, 2.2, 3, 0, 0, 7); g.ellipse(37, 12, 2.2, 3, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(32, 20, 3.5, 2, 0, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(120,20,20,.6)'; g.fillRect(16, 26, 32, 2);
      if (o.mark) { g.save(); g.translate(0, 18); drawMark(g, o.mark, w, 40, 0.9); g.restore(); }
    }, null, { clean: true });
    case 'shroud': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, '#d9d4c4', 30, 101);
      g.strokeStyle = 'rgba(120,110,90,.35)'; g.lineWidth = 0.7;
      for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * 5 + 2); g.bezierCurveTo(20, i * 5 + 6, 40, i * 5 - 2, 64, i * 5 + 3); g.stroke(); }
      g.fillStyle = 'rgba(110,70,40,.25)'; g.beginPath(); g.ellipse(40, 50, 8, 5, 0, 0, 7); g.fill();
    });
    case 'stone': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, o.c || '#9a9a92', 40, o.seed || 103);
      g.fillStyle = 'rgba(40,60,30,.35)'; for (let i = 0; i < 6; i++) g.fillRect(i * 11, h - 10 - (i * 7) % 9, 8, 12);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(10, 0); g.lineTo(18, 22); g.lineTo(14, 40); g.stroke();
      if (o.text) { g.fillStyle = 'rgba(20,20,20,.75)'; g.textAlign = 'center'; g.font = 'bold 7px serif'; o.text.forEach((t, i) => g.fillText(t, w / 2, 16 + i * 9)); }
    });
    case 'bark': return mk(32, 64, (g, w, h) => {
      noise(g, w, h, o.c || '#3e3428', 50, 105);
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1;
      for (let x = 2; x < w; x += 4) { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < h; y += 8) g.lineTo(x + Math.sin(y * 0.3 + x) * 1.5, y); g.stroke(); }
    }, o.rep || [1, 2]);
    case 'leaves': return mk(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const r = rng(o.seed || 107);
      for (let i = 0; i < 260; i++) {
        const x = r() * w, y = r() * h, s2 = 1.5 + r() * 3;
        const d = Math.hypot(x - 32, y - 32); if (d > 30 + r() * 4) continue;
        g.fillStyle = `rgba(${20 + r() * 30 | 0},${40 + r() * 50 | 0},${18 + r() * 20 | 0},${0.8 + r() * 0.2})`;
        g.beginPath(); g.ellipse(x, y, s2, s2 * 0.5, r() * 3, 0, 7); g.fill();
      }
      if (o.flowers) for (let i = 0; i < 26; i++) { const x = 8 + r() * 48, y = 8 + r() * 48; g.fillStyle = '#f3efe6'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.26) * 1.4, y + Math.sin(k * 1.26) * 1.4, 1.2, 0.7, k * 1.26, 0, 7); g.fill(); } g.fillStyle = '#e8c040'; g.beginPath(); g.arc(x, y, 0.6, 0, 7); g.fill(); }
    }, null, { clean: true });
    case 'bamboo': return mk(16, 64, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2a3318'); gr.addColorStop(0.5, '#6b7a3a'); gr.addColorStop(1, '#1e2610');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(20,25,10,.8)'; for (let y = 6; y < h; y += 14) g.fillRect(0, y, w, 1.5);
    }, [1, 4]);
    case 'dirt': return mk(64, 64, (g, w, h) => {
      noise(g, w, h, '#3a3026', 45, 109);
      const r = rng(110); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${80 + r() * 30 | 0},60,.5)`; g.beginPath(); g.arc(r() * w, r() * h, 0.4 + r() * 0.8, 0, 7); g.fill(); }
      for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(200,190,170,.5)'; g.beginPath(); g.ellipse(r() * w, r() * h, 1.2, 0.7, r() * 3, 0, 7); g.fill(); } // fallen kamboja petals
    }, o.rep || [6, 6]);
    case 'sky': return mk(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#020308'); gr.addColorStop(0.55, '#0b1020'); gr.addColorStop(0.8, '#1c1a24'); gr.addColorStop(1, '#2a1f1c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rng(111);
      for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(220,225,255,${r() * 0.5})`; g.fillRect(r() * w, r() * h * 0.5, 0.5, 0.5); }
      // clouds lit by the city
      for (let i = 0; i < 40; i++) { const x = r() * w, y = 20 + r() * 60, rad = 10 + r() * 30; const c = g.createRadialGradient(x, y, 0, x, y, rad); c.addColorStop(0, 'rgba(70,55,60,.25)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
      // moon behind haze
      const m = g.createRadialGradient(190, 26, 0, 190, 26, 18); m.addColorStop(0, 'rgba(240,230,200,.95)'); m.addColorStop(0.25, 'rgba(220,210,180,.5)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m; g.fillRect(160, 0, 60, 60);
      // mountains: Arjuno-Welirang & Panderman silhouettes
      g.fillStyle = '#07080c';
      g.beginPath(); g.moveTo(0, h);
      const pts = [[0, 104], [20, 98], [44, 86], [62, 70], [74, 64], [86, 72], [104, 84], [120, 80], [140, 90], [160, 94], [176, 88], [196, 74], [210, 70], [222, 80], [240, 92], [256, 96]];
      pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(w, h); g.closePath(); g.fill();
      g.fillStyle = 'rgba(40,30,30,.35)'; g.fillRect(0, 110, w, 18); // city glow haze
    }, null, { s: 4, clean: true });
    case 'facade': return mk(64, 64, (g, w, h) => {
      // Kayutangan-style colonial shopfront
      noise(g, w, h, o.c || '#c9c0a8', 30, o.seed || 113);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 10, w, 2); g.fillRect(0, 44, w, 2);
      for (const x of [6, 26, 46]) {
        g.fillStyle = o.lit && x === 26 ? '#e0b060' : '#0e1014';
        g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 20); g.arc(x + 6, 20, 6, Math.PI, 0); g.lineTo(x + 12, 40); g.closePath(); g.fill();
        g.strokeStyle = '#e8e2d0'; g.lineWidth = 1; g.stroke();
        g.fillStyle = 'rgba(232,226,208,.8)'; g.fillRect(x + 5.5, 16, 1, 24);
      }
      g.fillStyle = '#5a4a3a'; g.fillRect(0, 48, w, 16);
      for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 48, 1, 16); } // rolling shutter
      if (o.text) { g.fillStyle = o.tc || '#6a1a12'; g.font = 'bold 7px serif'; g.textAlign = 'center'; g.fillText(o.text, w / 2, 8); }
    });
    case 'angkot': return mk(64, 32, (g, w, h) => {
      g.fillStyle = '#1f5fb0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0c1a2a'; for (let x = 4; x < 56; x += 13) g.fillRect(x, 4, 10, 9);
      g.fillStyle = '#f2f2f2'; g.fillRect(0, 16, w, 3);
      g.fillStyle = '#f5d020'; g.font = 'bold 9px Arial'; g.fillText(o.code || 'ADL', 6, 28);
      g.fillStyle = '#fff'; g.font = '5px Arial'; g.fillText('ARJOSARI-DINOYO-LANDUNGSARI', 26, 27);
    });
    case 'graffiti': return mk(128, 32, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.font = 'bold 18px Impact, sans-serif'; g.textAlign = 'center';
      g.lineWidth = 3; g.strokeStyle = o.s || '#111'; g.strokeText(o.text || 'KERA NGALAM', w / 2, 23);
      g.fillStyle = o.c || '#2a6fd0'; g.fillText(o.text || 'KERA NGALAM', w / 2, 23);
      g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 5; i++) g.fillRect(20 + i * 20, 22, 1.2, 6 + (i * 5) % 7); // drips
    }, null, { clean: true });
  }
  return mk(8, 8, (g) => { g.fillStyle = '#f0f'; g.fillRect(0, 0, 8, 8); });
}

export function drawMark(g, mark, w, h, a = 0.85) {
  g.save();
  g.globalAlpha = a;
  const cx = w / 2, cy = h / 2;
  g.strokeStyle = '#1d2a3a'; g.fillStyle = '#1d2a3a'; g.lineWidth = 1.5;
  if (mark === 'kupu') { // butterfly tattoo
    g.beginPath(); g.ellipse(cx - 5, cy - 3, 5, 4, -0.5, 0, 7); g.ellipse(cx + 5, cy - 3, 5, 4, 0.5, 0, 7);
    g.ellipse(cx - 4, cy + 4, 3, 3, 0.3, 0, 7); g.ellipse(cx + 4, cy + 4, 3, 3, -0.3, 0, 7); g.stroke();
    g.fillRect(cx - 0.5, cy - 6, 1.5, 13);
  } else if (mark === 'singa') { // lion-head tattoo
    g.beginPath(); for (let i = 0; i < 12; i++) { const a2 = i / 12 * 6.28; g.lineTo(cx + Math.cos(a2) * (i % 2 ? 9 : 6), cy + Math.sin(a2) * (i % 2 ? 9 : 6)); } g.closePath(); g.stroke();
    g.fillRect(cx - 3, cy - 2, 2, 2); g.fillRect(cx + 2, cy - 2, 2, 2); g.fillRect(cx - 1, cy + 2, 3, 1);
  } else if (mark === 'tahilalat') { // big mole
    g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(cx + 4, cy, 3.5, 0, 7); g.fill();
  } else if (mark === 'hati') { // small heart tattoo
    g.beginPath(); g.moveTo(cx, cy + 6); g.bezierCurveTo(cx - 10, cy - 1, cx - 5, cy - 9, cx, cy - 3); g.bezierCurveTo(cx + 5, cy - 9, cx + 10, cy - 1, cx, cy + 6); g.stroke();
  } else if (mark === 'parut') { // old burn scar: shiny pink blotch
    g.fillStyle = '#c87a78'; g.globalAlpha = a * 0.7; g.beginPath();
    for (let i = 0; i < 14; i++) { const a2 = i / 14 * 6.28, r = 7 + Math.sin(i * 2.7) * 3; g.lineTo(cx + Math.cos(a2) * r * 1.3, cy + Math.sin(a2) * r * 0.8); }
    g.closePath(); g.fill(); g.globalAlpha = a; g.strokeStyle = '#8a4a46'; g.stroke();
  } else if (mark === 'jahitan') { // stitched scar
    g.strokeStyle = '#6d2a24'; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx + 10, cy + 2); g.stroke();
    for (let i = -8; i <= 8; i += 4) { g.beginPath(); g.moveTo(cx + i, cy - 3); g.lineTo(cx + i + 1, cy + 4); g.stroke(); }
  }
  g.restore();
}

export function drawFace(g, w, h, o) {
  const skin = o.skin || '#c08a64';
  g.fillStyle = skin; g.fillRect(0, 0, w, h);
  // soft shading: darker edges, warm cheeks
  let gr = g.createRadialGradient(16, 15, 4, 16, 16, 20);
  gr.addColorStop(0, 'rgba(255,230,210,.18)'); gr.addColorStop(1, 'rgba(40,15,5,.45)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(o.seed || 5);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,25,10,${r() * 0.08})`; g.beginPath(); g.arc(r() * w, r() * h, 0.3 + r() * 0.6, 0, 7); g.fill(); }
  if (o.faceless) {
    g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(16, 15, 9, 3, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(16, 13, 7, 2, 0, 0, 7); g.fill();
    return;
  }
  if (o.hollow) {
    for (const x of [10.5, 21.5]) { gr = g.createRadialGradient(x, 14, 0, x, 14, 4.5); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#100'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 5, 9, 10, 10); }
    g.fillStyle = '#050000'; g.beginPath(); g.ellipse(16, 24, 4, 3.5, 0, 0, 7); g.fill();
    return;
  }
  // eye sockets
  for (const x of [10.5, 21.5]) { gr = g.createRadialGradient(x, 14, 0, x, 14, 5); gr.addColorStop(0, 'rgba(40,15,5,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 6, 8, 12, 12); }
  for (const x of [10.5, 21.5]) {
    g.fillStyle = '#ece4d6'; g.beginPath(); g.ellipse(x, 14.3, 3, 1.5, 0, 0, 7); g.fill();
    g.fillStyle = o.eye || '#2a1a12'; g.beginPath(); g.arc(x + 0.3, 14.3, 1.3, 0, 7); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(x + 0.3, 14.3, 0.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 0.6, 13.6, 0.5, 0.5);
    g.strokeStyle = 'rgba(30,10,5,.8)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, 14.3, 3.1, 1.6, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
  g.strokeStyle = o.brow || 'rgba(25,12,6,.9)'; g.lineWidth = 1.1; g.lineCap = 'round';
  g.beginPath(); g.moveTo(7.5, 10.8); g.quadraticCurveTo(10.5, 9.6, 13.5, 10.6); g.stroke();
  g.beginPath(); g.moveTo(18.5, 10.6); g.quadraticCurveTo(21.5, 9.6, 24.5, 10.8); g.stroke();
  // nose
  gr = g.createLinearGradient(14, 0, 18, 0); gr.addColorStop(0, 'rgba(50,20,8,.3)'); gr.addColorStop(1, 'rgba(50,20,8,0)');
  g.fillStyle = gr; g.fillRect(14.5, 14, 2, 6);
  g.fillStyle = 'rgba(50,20,8,.45)'; g.beginPath(); g.ellipse(14.6, 20.4, 0.9, 0.5, 0, 0, 7); g.ellipse(17.4, 20.4, 0.9, 0.5, 0, 0, 7); g.fill();
  // mouth
  g.fillStyle = o.lip || '#7a3b33'; g.beginPath(); g.ellipse(16, 24.6, 3.6, 1.1, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,10,5,.8)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(12.6, 24.6); g.quadraticCurveTo(16, 25.2, 19.4, 24.6); g.stroke();
  if (o.mustache) { g.fillStyle = '#1b1410'; g.beginPath(); g.ellipse(16, 22.6, 5, 1.3, 0, 0, 7); g.fill(); }
  if (o.beard) { g.fillStyle = 'rgba(20,14,10,.55)'; g.beginPath(); g.ellipse(16, 28, 7, 3, 0, 0, 7); g.fill(); }
  if (o.mole) { g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(23, 19.5, 1.4, 0, 7); g.fill(); }
  if (o.old) { g.strokeStyle = 'rgba(40,15,5,.35)'; g.lineWidth = 0.5; for (const y of [6, 7.5]) { g.beginPath(); g.moveTo(11, y); g.lineTo(21, y); g.stroke(); } g.beginPath(); g.moveTo(6.5, 19); g.lineTo(8.5, 22); g.moveTo(25.5, 19); g.lineTo(23.5, 22); g.stroke(); }
  if (o.pale) { g.fillStyle = 'rgba(180,200,210,.25)'; g.fillRect(0, 0, w, h); }
}

const portraitCache = new Map();
for (const k of ['andik', 'mita', 'slamet', 'yogi', 'hadi', 'prabo', 'sari']) {
  const img = new Image();
  img.src = `assets/posters/${k}.jpg`;
  portraitCache.set(`assets/posters/${k}.jpg`, img);
}
function drawPoster(g, w, h, o) {
  g.fillStyle = '#ece6d4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#a3140f'; g.fillRect(0, 0, w, 14);
  g.fillStyle = '#fff'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText('ORANG HILANG', w / 2, 10);
  g.fillStyle = '#999'; g.fillRect(14, 18, 36, 36);
  const pImg = o.portrait && portraitCache.get(o.portrait);
  if (pImg && pImg.complete && pImg.naturalWidth > 0) {
    g.save();
    g.filter = 'grayscale(1) contrast(1.15)';
    g.drawImage(pImg, 14, 18, 36, 36);
    g.restore();
  } else {
    g.save(); g.translate(18, 20); g.scale(0.9, 0.98);
    drawFace(g, 32, 32, { ...o, skin: o.skin || '#b98762' }); g.restore();
    g.fillStyle = o.hair || '#141010'; g.fillRect(14, 18, 36, 6);
    if (o.long) { g.fillRect(14, 18, 5, 34); g.fillRect(45, 18, 5, 34); }
  }
  g.filter = 'grayscale(1)';
  g.fillStyle = '#111'; g.font = 'bold 8px Arial'; g.fillText(o.name || '???', w / 2, 64);
  g.font = '6px Arial'; (o.info || []).forEach((t, i) => g.fillText(t, w / 2, 73 + i * 7));
  if (o.old2) { g.fillStyle = 'rgba(110,90,40,.35)'; g.fillRect(0, 0, w, h); }
  const r = rng(o.seed || 77); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,50,20,${r() * 0.18})`; g.fillRect(r() * w | 0, r() * h | 0, 2, 2); }
  if (o.blood) { g.fillStyle = 'rgba(110,0,0,.8)'; for (let i = 0; i < 6; i++) g.fillRect(16 + i * 6, 54, 2, 10 + (i * 7) % 20); }
}
