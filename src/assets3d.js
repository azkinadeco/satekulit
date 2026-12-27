// Loader & adapter for curated GLB assets from asia-3d-assets (Microsoft Rocketbox + Indonesian props/buildings).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const MANIFEST = {
  // Characters
  javanese_man: 'assets/models/chars/javanese_man.glb',
  melayu_man: 'assets/models/chars/melayu_man.glb',
  tax_officer: 'assets/models/chars/tax_officer.glb',
  civil_servant_man: 'assets/models/chars/civil_servant_man.glb',
  shopkeeper: 'assets/models/chars/shopkeeper.glb',
  freya: 'assets/models/chars/freya.glb',
  doctor: 'assets/models/chars/doctor.glb',
  civil_servant_woman: 'assets/models/chars/civil_servant_woman.glb',
  ojol_rider: 'assets/models/chars/ojol_rider.glb',
  ojol_rider_no_jacket: 'assets/models/chars/ojol_rider_no_jacket.glb',
  villager_man: 'assets/models/chars/villager_man.glb',
  javanese_woman: 'assets/models/chars/javanese_woman.glb',
  villager_woman: 'assets/models/chars/villager_woman.glb',
  farmer: 'assets/models/chars/farmer.glb',
  police_officer: 'assets/models/chars/police_officer.glb',
  // Buildings
  colonial_corner_building: 'assets/models/buildings/colonial_corner_building.glb',
  colonial_house: 'assets/models/buildings/colonial_house.glb',
  colonial_long_block: 'assets/models/buildings/colonial_long_block.glb',
  kampung_house: 'assets/models/buildings/kampung_house.glb',
  guard_post: 'assets/models/buildings/guard_post.glb',
  // Props & Vehicles
  angkot: 'assets/models/props/angkot.glb',
  underbone_motorcycle: 'assets/models/props/underbone_motorcycle.glb',
  becak: 'assets/models/props/becak.glb',
  utility_pole: 'assets/models/props/utility_pole.glb',
  wooden_table: 'assets/models/props/wooden_table.glb',
  plastic_stool: 'assets/models/props/plastic_stool.glb',
  standing_mirror: 'assets/models/props/standing_mirror.glb',
  goods_sack: 'assets/models/props/goods_sack.glb',
  wooden_crate: 'assets/models/props/wooden_crate.glb',
  ojol_helmet: 'assets/models/props/ojol_helmet.glb',
  ojol_jacket_bomber: 'assets/models/props/ojol_jacket_bomber.glb',
  chili_sauce: 'assets/models/props/chili_sauce.glb',
  water_gallon: 'assets/models/props/water_gallon.glb',
  gas_cylinder: 'assets/models/props/gas_cylinder.glb',
  iced_tea_glass: 'assets/models/props/iced_tea_glass.glb',
  hair_long_straight: 'assets/models/props/hair_long_straight.glb',
  // Nature
  bamboo_clump: 'assets/models/nature/bamboo_clump.glb',
  banana_plant: 'assets/models/nature/banana_plant.glb',
  potted_plant: 'assets/models/nature/potted_plant.glb',
  grass_clump: 'assets/models/nature/grass_clump.glb',
  boulders: 'assets/models/nature/boulders.glb',
  rain_tree: 'assets/models/nature/rain_tree.glb',
};

const CACHE = new Map();
const INFLIGHT = new Map();
const loader = new GLTFLoader();
const isMob = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

const BOOT_DESKTOP = [
  'javanese_man', 'ojol_rider', 'wooden_table', 'plastic_stool', 'potted_plant', 'chili_sauce',
  'water_gallon', 'gas_cylinder', 'iced_tea_glass',
  'utility_pole', 'underbone_motorcycle', 'becak', 'angkot', 'guard_post',
  'standing_mirror', 'goods_sack', 'wooden_crate', 'ojol_helmet', 'ojol_jacket_bomber',
  'colonial_long_block', 'colonial_corner_building', 'colonial_house',
  'bamboo_clump', 'banana_plant', 'grass_clump', 'boulders', 'rain_tree',
];
const BOOT_MOBILE = [
  'javanese_man', 'ojol_rider', 'wooden_table', 'plastic_stool', 'potted_plant', 'chili_sauce',
  'water_gallon', 'gas_cylinder', 'iced_tea_glass',
  'utility_pole', 'underbone_motorcycle', 'becak', 'angkot', 'guard_post',
  'standing_mirror', 'goods_sack', 'wooden_crate', 'ojol_helmet',
];

export async function ensureModel(key) {
  if (CACHE.has(key)) return CACHE.get(key);
  if (INFLIGHT.has(key)) return INFLIGHT.get(key);
  const url = MANIFEST[key];
  if (!url) return null;
  const p = loader.loadAsync(url).then(gltf => {
    CACHE.set(key, gltf);
    INFLIGHT.delete(key);
    return gltf;
  }).catch(e => {
    console.warn('[assets3d] Failed to load', key, url, e);
    INFLIGHT.delete(key);
    return null;
  });
  INFLIGHT.set(key, p);
  return p;
}

export async function ensureModels(keys, concurrency = 2) {
  const list = [...new Set(keys)].filter(k => MANIFEST[k] && !CACHE.has(k));
  for (let i = 0; i < list.length; i += concurrency) {
    await Promise.all(list.slice(i, i + concurrency).map(ensureModel));
  }
}

export async function preloadAssets(onProgress) {
  const keys = isMob ? BOOT_MOBILE : BOOT_DESKTOP;
  let done = 0;
  const CONCURRENCY = isMob ? 2 : 3;
  for (let i = 0; i < keys.length; i += CONCURRENCY) {
    const batch = keys.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(async (key) => {
      await ensureModel(key);
      done++;
      if (onProgress) onProgress(done, keys.length);
    }));
  }
}

export function hasModel(key) {
  return CACHE.has(key);
}

// Clones a cached GLB, tunes materials for night horror lighting, and optionally scales/aligns it.
export function cloneModel(key, opts = {}) {
  const gltf = CACHE.get(key);
  if (!gltf) return null;
  const isSkinned = gltf.animations?.length > 0 || key in {
    javanese_man: 1, melayu_man: 1, tax_officer: 1, civil_servant_man: 1, shopkeeper: 1, freya: 1, doctor: 1, civil_servant_woman: 1,
    ojol_rider: 1, ojol_rider_no_jacket: 1, villager_man: 1, javanese_woman: 1, villager_woman: 1, farmer: 1, police_officer: 1,
  };
  const model = isSkinned ? cloneSkinned(gltf.scene) : gltf.scene.clone(true);
  const env = opts.env ?? 0.35;
  const tint = opts.tint ? new THREE.Color(opts.tint) : null;
  const noShadowNames = new Set(['Eyebrows', 'Eyelashes', 'Eyes', 'Stockings', 'Mouth', 'Under']);
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = (opts.castShadow ?? true) && !noShadowNames.has(o.name);
    o.receiveShadow = opts.receiveShadow ?? true;
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const cloned = mats.map(m => {
        const cm = m.clone();
        if (cm.isMeshStandardMaterial) {
          cm.envMapIntensity = env;
          if (opts.roughness != null) cm.roughness = Math.max(cm.roughness, opts.roughness);
          if (opts.ghostMode === 'white_red_eyes') {
            cm.map = null;
            cm.color.set(0xf0f2f8);
            cm.roughness = 0.9;
            cm.emissive.set(0x222633);
            cm.emissiveIntensity = 0.35;
          } else if (opts.ghostMode === 'bloody') {
            cm.color.set(0x6e1010);
            cm.roughness = 0.32;
            cm.emissive.set(0x1f0202);
            cm.emissiveIntensity = 0.35;
          }
        }
        if (tint && cm.color && !opts.ghostMode) cm.color.multiply(tint);
        return cm;
      });
      o.material = Array.isArray(o.material) ? cloned : cloned[0];
    }
  });

  const wrap = new THREE.Group();
  wrap.add(model);

  // Measure and fit if requested
  if (opts.height || opts.fit || opts.scale || opts.ground) {
    wrap.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let sx = 1, sy = 1, sz = 1;
    if (opts.fit) {
      const [tw, th, td] = opts.fit;
      if (opts.stretch) {
        sx = tw / (size.x || 1); sy = th / (size.y || 1); sz = td / (size.z || 1);
      } else {
        const k = Math.min(
          tw ? tw / (size.x || 1) : Infinity,
          th ? th / (size.y || 1) : Infinity,
          td ? td / (size.z || 1) : Infinity
        );
        sx = sy = sz = Number.isFinite(k) ? k : 1;
      }
    } else if (opts.height) {
      const k = opts.height / (size.y || 1);
      sx = sy = sz = k;
    } else if (opts.scale) {
      sx = sy = sz = opts.scale;
    }

    model.scale.multiply(new THREE.Vector3(sx, sy, sz));
    wrap.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(model);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    if (opts.centerXZ !== false) {
      model.position.x -= c2.x;
      model.position.z -= c2.z;
    }
    if (opts.ground !== false) {
      model.position.y -= box2.min.y;
    }
  }
  return wrap;
}

// Creates a Rocketbox GLB character rig compatible with npc.js / main.js / story.js.
export function makeGLBHuman(charKey, o = {}) {
  const gltf = CACHE.get(charKey);
  if (!gltf) return null;
  const targetH = (o.height || 1.72) * (o.scale || 1);
  const g = new THREE.Group();
  const model = cloneModel(charKey, { height: targetH, env: o.env ?? 0.3, roughness: 0.65, tint: o.tint, ghostMode: o.ghostMode });
  if (!model) return null;
  g.add(model);

  const bones = {};
  model.traverse(n => {
    if (n.isBone) bones[n.name] = n;
    if (n.isMesh && o.hideMeshes?.includes(n.name)) n.visible = false;
  });

  if (o.hairGlb && hasModel(o.hairGlb) && bones.head) {
    const hair = cloneModel(o.hairGlb, { ground: false, centerXZ: false, env: 0.2, roughness: 0.45 });
    if (hair) {
      hair.traverse(m => {
        if (m.isMesh && m.material) {
          m.material.side = THREE.DoubleSide;
          m.material.alphaTest = 0.35;
        }
      });
      // Compensate for head bone world scale (e.g. cm-to-m scale on Rocketbox armature)
      model.updateMatrixWorld(true);
      const ws = new THREE.Vector3();
      bones.head.getWorldScale(ws);
      hair.scale.set(1 / (ws.x || 1), 1 / (ws.y || 1), 1 / (ws.z || 1));
      hair.position.set(0, 0.015 / (ws.y || 1), -0.01 / (ws.z || 1));
      bones.head.add(hair);
    }
  }

  // Attach glowing horror eyes directly onto eyeball bones for ghost variants
  if (o.ghostMode === 'white_red_eyes' || o.ghostMode === 'bloody') {
    const eyeCol = o.ghostMode === 'white_red_eyes' ? 0xff1515 : 0xffccaa;
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeCol });
    for (const eb of [bones['Bip01 LEye'], bones['Bip01 REye']]) {
      if (eb) {
        const em = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), eyeMat);
        em.position.set(0, 0.8, 0.8);
        eb.add(em);
      }
    }
  }

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of gltf.animations || []) {
    // Strip root-motion position tracks from walk/idle/talk so NPCs stay at rig.g.position;
    // keep position track on native 'sit' clips (e.g. freya) so pelvis lowers onto the bench.
    const inPlace = clip.clone();
    if (clip.name !== 'sit') {
      inPlace.tracks = inPlace.tracks.filter(tr => !tr.name.endsWith('.position'));
    }
    actions[clip.name] = mixer.clipAction(inPlace);
  }
  // Share mocap 'sit' clip from ojol_rider? No, Rocketbox uses applySit(); native 'sit' is for custom rigs like freya.
  if (actions.idle) actions.idle.play();

  // Safe bone fallback objects so code accessing rig.neck / rig.head / rig.arms never crashes
  const dummy = () => new THREE.Group();
  const headBone = bones.head || bones['DEF-spine.006'] || bones.neck_01 || dummy();
  const neckBone = bones.neck_01 || bones['DEF-spine.004'] || headBone;
  const pelvisBone = bones.pelvis || bones['DEF-spine'] || dummy();
  const torsoBone = bones.spine_02 || bones['DEF-spine.002'] || bones.spine_01 || dummy();

  const rig = {
    g,
    model,
    isGLB: true,
    charKey,
    nativeSit: !!o.nativeSit,
    bones,
    hips: pelvisBone,
    torso: torsoBone,
    neck: neckBone,
    head: headBone,
    arms: [
      { ap: bones.upperarm_l || dummy(), el: bones.lowerarm_l || dummy() },
      { ap: bones.upperarm_r || dummy(), el: bones.lowerarm_r || dummy() },
    ],
    legs: [
      { lp: bones.thigh_l || dummy(), knee: bones.calf_l || dummy() },
      { lp: bones.thigh_r || dummy(), knee: bones.calf_r || dummy() },
    ],
    mixer,
    actions,
    curAnim: actions.idle ? 'idle' : null,
    lookYaw: 0,
    t: Math.random() * 10,
    _lastT: null,
    _pelvisY: pelvisBone.position ? pelvisBone.position.y : 0,
  };

  const _up = new THREE.Vector3(0, 1, 0);
  const _right = new THREE.Vector3(1, 0, 0);
  const _fwd = new THREE.Vector3(0, 0, 1);
  const _invQ = new THREE.Quaternion();
  const _modQ = new THREE.Quaternion();
  const _localAxis = new THREE.Vector3();
  const _rotQ = new THREE.Quaternion();

  const rotCharAxis = (bone, charAxis, angle) => {
    if (!bone || !angle) return;
    model.updateWorldMatrix(true, false);
    model.getWorldQuaternion(_modQ);
    if (bone.parent) {
      bone.parent.updateWorldMatrix(true, false);
      bone.parent.getWorldQuaternion(_invQ).invert().multiply(_modQ);
      _localAxis.copy(charAxis).applyQuaternion(_invQ).normalize();
    } else {
      _localAxis.copy(charAxis).applyQuaternion(_modQ).normalize();
    }
    _rotQ.setFromAxisAngle(_localAxis, angle);
    bone.quaternion.premultiply(_rotQ);
  };

  rig.applyLook = () => {
    const nb = bones.neck_01 || bones['DEF-spine.004'];
    if (!rig.lookYaw || !nb) return;
    rotCharAxis(nb, _up, rig.lookYaw);
  };

  rig.applySit = (eating = false, t = 0) => {
    // Rotate thighs forward (+Z), shins down (-Y), and tuck arms naturally onto lap/table
    rotCharAxis(bones.thigh_l, _right, -1.48);
    rotCharAxis(bones.thigh_r, _right, -1.48);
    rotCharAxis(bones.calf_l, _right, 1.48);
    rotCharAxis(bones.calf_r, _right, 1.48);
    rotCharAxis(bones.upperarm_l, _right, -0.18);
    rotCharAxis(bones.upperarm_l, _fwd, -0.12);
    rotCharAxis(bones.lowerarm_l, _right, -0.78);
    rotCharAxis(bones.lowerarm_l, _up, 0.22);
    const e = eating ? Math.max(0, Math.sin(t * 3)) : 0;
    rotCharAxis(bones.upperarm_r, _right, -0.18 - e * 0.25);
    rotCharAxis(bones.upperarm_r, _fwd, 0.12);
    rotCharAxis(bones.lowerarm_r, _right, -0.78 - e * 0.35);
    rotCharAxis(bones.lowerarm_r, _up, -0.22);
  };

  rig.play = (name, speed = 1) => {
    const next = actions[name] || actions.idle;
    if (!next) return;
    next.timeScale = speed;
    if (rig.curAnim === name) return;
    const prev = actions[rig.curAnim];
    if (prev && prev !== next) prev.fadeOut(0.2);
    next.reset().fadeIn(0.2).play();
    rig.curAnim = name;
  };

  g.userData.rig = rig;
  return rig;
}

const WARMED = new Set();
export function warmupModels(keys, renderer, scene, camera) {
  if (!renderer || !scene || !camera) return;
  const added = [];
  for (const k of keys) {
    if (WARMED.has(k) || !CACHE.has(k)) continue;
    WARMED.add(k);
    const m = cloneModel(k, { height: 1.6 });
    if (m) {
      m.position.set(0, -40, 0);
      m.frustumCulled = false;
      m.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
      scene.add(m);
      added.push(m);
    }
  }
  if (added.length) {
    renderer.compile(scene, camera);
    for (const m of added) scene.remove(m);
  }
}
