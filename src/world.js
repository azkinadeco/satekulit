// Builds the gang (alley), the sate tent, Cak Darmo's storeroom and props.
import * as THREE from 'three';
import { tex, rng } from './tex.js';
import { cloneModel, hasModel } from './assets3d.js';

import { toPBR } from './pbr.js';
const lam = (o) => toPBR(new THREE.MeshLambertMaterial(o));
const basic = (opts) => new THREE.MeshBasicMaterial(opts);

export function buildWorld(scene) {
  const W = { colliders: [], interact: [], refs: {}, seats: [] };
  const R = W.refs;

  const gang = new THREE.Group(); gang.name = 'gang'; scene.add(gang); W.gang = gang;
  let P = scene, ENV = null;
  W.setParent = (p, env) => { P = p; ENV = env; };
  const box = (w, h, d, mat, x, y, z, parent = P) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); parent.add(m); return m;
  };
  const plane = (w, h, mat, x, y, z, ry = 0, rx = 0, parent = P) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m;
  };
  const col = (minx, maxx, minz, maxz, tag) => { const c = { minx, maxx, minz, maxz, tag, on: true, env: ENV }; W.colliders.push(c); return c; };
  W.box = (...a) => box(...a); W.plane = (...a) => plane(...a); W.col = (...a) => col(...a);
  const solid = (m, pad = 0, tag) => {
    m.updateMatrixWorld(); const b = new THREE.Box3().setFromObject(m);
    return col(b.min.x - pad, b.max.x + pad, b.min.z - pad, b.max.z + pad, tag);
  };
  W.addInteract = (mesh, it) => { mesh.userData.it = it; W.interact.push(mesh); return mesh; };

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0x3a4466, 0x0b0806, 0.55);
  scene.add(hemi); R.hemi = hemi;
  const bulb = new THREE.PointLight(0xffc27a, 9, 11, 1.6);
  bulb.position.set(0.2, 2.25, 2.6); scene.add(bulb); R.bulb = bulb;
  const street = new THREE.PointLight(0x9fd0b0, 6, 9, 1.7);
  street.position.set(-2.4, 3.6, -22); scene.add(street); R.street = street;
  const grillL = new THREE.PointLight(0xff6a20, 2.2, 3.2, 2);
  grillL.position.set(-1.65, 1.15, 0.5); scene.add(grillL); R.grillLight = grillL;

  // ---------- ground ----------
  W.setParent(gang, 'gang');
  const ground = plane(7, 50, lam({ map: tex('asphalt', { rep: [3, 22] }) }), 0, 0, -10, 0, -Math.PI / 2);
  ground.name = 'ground';
  // gutters
  for (const sx of [-1, 1]) plane(0.35, 50, lam({ color: 0x0d0f10 }), sx * 3.15, 0.005, -10, 0, -Math.PI / 2);
  // main road beyond the alley mouth
  plane(30, 8, lam({ map: tex('asphalt', { rep: [12, 3] }) }), 0, -0.01, -38, 0, -Math.PI / 2);
  box(30, 0.15, 0.3, lam({ color: 0x777777 }), 0, 0.07, -34.2).scale.x = 1;

  // ---------- alley walls (house fronts) ----------
  const r = rng(77);
  const wallCols = ['#8d8a7c', '#9a8f74', '#7c8a80', '#a49a86', '#857a6c', '#6f7b8a'];
  for (const side of [-1, 1]) {
    for (let z = -34; z < 8.5; z += 4) {
      const c = wallCols[(r() * wallCols.length) | 0];
      const h = 2.8 + r() * 1.2;
      const seg = box(0.3, h, 4, lam({ map: tex('wall', { c, seed: (z + 40) * side | 0, rep: [2, 1] }) }), side * 3.55, h / 2, z + 2);
      seg.name = 'wall';
      // window or gate
      if (r() > 0.35) {
        const lit = r() > 0.75;
        const win = plane(0.9, 0.8, (lit ? basic : lam)({ map: tex('window', { lit }) }), side * 3.39, 1.6, z + 1 + r() * 2, -side * Math.PI / 2);
        if (lit) R.litWindows = (R.litWindows || []).concat(win);
      } else {
        plane(1.4, 1.9, lam({ map: tex('metal', { c: '#3d4a44' }) }), side * 3.39, 0.95, z + 2, -side * Math.PI / 2);
      }
      // a dangling cable from the roofs
      if (r() > 0.6) box(0.02, 0.02, 4, basic({ color: 0x050505 }), side * 2.5, 3.6 + r() * 0.5, z + 2);
    }
  }
  col(-5, -3.3, -40, 15); col(3.3, 5, -40, 15);
  col(-6, 6, -40, -33.6, 'mouth'); // alley mouth barrier (open only in finale)
  R.mouthCol = W.colliders[W.colliders.length - 1];

  // alley sign
  const sign = plane(1.2, 0.5, lam({ map: tex('sign', { lines: [['GG. KENARI', 18], ['RT 04 / RW 07', 11]], bg: '#1b5a2c', fg: '#f1efe3' }) }), 3.2, 2.4, -32.5, -Math.PI / 2);
  sign.material.side = THREE.DoubleSide;
  box(0.06, 2.6, 0.06, lam({ color: 0x444444 }), 3.25, 1.3, -32.5);
  const sign2 = plane(1.2, 0.6, lam({ map: tex('sign', { lines: [['PELAN-PELAN', 14], ['BANYAK ANAK', 11], ['KECIL', 11]], bg: '#c9b54a' }) }), -3.38, 1.8, -14, Math.PI / 2);

  // ---------- streetlight (where the skinless one stands) ----------
  box(0.12, 4, 0.12, lam({ map: tex('metal') }), -3.05, 2, -22);
  box(0.9, 0.08, 0.08, lam({ color: 0x333333 }), -2.65, 3.95, -22);
  const lampHead = box(0.3, 0.1, 0.2, basic({ color: 0xdff5e4 }), -2.3, 3.88, -22);
  const sGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow', { c: 'rgba(190,240,210,1)' }), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
  sGlow.scale.set(2.2, 2.2, 1); sGlow.position.set(-2.3, 3.8, -22); scene.add(sGlow);
  R.streetGlow = sGlow; R.lampHead = lampHead;
  col(-3.2, -2.9, -22.15, -21.85);
  R.figureSpot = new THREE.Vector3(-2.2, 0, -21.4);

  // power pole with posters
  if (hasModel('utility_pole')) {
    const pole = cloneModel('utility_pole', { height: 7.0, env: 0.25 });
    pole.position.set(3.0, 0, -3); gang.add(pole);
  } else {
    box(0.22, 7, 0.22, lam({ color: 0x77776f }), 3.0, 3.5, -3);
  }
  col(2.85, 3.15, -3.15, -2.85);
  box(6.4, 0.015, 0.015, basic({ color: 0x050505 }), 0, 6.2, -3);

  W.setParent(scene, null);
  // ---------- Prabo's motorbike near the mouth ----------
  const motor = hasModel('underbone_motorcycle')
    ? cloneModel('underbone_motorcycle', { height: 1.08, env: 0.45, tint: 0x6b7fa8 })
    : new THREE.Group();
  if (!hasModel('underbone_motorcycle')) {
    const mBody = lam({ color: 0x1d2a55 });
    box(0.28, 0.35, 1.2, mBody, 0, 0.6, 0, motor);
    box(0.3, 0.12, 0.6, lam({ color: 0x111111 }), 0, 0.82, 0.1, motor);
    for (const zz of [-0.55, 0.55]) {
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 12), lam({ color: 0x0b0b0b }));
      wh.rotation.y = Math.PI / 2; wh.position.set(0, 0.3, zz); motor.add(wh);
    }
    box(0.7, 0.05, 0.05, lam({ color: 0x888888 }), 0, 1.05, -0.5, motor);
  }
  box(0.14, 0.14, 0.06, basic({ color: 0xfff3c0 }), 0, 0.88, -0.68, motor).name = 'headlamp';
  motor.position.set(2.4, 0, -27.5); scene.add(motor);
  R.motor = motor;
  col(2.15, 2.65, -28.2, -26.8, 'motor');

  // ---------- the tent ----------
  const tarp = lam({ map: tex('tarp', { rep: [3, 4] }), side: THREE.DoubleSide });
  const roof = plane(6.9, 8.8, tarp, 0, 2.55, 4, 0, Math.PI / 2);
  roof.rotation.x = Math.PI / 2 - 0.04;
  for (const [x, z] of [[-3.15, -0.2], [3.15, -0.2], [-3.15, 8.3], [3.15, 8.3], [-3.15, 4], [3.15, 4]]) {
    box(0.06, 2.55, 0.06, lam({ color: 0x9a9a9a }), x, 1.27, z);
  }
  const banner = plane(4.6, 0.85, lam({ map: tex('banner') }), 0, 2.15, -0.24, Math.PI);
  R.banner = banner;
  plane(4.6, 0.85, lam({ map: tex('banner') }), 0, 2.15, -0.2, 0); // readable from inside the tent too
  // the bare bulb
  box(0.01, 0.3, 0.01, basic({ color: 0x111111 }), 0.2, 2.4, 2.6);
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), basic({ color: 0xfff1c8 }));
  bulbMesh.position.set(0.2, 2.24, 2.6); scene.add(bulbMesh); R.bulbMesh = bulbMesh;
  const bGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  bGlow.scale.set(1.4, 1.4, 1); bGlow.position.copy(bulbMesh.position); scene.add(bGlow); R.bulbGlow = bGlow;
  // tiled floor under the tent
  W.tile = plane(6.6, 8.4, lam({ map: tex('tile', { rep: [7, 9] }) }), 0, 0.01, 4.1, 0, -Math.PI / 2);

  // ---------- gerobak (sate cart) ----------
  const wood = lam({ map: tex('wood') });
  const cart = box(2.3, 0.9, 0.72, wood, -1.2, 0.45, 0.5);
  const cartFront = plane(2.2, 0.6, lam({ map: tex('sign', { lines: [['SATE KULIT', 22], ['CAK DARMO', 13]], bg: '#e9d9a8', fg: '#8b1a12' }) }), -1.2, 0.5, 0.13, Math.PI);
  solid(cart, 0.05, 'cart');
  for (const x of [-2.2, -0.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), lam({ color: 0x222222 }));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.22, 0.12); scene.add(w);
  }
  // charcoal trough + grate
  box(1.2, 0.1, 0.45, lam({ map: tex('metal', { c: '#3a3a3a' }) }), -1.65, 0.95, 0.5);
  const ember = plane(1.12, 0.4, basic({ map: tex('ember'), color: 0xffffff }), -1.65, 1.005, 0.5, 0, -Math.PI / 2);
  R.ember = ember;
  const grate = plane(1.15, 0.42, lam({ map: tex('grill'), transparent: true, opacity: 0.85 }), -1.65, 1.06, 0.5, 0, -Math.PI / 2);
  R.grillSlots = [-2.05, -1.65, -1.25].map(x => new THREE.Vector3(x, 1.08, 0.5));
  // hitboxes for slots + fan
  R.slotHit = R.grillSlots.map((p, i) => {
    const h = box(0.36, 0.2, 0.5, basic({ visible: false }), p.x, 1.1, p.z);
    h.userData.slot = i; return h;
  });
  // hand fan (kipas bambu)
  const fan = new THREE.Group();
  const fanBlade = box(0.26, 0.01, 0.2, lam({ map: tex('wood', { c: '#b89a5a' }) }), 0, 0, 0, fan);
  box(0.03, 0.01, 0.18, lam({ color: 0x5a4020 }), 0, 0, 0.18, fan);
  fan.position.set(-2.25, 1.0, 0.82); fan.rotation.y = 0.4; scene.add(fan); R.fan = fan;
  R.fanHit = box(0.36, 0.25, 0.36, basic({ visible: false }), -2.25, 1.05, 0.8);
  // plating area
  const plates = new THREE.Group();
  for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.012, 12), lam({ color: 0xe9e9e2 })); p.position.y = i * 0.014; plates.add(p); }
  plates.position.set(-0.85, 0.91, 0.45); scene.add(plates);
  R.platesHit = box(0.3, 0.2, 0.34, basic({ visible: false }), -0.85, 1.0, 0.45);
  const kacang = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.1, 10), lam({ color: 0x5c3a1e }));
  kacang.position.set(-0.55, 0.95, 0.38); scene.add(kacang);
  const kacangTop = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), lam({ color: 0x8a5a2a })); kacangTop.rotation.x = -Math.PI / 2; kacangTop.position.set(-0.55, 1.001, 0.38); scene.add(kacangTop);
  R.kacangHit = box(0.24, 0.24, 0.24, basic({ visible: false }), -0.55, 1.0, 0.38);
  const kecap = new THREE.Group();
  box(0.07, 0.2, 0.07, lam({ color: 0x0c0806 }), 0, 0.1, 0, kecap);
  box(0.075, 0.07, 0.075, lam({ map: tex('sign', { lines: [['KECAP', 30]], bg: '#d4a017', fg: '#3a1505' }) }), 0, 0.1, 0, kecap);
  box(0.03, 0.06, 0.03, lam({ color: 0xaa1111 }), 0, 0.23, 0, kecap);
  kecap.position.set(-0.33, 0.9, 0.38); scene.add(kecap);
  R.kecapHit = box(0.18, 0.3, 0.22, basic({ visible: false }), -0.33, 1.02, 0.38);
  // side table with lontong & nasi + radio
  const sideT = box(0.7, 0.75, 0.6, wood, -2.95, 0.375, 1.9);
  solid(sideT, 0.05);
  const lontong = new THREE.Group();
  const bask = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.1, 10), lam({ color: 0x8a6a3a })); lontong.add(bask);
  for (let i = 0; i < 5; i++) { const l = box(0.05, 0.05, 0.2, lam({ color: 0x4f7a2a }), (i - 2) * 0.055, 0.07, 0, lontong); l.rotation.y = i * 0.3; }
  lontong.position.set(-2.95, 0.8, 1.72); scene.add(lontong);
  R.lontongHit = box(0.36, 0.25, 0.3, basic({ visible: false }), -2.95, 0.85, 1.72);
  const bakul = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.18, 10), lam({ map: tex('wood', { c: '#a88a4a' }) }));
  bakul.position.set(-2.95, 0.85, 2.08); scene.add(bakul);
  const nasiTop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 4, 0, 7, 0, 1.2), lam({ color: 0xf3f1e8 })); nasiTop.position.set(-2.95, 0.9, 2.08); scene.add(nasiTop);
  R.nasiHit = box(0.36, 0.3, 0.3, basic({ visible: false }), -2.95, 0.9, 2.08);
  // radio
  const radio = new THREE.Group();
  box(0.32, 0.18, 0.1, lam({ color: 0x2b2b2b }), 0, 0, 0, radio);
  box(0.12, 0.12, 0.01, lam({ color: 0x777777 }), -0.08, 0, 0.051, radio);
  box(0.1, 0.03, 0.01, basic({ color: 0xff9a2a }), 0.08, 0.04, 0.051, radio);
  box(0.01, 0.35, 0.01, lam({ color: 0xaaaaaa }), 0.13, 0.25, 0, radio).rotation.z = -0.4;
  radio.position.set(-2.95, 1.12, 2.35); radio.rotation.y = Math.PI / 2; scene.add(radio);
  R.radio = radio;
  R.radioHit = box(0.3, 0.3, 0.4, basic({ visible: false }), -2.95, 1.12, 2.35);
  // cooler box (kotak es) behind the cart
  const cooler = box(0.6, 0.45, 0.42, lam({ map: tex('styro') }), -2.75, 0.225, 1.12);
  box(0.62, 0.05, 0.44, lam({ color: 0xd9d9d0 }), -2.75, 0.47, 1.12);
  solid(cooler, 0.03); R.cooler = cooler;
  R.coolerHit = box(0.66, 0.6, 0.5, basic({ visible: false }), -2.75, 0.3, 1.12);
  // trash bin
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.55, 10), lam({ color: 0x2d5a3a }));
  bin.position.set(0.25, 0.275, 1.1); scene.add(bin); solid(bin, 0.02);
  R.binHit = box(0.45, 0.65, 0.45, basic({ visible: false }), 0.25, 0.33, 1.1);
  // stray cat near the cooler
  const cat = new THREE.Group();
  const catM = lam({ color: 0x3b3027 });
  box(0.34, 0.16, 0.14, catM, 0, 0.16, 0, cat);
  box(0.12, 0.12, 0.12, catM, 0.2, 0.26, 0, cat);
  for (const zz of [-0.035, 0.035]) box(0.025, 0.02, 0.012, basic({ color: 0xd8ff60 }), 0.262, 0.28, zz, cat);
  for (const zz of [-0.04, 0.04]) { const e = box(0.04, 0.05, 0.03, catM, 0.2, 0.34, zz, cat); e.rotation.x = zz * 4; }
  const tail = box(0.24, 0.03, 0.03, catM, -0.26, 0.24, 0, cat); tail.rotation.z = 0.7;
  cat.position.set(-1.9, 0, 1.25); cat.rotation.y = Math.PI * 0.9; scene.add(cat); R.cat = cat;

  // ---------- tables & benches ----------
  const tableMat = lam({ map: tex('wood', { c: '#7a5434' }) });
  const legMat = lam({ color: 0x3a2a1a });
  const mkTable = (cz) => {
    if (hasModel('wooden_table')) {
      const tbl = cloneModel('wooden_table', { fit: [0.74, 0.74, 1.72], stretch: true, env: 0.35 });
      tbl.position.set(1.65, 0, cz); scene.add(tbl);
    } else {
      box(0.72, 0.05, 1.7, tableMat, 1.65, 0.74, cz);
      for (const [dx, dz] of [[-0.3, -0.75], [0.3, -0.75], [-0.3, 0.75], [0.3, 0.75]]) box(0.05, 0.72, 0.05, legMat, 1.65 + dx, 0.36, cz + dz);
    }
    const oil = plane(0.6, 1.5, lam({ map: tex('cloth', { c: '#8a1d1d', check: '#d8d2c0' }) }), 1.65, 0.766, cz, 0, -Math.PI / 2);
    // condiment jar + tissue
    if (hasModel('chili_sauce')) {
      const cs = cloneModel('chili_sauce', { height: 0.18, env: 0.4 });
      cs.position.set(1.65, 0.768, cz - 0.6); scene.add(cs);
    } else {
      box(0.08, 0.12, 0.08, lam({ color: 0x9a2a16 }), 1.65, 0.82, cz - 0.6);
    }
    if (hasModel('iced_tea_glass')) {
      const tea = cloneModel('iced_tea_glass', { height: 0.14, env: 0.45 });
      tea.position.set(1.48, 0.768, cz + 0.32); scene.add(tea);
    }
    box(0.12, 0.08, 0.1, lam({ color: 0xeeeeee }), 1.65, 0.8, cz + 0.65);
    col(1.25, 2.05, cz - 0.9, cz + 0.9, 'table');
    for (const bx of [0.98, 2.35]) {
      box(0.28, 0.05, 1.7, tableMat, bx, 0.44, cz);
      for (const dz of [-0.7, 0.7]) box(0.05, 0.42, 0.05, legMat, bx, 0.21, cz + dz);
    }
    col(2.2, 2.5, cz - 0.9, cz + 0.9, 'bench');
    col(0.86, 1.12, cz - 0.9, cz + 0.9, 'bench');
  };
  mkTable(2.6); mkTable(5.9);
  // seats: pos is where the hip goes, face = yaw the npc faces, plate = where food lands
  const seatDefs = [
    { id: 'A1', x: 0.98, z: 2.25, face: Math.PI / 2, px: 1.47, pz: 2.25 },
    { id: 'A2', x: 2.35, z: 2.95, face: -Math.PI / 2, px: 1.83, pz: 2.95 },
    { id: 'B1', x: 0.98, z: 5.55, face: Math.PI / 2, px: 1.47, pz: 5.55 },
    { id: 'B2', x: 2.35, z: 6.25, face: -Math.PI / 2, px: 1.83, pz: 6.25 },
    { id: 'C1', x: -0.6, z: 4.6, face: Math.PI * 0.85, px: -0.6, pz: 4.6 },
  ];
  W.seats = seatDefs.map(s => ({ ...s, taken: null }));
  // Darmo's stool + warung gas cylinder & water gallon
  if (hasModel('plastic_stool')) {
    const stool = cloneModel('plastic_stool', { height: 0.44, env: 0.35 });
    stool.position.set(-2.7, 0, 6.9); scene.add(stool); solid(stool, 0.02);
  } else {
    const stool = box(0.32, 0.42, 0.32, wood, -2.7, 0.21, 6.9); solid(stool, 0.02);
  }
  if (hasModel('gas_cylinder')) {
    const gas = cloneModel('gas_cylinder', { height: 0.46, env: 0.35 });
    gas.position.set(-2.58, 0, 0.55); scene.add(gas);
  }
  if (hasModel('water_gallon')) {
    const gal = cloneModel('water_gallon', { height: 0.52, env: 0.4 });
    gal.position.set(-2.95, 0, 2.55); scene.add(gal);
  }

  // ---------- Cak Darmo's house + gudang ----------
  W.setParent(gang, 'gang');
  const houseWall = lam({ map: tex('wall', { c: '#b4ab92', seed: 99, rep: [2, 1] }) });
  // front wall at z=8.5 with a door gap from x=-2.4..-1.4
  box(1.0, 3, 0.2, houseWall, -2.9, 1.5, 8.6);
  box(4.8, 3, 0.2, houseWall, 1.0, 1.5, 8.6);
  box(1.0, 0.8, 0.2, houseWall, -1.9, 2.6, 8.6);
  col(-3.4, -2.4, 8.45, 8.75); col(-1.4, 3.4, 8.45, 8.75);
  plane(1.3, 1.0, lam({ map: tex('window', { lit: false }) }), 1.6, 1.6, 8.49, Math.PI);
  plane(0.9, 0.45, lam({ map: tex('sign', { lines: [['DILARANG', 15], ['MASUK', 15]], bg: '#e8e3d0', fg: '#a01010' }) }), -1.9, 2.4, 8.49, Math.PI);
  // the door (pivot on its left edge)
  const doorPivot = new THREE.Group(); doorPivot.position.set(-2.4, 0, 8.5); gang.add(doorPivot);
  const door = box(1.0, 2.2, 0.06, lam({ map: tex('door') }), 0.5, 1.1, 0, doorPivot);
  R.doorPivot = doorPivot; R.door = door;
  R.doorCol = col(-2.4, -1.4, 8.45, 8.75, 'door');
  // gudang (storeroom) interior x -3.4..0, z 8.7..13
  const gWall = lam({ map: tex('wall', { c: '#6d6a5c', seed: 98, rep: [2, 1] }) });
  box(0.2, 2.8, 4.4, gWall, 0.1, 1.4, 10.9); col(0, 0.2, 8.7, 13.2);
  box(3.6, 2.8, 0.2, gWall, -1.6, 1.4, 13.1); col(-3.4, 0.2, 13, 13.3);
  box(3.6, 0.1, 4.6, lam({ color: 0x2a2620 }), -1.6, 2.8, 10.9); // ceiling
  plane(3.4, 4.3, lam({ map: tex('tile', { rep: [4, 5] }) }), -1.6, 0.012, 10.9, 0, -Math.PI / 2);
  const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), basic({ color: 0x555544 }));
  gBulb.position.set(-1.6, 2.5, 10.8); gang.add(gBulb); R.gBulb = gBulb;
  const gLight = new THREE.PointLight(0xffc890, 0, 6, 1.6); gLight.position.set(-1.6, 2.4, 10.8); scene.add(gLight); R.gLight = gLight;
  // the rest of the house is solid (right side)
  col(0.2, 3.4, 8.7, 15);
  // freezer chest
  const freezer = box(1.2, 0.85, 0.7, lam({ map: tex('freezer') }), -2.6, 0.425, 12.45);
  solid(freezer, 0.03); R.freezer = freezer;
  const lidPivot = new THREE.Group(); lidPivot.position.set(-2.6, 0.86, 12.8); gang.add(lidPivot);
  const lid = box(1.22, 0.06, 0.72, lam({ color: 0xcfd4cc }), 0, 0.03, -0.36, lidPivot);
  R.freezerLid = lidPivot;
  R.freezerHit = box(1.3, 0.9, 0.8, basic({ visible: false }), -2.6, 0.5, 12.4);
  // freezer contents (shown when open)
  const fz = new THREE.Group(); fz.visible = false; gang.add(fz); R.freezerStuff = fz;
  box(0.4, 0.2, 0.3, lam({ color: 0x2a2a2a, transparent: true, opacity: 0.85 }), -2.85, 0.78, 12.4, fz);
  box(0.3, 0.02, 0.2, lam({ map: tex('sign', { lines: [['KTP', 16], ['MITA AYU L.', 11]], bg: '#7fb0d8' }) }), -2.4, 0.86, 12.35, fz);
  const helm = hasModel('ojol_helmet')
    ? cloneModel('ojol_helmet', { height: 0.3, env: 0.4 })
    : new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6, 0, 7, 0, 1.6), lam({ color: 0x2f9a3f }));
  helm.position.set(-2.25, hasModel('ojol_helmet') ? 0.65 : 0.75, 12.55); fz.add(helm);
  // shelves, sacks, crates, ledger
  box(0.4, 1.8, 1.4, wood, -3.15, 0.9, 10.2); col(-3.4, -2.95, 9.5, 10.9);
  for (let i = 0; i < 6; i++) box(0.12, 0.16, 0.12, lam({ color: [0x7a2f1a, 0x9a7a2a, 0x3a4a2a][i % 3] }), -3.1, 0.6 + (i % 3) * 0.55, 9.7 + (i >> 1) * 0.25);
  if (hasModel('wooden_crate')) {
    const cr = cloneModel('wooden_crate', { height: 0.55, env: 0.3 });
    cr.position.set(-3.05, 0, 11.4); gang.add(cr);
  }
  if (hasModel('goods_sack')) {
    const sk = cloneModel('goods_sack', { height: 0.62, env: 0.3 });
    sk.position.set(-0.6, 0, 9.3); sk.rotation.y = 0.3; gang.add(sk);
  } else {
    box(0.5, 0.6, 0.4, lam({ map: tex('cloth', { c: '#8a7a5a' }) }), -0.6, 0.3, 9.3).rotation.y = 0.3; // arang sack
  }
  const desk = box(0.8, 0.75, 0.5, wood, -0.55, 0.375, 12.3); solid(desk, 0.02);
  const ledger = box(0.3, 0.04, 0.22, lam({ map: tex('ledger') }), -0.55, 0.77, 12.25); R.ledger = ledger;
  R.ledgerHit = box(0.45, 0.25, 0.4, basic({ visible: false }), -0.55, 0.82, 12.25);
  // a mirror in the gudang (for scares)
  let mirror;
  if (hasModel('standing_mirror')) {
    mirror = cloneModel('standing_mirror', { height: 1.65, env: 0.5 });
    mirror.position.set(-0.18, 0, 10.6); mirror.rotation.y = -Math.PI / 2; gang.add(mirror);
  } else {
    mirror = plane(0.5, 0.8, new THREE.MeshPhongMaterial({ color: 0x202a2a, shininess: 90, specular: 0x667777 }), -0.1, 1.5, 10.6, -Math.PI / 2);
  }
  R.mirror = mirror;
  // hanging wire + skins (hidden until night 4)
  box(3.0, 0.01, 0.01, basic({ color: 0x111111 }), -1.7, 2.3, 10.4);
  R.skinWirePos = [-2.9, -2.1, -1.3, -0.5].map(x => new THREE.Vector3(x, 1.55, 10.4));

  // jacket (ojol green) on a nail by the door — hidden at first
  let jacket;
  if (hasModel('ojol_jacket_bomber')) {
    jacket = cloneModel('ojol_jacket_bomber', { height: 0.7, env: 0.35 });
    jacket.position.set(-0.6, 1.15, 8.42); jacket.rotation.y = Math.PI;
  } else {
    jacket = new THREE.Group();
    const jm = lam({ map: tex('cloth', { c: '#2f8a3f', text: 'OJOL' }) });
    box(0.5, 0.6, 0.08, jm, 0, 0, 0, jacket);
    box(0.14, 0.5, 0.08, jm, -0.3, -0.02, 0, jacket).rotation.z = 0.2;
    box(0.14, 0.5, 0.08, jm, 0.3, -0.02, 0, jacket).rotation.z = -0.2;
    jacket.position.set(-0.6, 1.5, 8.45);
  }
  jacket.visible = false; gang.add(jacket); R.jacket = jacket;

  // posters on the right wall near the pole (facing -x, toward the cart)
  R.posterSlots = [
    new THREE.Vector3(3.37, 1.55, -1.9), new THREE.Vector3(3.37, 1.6, -2.55), new THREE.Vector3(3.37, 1.5, -3.5), new THREE.Vector3(3.37, 1.62, -4.15),
  ];
  R.posters = R.posterSlots.map(p => { const m = plane(0.5, 0.75, lam({ color: 0xffffff }), p.x, p.y, p.z, -Math.PI / 2); m.visible = false; return m; });

  // distant headlights passing along the main road
  const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow', { c: 'rgba(255,240,200,1)' }), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  hl.scale.set(3, 1.5, 1); hl.position.set(-14, 0.8, -37); gang.add(hl); R.headlight = hl;

  W.setParent(scene, null);
  W.tile.parent.remove(W.tile); gang.add(W.tile);
  return W;
}
