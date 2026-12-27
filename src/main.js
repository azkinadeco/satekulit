// SATE KULIT — engine: renderer, player, input, NPCs, interaction, game API for the story.
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { makeHuman, poseStand, poseSit, lookNeck, makeSkinSheet, rippleSkin } from './npc.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Cook, plateMesh } from './cook.js';
import { FX } from './fx.js';
import { S, NAMES, GHOSTS, lineHash } from './script.js';
import { tex } from './tex.js';
import { runNight, NIGHTS, ENDINGS } from './story.js';
import { Post } from './post.js';
import { Scares, dressGhost, twitch } from './scare.js';
import { nightEnv, setWet } from './pbr.js';
import { buildSky, buildGangExtras, buildMakam } from './env.js';
import { makePocong, hopPocong } from './npc.js';
import { preloadAssets, warmupModels } from './assets3d.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const SAVE_KEY = 'satekulit_v1';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(v)); } catch (e) { } },
};
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
const settings = Object.assign({ sens: 1, quality: isMobile ? 'mid' : 'high', voice: true, big: false, fx: true }, (() => { try { return JSON.parse(localStorage.getItem('satekulit_set') || '{}'); } catch (e) { return {}; } })());
const saveSettings = () => { try { localStorage.setItem('satekulit_set', JSON.stringify(settings)); } catch (e) { } };

class Game {
  constructor() {
    this.time = 0; this.listeners = {}; this.waiters = [];
    this.canvas = $('game');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    r.setClearColor(0x030406);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.post = new Post(r);
    this.dynScale = 1; this.ftAvg = 16;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0d16, 0.045);
    this.moon = new THREE.DirectionalLight(0x8fa6d8, 0.9); this.moon.position.set(-20, 30, -10); this.scene.add(this.moon, this.moon.target);
    const isMob = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    { const sc = this.moon.shadow; const sm = isMob ? 1024 : 2048; sc.mapSize.set(sm, sm); sc.bias = -0.0008; sc.normalBias = 0.02; Object.assign(sc.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); }
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.04, 80);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.handRoot = new THREE.Group(); this.camera.add(this.handRoot);
    // phone flashlight for blackouts
    this.torchL = new THREE.SpotLight(0xfff0d8, 0, 14, 0.5, 0.5, 1.2);
    this.torchL.position.set(0.1, -0.1, 0); this.camera.add(this.torchL);
    this.torchL.target.position.set(0, -0.2, -3); this.camera.add(this.torchL.target);
    this.resize(); addEventListener('resize', () => this.resize());

    this.W = buildWorld(this.scene);
    this.W.scene = this.scene;
    buildGangExtras(this.W); buildMakam(this.W); buildSky(this.scene);
    this.setupShadows();
    this.pocong = makePocong(); this.pocong.visible = false; this.scene.add(this.pocong);
    nightEnv(this.renderer, this.scene);
    this.scares = new Scares(this);
    this.photoDouble = makeHuman({ glb: 'ojol_rider_no_jacket', height: 1.72, shirt: '#2a3a2a', pants: '#22252a', skin: '#c08a64', hair: '#120c0a', seed: 2 }); this.photoDouble.g.visible = false; this.scene.add(this.photoDouble.g);
    this.ghostRig = makeHuman({ shirt: '#d8d6cc', pants: '#cfcac0', skin: '#d9d4cc', long: true, seed: 66 }); dressGhost(this.ghostRig, 'mita', { hair: true, cover: 0.35, hairLen: 0.8, hairN: 90, robe: true });
    poseStand(this.ghostRig, 0, 0); this.ghostRig.arms.forEach(a => (a.ap.rotation.x = 0.05)); this.ghostRig.g.visible = false; this.scene.add(this.ghostRig.g);
    this.env = 'gang'; this.pressure = 1;
    this.audio = new Audio(); this.audio.voiceOn = settings.voice;
    this.ui = new UI();
    this.cook = new Cook(this);
    this.fx = new FX(this.scene, this.camera);
    { const sr = this.fx.setRain.bind(this.fx); this.fx.setRain = (on) => { sr(on); setWet(this.scene, on); }; }
    this.ray = new THREE.Raycaster(); this.ray.far = 2.4;
    this.p = { x: -1.2, z: 1.6, yaw: 0, pitch: -0.15, bob: 0, eye: 1.6, lock: true, lookLock: false };
    this.input = { mx: 0, mz: 0, keys: {} };
    this.customers = []; this.tickets = [];
    this.state = { night: 1, ate: [false, false, false, false, false], money: 0 };
    this.shake = 0; this.inGame = false; this.paused = false;
    this.flickerT = 0; this.blackout = false;
    this.makeDarmo();
    this.makeFigure();
    this.setupInteractables();
    this.bindInput();
    this.bindMenus();
    this.last = performance.now();
    this.renderer.setAnimationLoop(() => this.frame());
    window.__game = this;
    fetch('assets/voice/manifest.json').then(r => r.json()).then(m => (this.voiceMan = m)).catch(() => (this.voiceMan = {}));
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const isMob = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const cap = isMob ? { high: 1.25, mid: 1, low: 0.85 }[settings.quality] || 1 : ({ high: 2, mid: 1.4, low: 1 }[settings.quality] || 1.4);
    const dpr = Math.max(0.75, Math.min(cap, (window.devicePixelRatio || 1)) * this.dynScale);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    if (this.post) { this.post.enabled = settings.quality !== 'low'; this.post.setSize(Math.round(w * dpr), Math.round(h * dpr)); }
    if (this.bulbSpot) this.bulbSpot.castShadow = settings.quality === 'high';
    this.camera.aspect = w / h; this.camera.fov = this.baseFov = w < h ? 78 : 66; this.camera.updateProjectionMatrix();
  }

  setupShadows() {
    const R = this.W.refs;
    // the bare bulb throws hard shadows of the cart, tables and people
    const sp = this.bulbSpot = new THREE.SpotLight(0xffc27a, 14, 9, 1.25, 0.6, 1.6);
    sp.position.set(0.2, 2.2, 2.6); sp.target.position.set(0.2, 0, 2.6);
    sp.castShadow = settings.quality === 'high'; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.002; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 9;
    this.scene.add(sp, sp.target);
    R.bulb.intensity = 4;
    this.scene.traverse(o => { if (o.isMesh) { o.receiveShadow = true; if (!o.material.transparent && o.geometry.type !== 'PlaneGeometry') o.castShadow = true; } });
  }
  // switch between the alley (gang) and the roadside by the cemetery (makam)
  setEnv(env) {
    this.env = env; const W = this.W, R = W.refs; this.torch(false);
    W.gang.visible = env === 'gang'; W.makam.visible = env === 'makam';
    for (const c of W.colliders) if (c.env) c.on = c.env === env && c.tag !== 'door' ? true : (c.env === env);
    R.doorCol.on = env === 'gang' && !this.doorOpen;
    R.mouthCol.on = env === 'gang';
    R.bulbMesh.visible = R.bulbGlow.visible = env === 'gang';
    if (env === 'makam') {
      R.street.position.set(2.9, 3.9, -12); R.streetGlow.position.set(2.9, 3.95, -12);
      this.scene.fog.color.set(0x10141c); this.scene.fog.density = 0.06; this.moon.intensity = 0.7;
      R.bulb.color.set(0xeef2ff); this.bulbSpot.color.set(0xeef2ff); R.bulbGlow.position.set(0.2, 2.15, 2.6);
      R.hemi.intensity = 1.1; R.hemi.color.set(0x5a6a8a);
    } else {
      R.street.position.set(-2.4, 3.6, -22); R.streetGlow.position.set(-2.3, 3.8, -22);
      this.scene.fog.color.set(0x0a0d16); this.scene.fog.density = 0.045; this.moon.intensity = 0.9;
      R.bulb.color.set(0xffc27a); this.bulbSpot.color.set(0xffc27a);
      R.hemi.intensity = 1.0; R.hemi.color.set(0x46507a);
    }
    R.bulbShaft.material.color.set(env === 'makam' ? 0xc8d8ff : 0xffb870);
    R.cat.visible = env === 'gang';
  }

  // ---------------- events ----------------
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); return () => this.off(ev, fn); }
  off(ev, fn) { this.listeners[ev] = (this.listeners[ev] || []).filter(f => f !== fn); }
  emit(ev, a) { for (const f of [...(this.listeners[ev] || [])]) f(a); }
  once(ev, test) { return new Promise(res => { const f = (a) => { if (!test || test(a)) { this.off(ev, f); res(a); } }; this.on(ev, f); }); }
  until(fn) { return new Promise(res => this.waiters.push({ fn, res })); }
  wait(sec) { return new Promise(res => { const end = this.time + sec; this.waiters.push({ fn: () => this.time >= end, res }); }); }

  // ---------------- characters ----------------
  makeDarmo() {
    const rig = makeHuman({ glb: 'javanese_man', height: 1.72, shirt: '#d9d6c8', sleeveless: true, pants: '#3a2a4a', sarung: '#5a3a6a', skin: '#a8714c', hat: 'peci', face: { mustache: true, old: true }, belly: true, seed: 7 });
    this.scene.add(rig.g);
    this.darmo = { rig, mode: 'stand', target: null, onArrive: null, visible: true };
    rig.g.position.set(-2.4, 0, 6.4); rig.g.rotation.y = Math.PI;
    // cigarette ember (procedural Darmo only; GLB Darmo has animated head)
    if (!rig.isGLB) {
      const cig = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
      cig.position.set(0.04, 0.12, 0.17); rig.neck.add(cig);
    }
    this.setIt(rig.g, { label: () => this.darmoTalk ? null : 'Bicara dengan Cak Darmo', act: () => this.talkDarmo() });
  }
  async talkDarmo() {
    if (this.darmoTalk) return; this.darmoTalk = true;
    await this.talk('darmo_idle', { look: this.darmo.rig.head });
    setTimeout(() => (this.darmoTalk = false), 30000);
  }
  darmoAt(x, z, yaw, mode = 'stand') { const d = this.darmo; d.rig.g.visible = d.visible = true; d.rig.g.position.set(x, 0, z); d.rig.g.rotation.y = yaw; d.mode = mode; d.target = null; }
  darmoWalk(path) {
    const d = this.darmo; d.rig.g.visible = d.visible = true; d.mode = 'walk'; d.path = path.map(([x, z]) => new THREE.Vector3(x, 0, z));
    return new Promise(r => (d.onArrive = r));
  }
  darmoHide() { this.darmo.rig.g.visible = this.darmo.visible = false; this.darmo.mode = 'hidden'; }

  makeFigure() {
    const rig = makeHuman({ flayed: true, thin: true, long_arms: true, scale: 1.12, seed: 13 });
    dressGhost(rig, 'flayed', { hair: true, cover: 0.3, hairN: 40 });
    rig.g.visible = false; this.scene.add(rig.g);
    this.figure = { rig, on: false };
  }
  showFigure(pos, yaw = 0) { const f = this.figure; f.on = true; f.rig.g.visible = true; f.rig.g.position.copy(pos); f.rig.g.rotation.y = yaw; poseStand(f.rig, 0, 0); f.rig.arms.forEach(a => a.ap.rotation.x = 0.1); f.rig.neck.rotation.z = 0.4; }
  hideFigure() { this.figure.on = false; this.figure.rig.g.visible = false; }

  warmupChars(keys) { warmupModels(keys, this.renderer, this.scene, this.camera); }

  setIt(obj, it) { obj.userData.it = it; this.W.interact.push(obj); }

  // ---------------- customers ----------------
  spawn(def, seatId) {
    const seat = this.W.seats.find(s => s.id === seatId);
    const rig = makeHuman(def.look);
    if (def.horror) dressGhost(rig, def.horror, { hair: !!def.look.long, cover: 0.35, seed: def.look.seed, robe: !!def.robe });
    this.scene.add(rig.g);
    const cz = seat.id[0] === 'A' ? 2.6 : 5.9;
    const path = seat.x < 1.5 ? [[0.6, -30], [0.6, seat.z], [seat.x, seat.z]] : [[0.6, -30], [0.6, cz - 1.25], [2.35, cz - 1.25], [seat.x, seat.z]];
    const c = { def, seat, rig, state: 'walk', path: path.map(([x, z]) => new THREE.Vector3(x, 0, z)), t: 0, wait: 0 };
    rig.g.position.copy(def.from ? new THREE.Vector3(...def.from) : c.path[0]);
    if (def.instant) { rig.g.position.set(seat.x, 0, seat.z); c.path = []; }
    seat.taken = c;
    // bubble
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('sign', { lines: [['!', 48]], bg: '#ffcf4a', fg: '#7a1010' }), depthTest: false }));
    if (rig.isGLB) { bub.scale.set(0.22, 0.12, 1); bub.position.set(0, 2.05, 0); rig.g.add(bub); }
    else { bub.scale.set(0.16, 0.08, 1); bub.position.y = 1.0; rig.neck.add(bub); }
    bub.visible = false; c.bub = bub;
    this.setIt(rig.g, { label: () => this.custLabel(c), act: () => this.custAct(c) });
    c.seated = new Promise(r => (c._seated = r));
    c.ordered = new Promise(r => (c._ordered = r));
    c.served = new Promise(r => (c._served = r));
    c.gone = new Promise(r => (c._gone = r));
    this.customers.push(c);
    return c;
  }
  custLabel(c) {
    if (c.state === 'sit') return c.def.ghostWant ? 'Dengarkan' : 'Tanya pesanan';
    if (c.state === 'ordered') {
      if (c.def.ghostWant) return this.cook.hand?.type === 'skin' ? 'Berikan kulit' : null;
      return this.cook.hand?.type === 'plate' ? 'Sajikan' : null;
    }
    return null;
  }
  async custAct(c) {
    if (c.busy) return;
    c.busy = true;
    try {
      if (c.state === 'sit') {
        c.bub.visible = false;
        await this.talk(c.def.order, { look: c.rig.head });
        c.state = 'ordered'; c.wait = 0;
        if (!c.def.ghostWant && !c.def.noTicket) { this.tickets.push({ c, seat: c.seat.id, name: c.def.name, sauce: c.def.sauce, side: c.def.side }); this.ui.tickets(this.tickets); }
        c._ordered();
        this.emit('ordered', c);
      } else if (c.state === 'ordered') {
        if (c.def.ghostWant && this.cook.hand?.type === 'skin') { const it = this.cook.hand; this.cook.setHand(null); this.emit('giveSkin', { c, mark: it.mark }); return; }
        if (this.cook.hand?.type !== 'plate') return;
        const it = this.cook.hand; this.cook.setHand(null);
        this.tickets = this.tickets.filter(t => t.c !== c); this.ui.tickets(this.tickets);
        // plate on the table
        const pm = plateMesh(it); pm.position.set(c.seat.px, 0.775, c.seat.pz); this.scene.add(pm); c.plate = pm;
        this.audio.plate();
        let pay = 15000; const wrong = [];
        if (it.sauce !== (c.def.sauce || null)) wrong.push('bumbu');
        if (it.side !== (c.def.side || null)) wrong.push(c.def.side || 'lauk');
        if (it.sate.q === 'burnt') pay = 6000; else if (it.sate.q === 'under') pay = 9000;
        pay -= wrong.length * 3000;
        c.result = { q: it.sate.q, wrong, mark: it.sate.mark };
        if (it.sate.mark && !c.def.ghost) { this.emit('markedServed', c); }
        c.state = 'eat'; c.t = 0;
        if (c.def.ghost) { c._served(); this.emit('served', c); return; }
        if (wrong.length) this.ui.toast('Pesanan kurang tepat: ' + wrong.join(', '));
        else if (it.sate.q === 'burnt') this.ui.toast('Satenya gosong…');
        else if (it.sate.q === 'under') this.ui.toast('Satenya kurang matang…');
        if (c.def.served && !it.sate.mark) await this.talk(c.def.served, { look: c.rig.head });
        this.state.money += Math.max(3000, pay); this.ui.money(this.state.money); this.audio.coin();
        this.cook.served++;
        c._served(); this.emit('served', c);
      }
    } finally { c.busy = false; }
  }
  removeCustomer(c) {
    this.scene.remove(c.rig.g); if (c.plate) this.scene.remove(c.plate);
    this.W.interact = this.W.interact.filter(o => o !== c.rig.g);
    c.seat.taken = null; c.state = 'gone';
    this.tickets = this.tickets.filter(t => t.c !== c); this.ui.tickets(this.tickets);
    this.customers = this.customers.filter(x => x !== c); c._gone();
  }
  leave(c) { c.state = 'leave'; c.path = [new THREE.Vector3(0.6, 0, c.seat.z), new THREE.Vector3(0.6, 0, -31)]; if (c.seat.x > 1.5) c.path.unshift(new THREE.Vector3(2.35, 0, (c.seat.id[0] === 'A' ? 2.6 : 5.9) - 1.25), new THREE.Vector3(0.6, 0, (c.seat.id[0] === 'A' ? 2.6 : 5.9) - 1.25)); if (c.plate) { this.scene.remove(c.plate); c.plate = null; } return c.gone; }

  updateNPCs(dt) {
    for (const c of [...this.customers]) {
      const g = c.rig.g; c.rig.t += dt;
      if (c.state === 'walk' || c.state === 'leave') {
        const tgt = c.path[0];
        if (!tgt) { if (c.state === 'walk') { c.state = 'sit'; g.position.set(c.seat.x, 0, c.seat.z); g.rotation.y = c.seat.face; c.bub.visible = !c.def.noBubble; c._seated(); this.emit('seated', c); } else this.removeCustomer(c); continue; }
        const dx = tgt.x - g.position.x, dz = tgt.z - g.position.z, d = Math.hypot(dx, dz);
        const sp = (c.def.speed || 1.2) * dt;
        if (d < sp) { g.position.x = tgt.x; g.position.z = tgt.z; c.path.shift(); }
        else { g.position.x += dx / d * sp; g.position.z += dz / d * sp; g.rotation.y = Math.atan2(dx, dz); }
        poseStand(c.rig, c.rig.t, 1);
      } else if (c.state === 'eat') {
        c.t += dt; poseSit(c.rig, c.rig.t, true);
        if (c.t > (c.def.eatTime || 9) && !c.def.stay) { this.leave(c); }
      } else if (c.state !== 'gone') {
        if (c.def.standing) poseStand(c.rig, c.rig.t, 0); else poseSit(c.rig, c.rig.t, false);
        if (c.state === 'ordered') c.wait += dt;
        if (c.def.watch) { const a = Math.atan2(this.p.x - g.position.x, this.p.z - g.position.z) - g.rotation.y; lookNeck(c.rig, THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2)); } else lookNeck(c.rig, 0);
      }
      if (c.def.flayedGhost) { c.rig.g.position.y = Math.sin(c.rig.t * 1.3) * 0.01; }
      if (c.rig.ghostKind && c.state !== 'walk' && c.state !== 'leave') twitch(c.rig, c.rig.t, 0.8);
    }
    // darmo
    const d = this.darmo;
    if (d.visible) {
      d.rig.t += dt;
      if (d.mode === 'walk' && d.path) {
        const g = d.rig.g, tgt = d.path[0];
        if (!tgt) { d.mode = 'stand'; const f = d.onArrive; d.onArrive = null; f && f(); }
        else {
          const dx = tgt.x - g.position.x, dz = tgt.z - g.position.z, dist = Math.hypot(dx, dz), sp = 1.1 * dt;
          if (dist < sp) { g.position.x = tgt.x; g.position.z = tgt.z; d.path.shift(); }
          else { g.position.x += dx / dist * sp; g.position.z += dz / dist * sp; g.rotation.y = Math.atan2(dx, dz); }
          poseStand(d.rig, d.rig.t, 1);
        }
      } else if (d.mode === 'sit') poseSit(d.rig, d.rig.t, false);
      else poseStand(d.rig, d.rig.t, 0);
      if (d.mode !== 'walk' && d.mode !== 'sit' && !this.p.lock) {
        // Darmo keeps an eye on you
        const g = d.rig.g, a = Math.atan2(this.p.x - g.position.x, this.p.z - g.position.z) - g.rotation.y;
        lookNeck(d.rig, THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1));
      } else lookNeck(d.rig, 0);
    }
    if (this.skins) for (const s of this.skins) rippleSkin(s, dt, 1);
  }

  // ---------------- interactables ----------------
  setupInteractables() {
    const R = this.W.refs, ck = this.cook;
    const add = (m, label, act) => this.setIt(m, { label: typeof label === 'function' ? label : () => label, act });
    add(R.coolerHit, () => this.coolerLabel ? this.coolerLabel() : (this.coolerLocked ? null : 'Ambil tusukan mentah'), () => this.coolerAct ? this.coolerAct() : ck.takeRaw());
    R.slotHit.forEach((h, i) => add(h, () => ck.slotLabel(i), () => ck.slotAct(i)));
    add(R.fanHit, 'Kipasi arang', () => ck.fan());
    add(R.platesHit, () => ck.hand?.type === 'sate' ? 'Taruh di piring' : 'Piring', () => ck.plate());
    add(R.kacangHit, () => ck.hand?.type === 'plate' ? 'Tambah bumbu kacang' : 'Bumbu kacang', () => ck.addSauce('kacang'));
    add(R.kecapHit, () => ck.hand?.type === 'plate' ? 'Tambah kecap' : 'Kecap', () => ck.addSauce('kecap'));
    add(R.lontongHit, () => ck.hand?.type === 'plate' ? 'Tambah lontong' : 'Lontong', () => ck.addSide('lontong'));
    add(R.nasiHit, () => ck.hand?.type === 'plate' ? 'Tambah nasi' : 'Nasi', () => ck.addSide('nasi'));
    add(R.binHit, () => ck.hand ? 'Buang ke tempat sampah' : 'Tempat sampah', () => ck.trash());
    add(R.radioHit, 'Radio', () => this.emit('radio'));
    add(R.door, () => this.doorLabel ? this.doorLabel() : 'Pintu gudang (terkunci)', () => this.emit('door'));
    add(R.freezerHit, () => this.freezerLabel ? this.freezerLabel() : 'Freezer (digembok)', () => this.emit('freezer'));
    add(R.ledgerHit, () => this.ledgerOn ? 'Baca buku kas' : null, () => this.emit('ledger'));
    add(R.motor, () => this.motorLabel ? this.motorLabel() : 'Motormu', () => this.emit('motor'));
    add(R.petHit, () => this.env === 'makam' && this.lampOn ? 'Pompa petromaks' : null, () => { this.pressure = Math.min(1, this.pressure + 0.3); this.audio.burst({ freq: 900, q: 0.6, dur: 0.25, vol: 0.18 }); this.emit('pump'); });
  }
  setDoor(open) {
    const R = this.W.refs; this.doorOpen = open;
    R.doorPivot.rotation.y = open ? -1.7 : 0; R.doorCol.on = !open;
  }
  setFreezer(open) { const R = this.W.refs; R.freezerLid.rotation.x = open ? -1.3 : 0; R.freezerStuff.visible = open; }
  showSkins(on, marks) {
    if (this.skins) for (const s of this.skins) this.scene.remove(s);
    this.skins = null;
    if (!on) return;
    this.skins = (marks || ['jahitan', 'kupu', 'tahilalat', 'singa']).map((m, i) => {
      const s = makeSkinSheet(m, 90 + i, ['#c99b7c', '#d4a88a', '#a8785a', '#b88a66'][i]);
      s.position.copy(this.W.refs.skinWirePos[i]); s.rotation.y = 0.15 * (i - 1.5); this.scene.add(s); return s;
    });
  }
  setPosters(list) {
    const R = this.W.refs;
    R.posters.forEach((m, i) => {
      const o = list[i];
      m.visible = !!o;
      if (o) { m.material.map = tex('poster', o); m.material.needsUpdate = true; }
    });
  }

  lookingAt(pos, maxDist = 3, dot = 0.96) {
    const c = this.camera, v = new THREE.Vector3().subVectors(pos, c.position);
    const d = v.length(); if (d > maxDist) return false;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
    return v.normalize().dot(f) > dot;
  }
  findTarget() {
    if (this.p.lock || this.ui.busy) return null;
    this.ray.setFromCamera({ x: 0, y: 0 }, this.camera);
    const hits = this.ray.intersectObjects(this.W.interact, true);
    for (const h of hits) {
      let o = h.object; while (o && !o.userData.it) o = o.parent;
      if (!o) continue;
      if (!this.isVisible(o)) continue;
      const it = o.userData.it, label = it.label();
      if (label) return { it, label };
      return null; // nearest interactable has nothing to do: don't look through it
    }
    return null;
  }
  isVisible(o) { while (o) { if (o.visible === false && !(o.material && o.material.visible === false)) return false; o = o.parent; } return true; }
  interact() {
    if (this.ui.busy) { this.ui.advance(); return; }
    const t = this.target; if (!t) return;
    t.it.act();
  }

  // ---------------- dialog API ----------------
  // dialogs are queued so two events never fight over the dialog box
  talk(key, opts = {}) {
    const run = () => this._talk(key, opts);
    this.talkQ = (this.talkQ || Promise.resolve()).then(run, run);
    return this.talkQ;
  }
  async _talk(key, opts = {}) {
    const lines = S[key]; if (!lines) return;
    const prevLock = this.p.lock; this.p.lock = true; this.clearInput();
    this.ui.prompt('');
    for (let i = 0; i < lines.length; i++) {
      const [who, text] = lines[i];
      if (opts.look) this.lookTarget = opts.look;
      const style = who === 'T' ? 'thought' : who === 'N' ? 'narr' : GHOSTS.includes(who) ? 'ghost' : '';
      const fx = GHOSTS.includes(who) ? 'ghost' : who === 'RADIO' ? 'radio' : null;
      const vu = this.voiceUrl(key, i); if (vu) this.audio.voice(vu, fx);
      if (fx === 'ghost') this.audio.whisper(1.2);
      await this.ui.line(NAMES[who] || '', text, style);
      this.audio.stopVoice();
    }
    this.ui.hideDlg();
    this.lookTarget = null;
    this.p.lock = opts.keepLock ? true : prevLock;
  }
  // a clip plays only if it was recorded for exactly this line with the character's locked voice
  voiceUrl(key, i) {
    const l = S[key]?.[i]; if (!l || l[0] === 'N' || !this.voiceMan) return null;
    const m = this.voiceMan[`${key}_${i}`];
    return m && m.ok && m.h === lineHash(l[0], l[1]) ? `assets/voice/${key}_${i}.mp3` : null;
  }
  // non-blocking subtitles (radio, whispers)
  async caption(key) {
    const lines = S[key]; if (!lines) return;
    for (let i = 0; i < lines.length; i++) {
      const [who, text] = lines[i];
      const fx = who === 'RADIO' ? 'radio' : GHOSTS.includes(who) ? 'ghost' : null;
      if (fx === 'radio') this.audio.set(this.audio.radioBed, 0.035, 0.1);
      const vu = this.voiceUrl(key, i); const dur = vu ? await this.audio.voice(vu, fx) : 0;
      await this.ui.caption((NAMES[who] ? NAMES[who] + ': ' : '') + text, Math.max(2200, dur * 1000 + 300));
    }
    this.audio.set(this.audio.radioBed, 0, 0.3);
  }
  async choice(opts) { const prev = this.p.lock; this.p.lock = true; this.clearInput(); const r = await this.ui.choice(opts); this.p.lock = prev; return r; }
  async card(html, hold) { await this.ui.card(html, hold); }

  pocongShow(pos, move = false) { const p = this.pocong; p.visible = true; p.position.copy(pos); p.rotation.y = Math.atan2(this.p.x - pos.x, this.p.z - pos.z); this.pocongMove = move; if (move) p.rotation.y = Math.PI / 2; }
  pocongHide() { this.pocong.visible = false; this.pocongMove = false; }
  scare(kind = 'flayed', ms = 900) {
    const face = { skin: 'mita', flayed: 'flayed', pocong: 'pocong', gw: 'gw', mita: 'mita', kunti: 'kunti', darmo: 'darmo' }[kind] || 'flayed';
    return this.scares.jump(face, Math.max(ms, 1000));
  }
  oldScare(kind = 'flayed', ms = 900) {
    const g = new THREE.Group();
    if (kind === 'skin') { const s = makeSkinSheet('kupu', 5); s.scale.setScalar(0.9); s.position.set(0, -0.35, 0); g.add(s); }
    else if (kind === 'pocong') { const pc = makePocong(); pc.position.set(0, -1.72, 0.05); g.add(pc); }
    else if (kind === 'gw') { const gw = this.W.refs.genderuwo.clone(); gw.visible = true; gw.position.set(0, -3.0, -0.25); gw.rotation.y = 0; g.add(gw); }
    else { const rig = makeHuman({ flayed: true, seed: 3 }); rig.g.position.set(0, -1.62, 0); rig.arms.forEach(a => { a.ap.rotation.x = -2.4; }); g.add(rig.g); }
    g.position.set(0, 0, -0.5); this.camera.add(g);
    this.audio.scare(); this.audio.sfx('scream_' + (kind === 'pocong' || kind === 'gw' ? kind : 'ghost')); this.ui.flashRed(); this.shake = 0.6;
    setTimeout(() => this.camera.remove(g), ms);
    return wait(ms);
  }
  flicker(sec) { this.flickerT = Math.max(this.flickerT, sec); }
  setBlackout(on) { this.blackout = on; }
  torch(on) { this.torchL.intensity = on ? 16 : 0; }
  lookAtPoint(v) { this.lookTarget = v; }
  teleport(x, z, yaw, pitch = -0.1, eye = 1.6) { const p = this.p; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.eye = eye; }
  objective(t) { this.ui.objective(t); }
  setClock(min) { const m = Math.floor(min) % 1440, h = Math.floor(m / 60), mm = m % 60; this.ui.clock(String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0')); }
  eatCount() { return this.state.ate.filter(Boolean).length; }
  save(night) { store.set({ night, ate: this.state.ate, money: this.state.money, clues: this.state.clues || [], flags: this.state.flags || {} }); }
  endingsGot() { try { return JSON.parse(localStorage.getItem('satekulit_endings') || '[]'); } catch (e) { return []; } }
  gotEnding(id) { const g = this.endingsGot(); if (!g.includes(id)) { g.push(id); try { localStorage.setItem('satekulit_endings', JSON.stringify(g)); } catch (e) { } } }
  clue(id) { const c = this.state.clues || (this.state.clues = []); if (c.includes(id)) return false; c.push(id); this.ui.toast('Petunjuk ditemukan (' + c.length + '/4)', 2600); this.audio.sting(0.3); return true; }

  // ---------------- input ----------------
  bindInput() {
    const stick = $('stick'), knob = stick.querySelector('i');
    let joy = null, look = null;
    this.clearInput = () => {
      joy = null; look = null;
      stick.classList.remove('on'); knob.style.transform = '';
      this.input.mx = 0; this.input.mz = 0; this.input.keys = {};
    };
    const onDown = (e) => {
      if (!this.inGame || this.paused) return;
      this.audio.unlock();
      if (e.pointerType === 'mouse') document.body.classList.add('desk');
      if (this.ui.busy) { if (!$('dlg').classList.contains('off')) this.ui.advance(); return; }
      const left = e.clientX < innerWidth * 0.42 && e.pointerType !== 'mouse';
      if (left && !joy) {
        joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
        stick.classList.add('on'); stick.style.left = (e.clientX - 60) + 'px'; stick.style.top = (e.clientY - 60) + 'px';
      } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
    };
    const onMove = (e) => {
      if (joy && e.pointerId === joy.id) {
        let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = Math.hypot(dx, dy), m = 50;
        if (d > m) { dx = dx / d * m; dy = dy / d * m; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        this.input.mx = dx / m; this.input.mz = dy / m;
      } else if (look && e.pointerId === look.id) {
        const k = 0.0042 * settings.sens * (e.pointerType === 'mouse' ? 0.8 : 1.1);
        if (!this.p.lock) { this.p.yaw -= (e.clientX - look.x) * k; this.p.pitch = THREE.MathUtils.clamp(this.p.pitch - (e.clientY - look.y) * k, -1.35, 1.25); }
        look.x = e.clientX; look.y = e.clientY;
      }
    };
    const onUp = (e) => {
      if (joy && e.pointerId === joy.id) { joy = null; stick.classList.remove('on'); knob.style.transform = ''; this.input.mx = this.input.mz = 0; }
      if (look && e.pointerId === look.id) {
        const moved = Math.hypot(e.clientX - look.sx, e.clientY - look.sy);
        if (moved < 10 && performance.now() - look.t < 300) this.interact();
        look = null;
      }
    };
    this.canvas.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
    $('act').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.audio.unlock(); this.interact(); });
    addEventListener('keydown', (e) => {
      if (!this.inGame) return;
      document.body.classList.add('desk');
      this.input.keys[e.code] = true;
      if (e.code === 'KeyE' || e.code === 'KeyF') this.interact();
      if (e.code === 'Escape') this.pause(!this.paused);
    });
    addEventListener('keyup', (e) => { this.input.keys[e.code] = false; });
    addEventListener('blur', () => this.clearInput());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.clearInput(); if (this.inGame && !this.paused) this.pause(true); } });
  }

  bindMenus() {
    const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const show = (id, on) => $(id).classList.toggle('on', on);
    const sv = store.get();
    if (sv && sv.night > 1 && sv.night <= 6) { $('btn-cont').hidden = false; $('cont-pr').textContent = 'Malam ' + sv.night; }
    const got = this.endingsGot(); $('end-pr').textContent = got.length + '/' + ENDINGS.length;
    $('btn-end').onclick = () => {
      const g = this.endingsGot();
      $('end-list').innerHTML = ENDINGS.map((e, i) => g.includes(e.id)
        ? `<li class="got"><b>${ROMAN[i]}</b><div><h3>${e.title}</h3><p>${e.desc}</p></div></li>`
        : `<li><b>${ROMAN[i]}</b><div><h3>? ? ?</h3><p>Petunjuk: ${e.hint}</p></div></li>`).join('');
      show('endings', true);
    };
    $('btn-new').onclick = () => { this.audio.unlock(); this.state = { night: 1, ate: [false, false, false, false, false], money: 0, clues: [], flags: {} }; this.startNight(0); };
    $('btn-cont').onclick = () => { this.audio.unlock(); const s = store.get(); this.state = { night: s.night, ate: s.ate, money: s.money || 0, clues: s.clues || [], flags: s.flags || {} }; this.startNight(s.night); };
    $('btn-how').onclick = () => show('how', true);
    let setFrom = 'title';
    $('btn-set').onclick = () => { setFrom = 'title'; show('settings', true); };
    $('btn-set2').onclick = () => { setFrom = 'pause'; show('pause', false); show('settings', true); };
    document.querySelectorAll('.back').forEach(b => b.onclick = () => { show('how', false); show('settings', false); show('endings', false); if (setFrom === 'pause' && this.paused) show('pause', true); });
    const sens = $('set-sens'), res = $('set-q'), voice = $('set-voice'), big = $('set-big'), fx = $('set-fx');
    sens.value = settings.sens; res.value = settings.quality; voice.checked = settings.voice; big.checked = settings.big; fx.checked = settings.fx;
    const apply = () => {
      settings.sens = +sens.value; settings.quality = res.value; settings.voice = voice.checked; settings.big = big.checked; settings.fx = fx.checked;
      this.audio.voiceOn = settings.voice; document.body.classList.toggle('big', settings.big); document.body.classList.toggle('nofx', !settings.fx);
      this.resize(); saveSettings();
    };
    [sens, res, voice, big, fx].forEach(el => el.addEventListener('change', apply)); apply();
    $('btn-pause').onclick = () => this.pause(true);
    $('btn-resume').onclick = () => this.pause(false);
    $('btn-restart').onclick = () => { this.pause(false); this.startNight(this.state.night); };
    $('btn-menu').onclick = () => { location.reload(); };
    $('btn-end-menu').onclick = () => { location.reload(); };
    // death endings keep the save: try the same night again
    $('btn-end-retry').onclick = () => { $('ending').classList.remove('on'); const s = store.get(); if (s) $('btn-cont').onclick(); else location.reload(); };
  }
  pause(on) {
    if (!this.inGame) return;
    if (on) this.clearInput();
    this.paused = on; $('pause').classList.toggle('on', on);
    if (this.audio.ctx) on ? this.audio.ctx.suspend() : this.audio.ctx.resume();
  }

  // ---------------- night flow ----------------
  resetNight() {
    for (const c of [...this.customers]) this.removeCustomer(c);
    this.listeners = {}; this.waiters = []; this.tickets = []; this.ui.tickets([]); this.talkQ = null;
    this.cook.reset(); this.cook.markChance = 0; this.cook.forceMark = null; this.cook.decay = 0.025; this.cook.served = 0;
    this.hideFigure(); this.showSkins(false); this.setDoor(false); this.setFreezer(false);
    this.W.refs.jacket.visible = false; this.W.refs.mouthCol.on = true;
    this.doorLabel = this.freezerLabel = this.motorLabel = this.coolerLabel = this.coolerAct = null; this.ledgerOn = false; this.coolerLocked = false;
    this.fx.setRain(false); this.audio.set(this.audio.rainGain, 0); this.audio.set(this.audio.drone, 0);
    this.blackout = false; this.flickerT = 0; this.torch(false); this.runSpeed = 0; this.figureNear = 0;
    this.hideFigure(); this.ghostRig.g.visible = false; this.scares.behindArm = null; this.scares.peri = null;
    this.fear = 0; this.lampOn = false; this.pressure = 1; this.lampDecay = 0.03; this.pocong.visible = false; this.pocongMove = false;
    this.W.refs.kunti.g.visible = false; this.W.refs.genderuwo.visible = false;
    this.setEnv('gang');
    this.darmoAt(-2.4, 6.4, Math.PI, 'stand'); this.darmoTalk = false;
    this.teleport(-1.2, 1.55, 0, -0.25); this.p.lock = false;
    this.ui.objective(''); this.ui.prompt('');
  }
  async startNight(n) {
    $('title').classList.remove('on'); $('ending').classList.remove('on');
    this.runId = (this.runId || 0) + 1; const id = this.runId;
    this.inGame = true; this.paused = false;
    this.ui.hideDlg(); $('choices').classList.add('off'); $('phone').classList.add('off');
    this.audio.stopVoice();
    try { await runNight(this, n, () => id === this.runId); }
    catch (e) { if (e !== 'abort') console.error(e); }
  }

  // ---------------- frame ----------------
  frame() {
    const now = performance.now(); let dt = Math.min(0.05, (now - this.last) / 1000) * (this.timeScale || 1); this.last = now;
    if (this.paused) dt = 0;
    this.time += dt;
    this.step(dt);
    this.scares.update(dt);
    const u = this.post.mFinal.uniforms;
    // depth of field: focus on who is talking, otherwise everything sharp
    const lt = this.lookTarget;
    if (lt && settings.quality === 'high') {
      const tp = lt.isVector3 ? lt : lt.getWorldPosition(new THREE.Vector3());
      u.focus.value = tp.distanceTo(this.camera.getWorldPosition(new THREE.Vector3()));
      u.dof.value = Math.min(0.75, u.dof.value + dt * 2);
    } else u.dof.value = Math.max(0, u.dof.value - dt * 2);
    this.post.ao = settings.quality === 'high' && this.dynScale > 0.7;
    // moonlight shadows follow the player (high quality only)
    this.moon.castShadow = settings.quality === 'high';
    if (this.moon.castShadow) { const px = this.inGame ? this.p.x : 0, pz = this.inGame ? this.p.z : -4; this.moon.position.set(px - 14, 26, pz - 8); this.moon.target.position.set(px, 0, pz); }
    u.fear.value = Math.max(0, this.shake) + (this.fear || 0);
    u.grain.value = settings.fx ? 0.06 : 0.02; u.ca.value = settings.fx ? 0.0025 : 0;
    this.post.render(this.scene, this.camera, this.time);
    // keep frame time near 60 fps by scaling resolution
    const ft = performance.now() - now; this.ftAvg = this.ftAvg * 0.95 + (now - (this._prevNow || now)) * 0.05; this._prevNow = now;
    if ((this._dynT = (this._dynT || 0) + 1) % 90 === 0) {
      const old = this.dynScale;
      if (this.ftAvg > 24 && this.dynScale > 0.55) this.dynScale -= 0.1; else if (this.ftAvg < 17 && this.dynScale < 1) this.dynScale += 0.05;
      if (old !== this.dynScale) this.resize();
    }
  }
  step(dt) {
    const p = this.p, cam = this.camera, R = this.W.refs;
    if (!this.inGame) {
      // title: cinematic shots that cut every 9 s
      const SH = [
        [[-0.3, 1.45, -6.5], [0.2, 1.35, -4.2], [-0.8, 1.1, 2.0]],       // walk up the alley to the tent
        [[-2.3, 1.45, 1.6], [-2.0, 1.4, 1.2], [-1.6, 1.0, 0.5]],        // over the grill, smoke & embers
        [[1.6, 1.25, 4.6], [1.2, 1.3, 4.0], [0.3, 1.4, -16]],           // from the tables, out to the dark alley
        [[0.9, 1.7, -1.5], [0.6, 1.6, -2.2], [-2.6, 1.3, 7.6]],         // toward the storeroom door
      ];
      const T = this.time, n = Math.floor(T / 9) % SH.length, f = (T % 9) / 9, sh = SH[n];
      const e = f * f * (3 - 2 * f);
      cam.position.set(sh[0][0] + (sh[1][0] - sh[0][0]) * e, sh[0][1] + (sh[1][1] - sh[0][1]) * e, sh[0][2] + (sh[1][2] - sh[0][2]) * e);
      cam.lookAt(sh[2][0], sh[2][1], sh[2][2]);
      if (n !== this._shot) { this._shot = n; this.ui.fade(1, 10); setTimeout(() => !this.inGame && this.ui.fade(0, 900), 60);
        // the figure only shows up in the alley shot, and not every time
        if (n === 2 && Math.random() < 0.6) this.showFigure(new THREE.Vector3(0.4, 0, -13), 0); else if (this.figure.on && !this.inGame) { this.figure.on = false; this.figure.rig.g.visible = false; }
        if (!this.darmoTitle) { this.darmoTitle = true; this.darmoAt(-0.25, 1.95, -Math.PI * 0.6); }
      }
      if (Math.random() < 0.02) this.fx.smoke && this.fx.smoke(new THREE.Vector3(-1.65 + (Math.random() - 0.5) * 0.6, 1.15, 0.5));
    } else {
      // movement
      let mx = this.input.mx, mz = this.input.mz; const k = this.input.keys;
      if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1;
      const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
      if (!p.lock && !this.ui.busy && ml > 0.05) {
        const sp = (this.runSpeed || 2.1) * dt, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
        const vx = (mx * c + mz * s) * sp, vz = (-mx * s + mz * c) * sp;
        this.moveCollide(vx, 0); this.moveCollide(0, vz);
        p.bob += dt * 9 * Math.min(1, ml);
        if (Math.sin(p.bob) < -0.98 && !this._stepped) { this._stepped = true; this.audio.step(this.fx.rain.visible && p.z < -0.2); } else if (Math.sin(p.bob) > 0) this._stepped = false;
      }
      if (this.lookTarget) {
        const tp = this.lookTarget.isVector3 ? this.lookTarget : this.lookTarget.getWorldPosition(new THREE.Vector3());
        const dx = tp.x - cam.position.x, dy = tp.y - cam.position.y, dz = tp.z - cam.position.z;
        const ty = Math.atan2(-dx, -dz), tpch = Math.atan2(dy, Math.hypot(dx, dz));
        let d = ty - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        p.yaw += d * Math.min(1, dt * 4); p.pitch += (tpch - p.pitch) * Math.min(1, dt * 4);
      }
      const bob = settings.fx ? Math.sin(p.bob) * 0.03 : 0;
      cam.position.set(p.x, p.eye + bob, p.z);
      cam.rotation.set(p.pitch, p.yaw, 0);
      if (this.shake > 0) { this.shake -= dt; if (settings.fx) { cam.position.x += (Math.random() - 0.5) * this.shake * 0.1; cam.position.y += (Math.random() - 0.5) * this.shake * 0.1; } }
      this.handRoot.position.y = Math.sin(p.bob * 0.5) * 0.008;
      this.cook.update(dt);
      this.updateNPCs(dt);
      if (dt > 0) this.emit('tick', dt);
      // interaction target
      this.target = this.findTarget();
      this.ui.prompt(this.target ? this.target.label : '');
      if (this.env === 'makam' && !this.blackout) this.torch(Math.hypot(p.x - 0.2, p.z - 3) > 4.5 || this.pressure < 0.3);
      // show heat when near grill
      this.ui.showHeat(Math.hypot(p.x + 1.4, p.z - 0.9) < 2.2);
      // waiters
      if (this.waiters.length) { const w = this.waiters; this.waiters = []; for (const x of w) { if (x.fn()) x.res(); else this.waiters.push(x); } }
    }
    // lights: flicker / blackout
    let bulbI = 1;
    if (this.env === 'makam') {
      if (this.inGame && this.lampOn) this.pressure = Math.max(0.08, this.pressure - dt * (this.lampDecay || 0.03));
      bulbI = 0.25 + this.pressure * 0.85 + Math.sin(this.time * 23) * 0.03;
      R.petGlass.material.color.setScalar(0.3 + this.pressure * 0.7);
    }
    if (this.flickerT > 0) { this.flickerT -= dt; if (Math.random() < 0.35) bulbI *= 0.05; }
    if (this.blackout) bulbI = 0;
    R.bulb.intensity = 4 * bulbI; this.bulbSpot.intensity = 14 * bulbI;
    R.bulbGlow.visible = bulbI > 0.3 && this.env === 'gang'; R.bulbMesh.material.color.setScalar(bulbI > 0.3 ? 1 : 0.15);
    R.bulbShaft.material.opacity = 0.05 * bulbI;
    if (this.env === 'makam') { for (const m of R.mist) { m.position.x += m.userData.v * dt; if (m.position.x > 4) m.position.x = -20; } }
    if (this.pocong.visible) hopPocong(this.pocong, dt, this.pocongMove ? 1 : 0);
    if (this.figure.on) twitch(this.figure.rig, this.time, 1);
    // storeroom bulb: on only while its door is open, sputters
    R.gLight.intensity = this.doorOpen && !this.blackout ? (Math.random() < 0.04 ? 0.4 : 3.2) : 0;
    R.gBulb.material.color.setScalar(R.gLight.intensity > 1 ? 1 : 0.3);
    R.street.intensity = this.blackout ? 0 : (6 + Math.sin(this.time * 31) * (Math.random() < 0.02 ? 5 : 0.2));
    R.streetGlow.visible = !this.blackout;
    const sh = this.env === 'makam' ? R.makamShaft : R.streetShaft; sh.visible = !this.blackout && R.street.intensity > 3;
    // passing headlights on the main road
    const hl = R.headlight; const ht = (this.time % 23) / 23;
    if (!this.blackout && ht < 0.12) { hl.material.opacity = Math.sin(ht / 0.12 * Math.PI) * 0.8; hl.position.x = -14 + ht / 0.12 * 28; } else hl.material.opacity = 0;
    // figure: vanishes when approached
    if (this.figure.on && this.inGame) {
      const f = this.figure.rig.g.position; if (Math.hypot(p.x - f.x, p.z - f.z) < (this.figureNear || 5)) { this.hideFigure(); this.audio.whisper(1); this.emit('figureGone'); }
    }
    // cat looks at the cooler, tail sways
    if (R.cat.visible) R.cat.children[R.cat.children.length - 1].rotation.z = 0.7 + Math.sin(this.time * 2) * 0.3;
    this.fx.update(dt, this.time, p);
  }
  moveCollide(vx, vz) {
    const p = this.p, r = 0.26;
    p.x += vx; p.z += vz;
    for (const c of this.W.colliders) {
      if (!c.on) continue;
      if (p.x + r > c.minx && p.x - r < c.maxx && p.z + r > c.minz && p.z - r < c.maxz) {
        if (vx > 0) p.x = c.minx - r; else if (vx < 0) p.x = c.maxx + r;
        if (vz > 0) p.z = c.minz - r; else if (vz < 0) p.z = c.maxz + r;
      }
    }
  }
}

// ---------- boot ----------
const loadingEl = $('loading');
preloadAssets((done, total) => {
  if (loadingEl) loadingEl.textContent = `Memuat aset 3D (${done}/${total})…`;
}).then(() => {
  const game = new Game();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (loadingEl) loadingEl.textContent = 'Siap.'; });
});
