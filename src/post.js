// Cinematic post chain (no addons): HDR MSAA scene + depth
//  → SSAO (half res, normals rebuilt from depth, bilateral blur)
//  → bloom (two mip levels) → depth of field (focus on what you look at / who talks)
//  → ACES, split-tone grade, chromatic aberration, lens dirt glow, vignette, grain, "fear" distortion.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DEPTH = `
uniform float cNear; uniform float cFar;
float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * cNear * cFar) / (cFar + cNear - z * (cFar - cNear)); }`;

const AO = `uniform sampler2D tDepth; uniform vec2 px; uniform mat4 projInv; uniform float radius; uniform float strength; uniform float time;
varying vec2 vUv;
${DEPTH}
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 p = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
void main(){
  float d0 = texture2D(tDepth, vUv).x;
  if (d0 >= 0.9999) { gl_FragColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  vec3 N = normalize(cross(dFdx(P), dFdy(P)));
  float ang = hash(vUv * 731.0) * 6.2831;
  float occ = 0.0;
  float rad = radius / max(0.4, -P.z);
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float a = ang + fi * 2.39996;
    float r = (fi + 0.5) / 12.0;
    vec2 off = vec2(cos(a), sin(a)) * r * r * rad;
    vec3 S = viewPos(vUv + off * vec2(px.y / px.x, 1.0));
    vec3 V = S - P;
    float dist = length(V);
    float o = max(0.0, dot(N, V / max(dist, 1e-4)) - 0.08);
    occ += o * smoothstep(1.6, 0.0, dist);
  }
  occ = 1.0 - clamp(occ / 12.0 * strength, 0.0, 0.85);
  gl_FragColor = vec4(vec3(occ), 1.0);
}`;

const AOBLUR = `uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 dir; varying vec2 vUv;
${DEPTH}
void main(){
  float dc = lin(texture2D(tDepth, vUv).x); float s = 0.0, w = 0.0;
  for (int i = -3; i <= 3; i++) {
    vec2 uv = vUv + dir * float(i);
    float d = lin(texture2D(tDepth, uv).x);
    float wt = exp(-abs(d - dc) * 4.0) * (1.0 - abs(float(i)) / 4.5);
    s += texture2D(tAO, uv).r * wt; w += wt;
  }
  gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0);
}`;

const BRIGHT = `uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv;
void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126,0.7152,0.0722));
  gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.8, l), 1.0); }`;

const DOWN = `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 vUv;
void main(){ vec3 s = texture2D(tDiffuse, vUv + px * vec2(-1.0,-1.0)).rgb + texture2D(tDiffuse, vUv + px * vec2(1.0,-1.0)).rgb
  + texture2D(tDiffuse, vUv + px * vec2(-1.0,1.0)).rgb + texture2D(tDiffuse, vUv + px * vec2(1.0,1.0)).rgb;
  gl_FragColor = vec4(s * 0.25, 1.0); }`;

const BLUR = `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227;
  s += texture2D(tDiffuse, vUv + dir * 1.384).rgb * 0.316; s += texture2D(tDiffuse, vUv - dir * 1.384).rgb * 0.316;
  s += texture2D(tDiffuse, vUv + dir * 3.230).rgb * 0.070; s += texture2D(tDiffuse, vUv - dir * 3.230).rgb * 0.070;
  gl_FragColor = vec4(s, 1.0); }`;

const FINAL = `uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tBloom2; uniform sampler2D tSoft; uniform sampler2D tAO; uniform sampler2D tDepth;
uniform float bloom; uniform float time; uniform float useAO; uniform float focus; uniform float dof; uniform vec2 px;
uniform float exposure; uniform float ca; uniform float grain; uniform float vig; uniform float fear; uniform vec3 tint; uniform float desat; uniform float flash;
varying vec2 vUv;
${DEPTH}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float tear = step(0.985, hash(vec2(floor(uv.y * 40.0), floor(time * 18.0)))) * fear;
  uv.x += tear * 0.03 + sin(uv.y * 30.0 + time * 9.0) * 0.0015 * fear;
  vec2 d = uv - 0.5; float r2 = dot(d, d);
  float k = ca * (0.4 + r2 * 2.0) + fear * 0.006 * (0.5 + 0.5 * sin(time * 37.0));
  vec3 c;
  c.r = texture2D(tScene, uv + d * k).r; c.g = texture2D(tScene, uv).g; c.b = texture2D(tScene, uv - d * k).b;
  float z = lin(texture2D(tDepth, uv).x);
  float coc = clamp(abs(z - focus) / (focus * 0.9 + 0.6) - 0.15, 0.0, 1.0) * dof;
  c = mix(c, texture2D(tSoft, uv).rgb, coc);
  if (useAO > 0.5) c *= mix(1.0, texture2D(tAO, uv).r, 0.95);
  vec3 b = texture2D(tBloom, uv).rgb + texture2D(tBloom2, uv).rgb * 1.4;
  c += b * bloom;
  c += b * bloom * 0.6 * smoothstep(0.1, 0.5, r2) * (0.5 + 0.5 * sin(uv.x * 23.0 + uv.y * 17.0) * sin(uv.y * 11.0 - uv.x * 7.0));
  c = aces(c * exposure);
  c = toSRGB(c);
  float l = dot(c, vec3(0.299,0.587,0.114));
  c = mix(c, vec3(l), desat);
  c = mix(c * tint, c, smoothstep(0.12, 0.7, l));
  c = mix(vec3(l) * vec3(0.9, 1.0, 1.05), c, 0.85 + 0.15 * smoothstep(0.0, 0.3, l));
  c *= 1.0 - smoothstep(0.22, 0.95, r2 * 2.3) * (vig + fear * 0.4);
  float g = hash(uv * vec2(1931.7, 1117.3) + fract(time * 7.13)) - 0.5;
  c += g * grain * (1.2 - l);
  c = mix(c, c * vec3(1.25, 0.55, 0.5), fear * 0.4);
  c = mix(c, vec3(1.0, 0.95, 0.9), flash);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    const hf = { type: THREE.HalfFloatType };
    this.depth = new THREE.DepthTexture(4, 4); this.depth.type = THREE.UnsignedIntType;
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples: 4, depthTexture: this.depth, depthBuffer: true });
    const mk = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: false, ...o });
    this.rtAO = mk({ type: THREE.UnsignedByteType }); this.rtAO2 = this.rtAO.clone();
    this.rtHalf = mk(); this.rtHalf2 = mk();
    this.rtA = mk(); this.rtB = mk(); this.rtC = mk(); this.rtD = mk();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const cn = { cNear: { value: 0.04 }, cFar: { value: 90 } }; this.cn = cn;
    const sm = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { ...cn, ...u }, depthTest: false, depthWrite: false });
    this.mAO = sm(AO, { tDepth: { value: this.depth }, px: { value: new THREE.Vector2() }, projInv: { value: new THREE.Matrix4() }, radius: { value: 0.09 }, strength: { value: 2.2 }, time: { value: 0 } });
    this.mAOBlur = sm(AOBLUR, { tAO: { value: null }, tDepth: { value: this.depth }, dir: { value: new THREE.Vector2() } });
    this.mBright = sm(BRIGHT, { tDiffuse: { value: null }, threshold: { value: 0.8 } });
    this.mDown = sm(DOWN, { tDiffuse: { value: null }, px: { value: new THREE.Vector2() } });
    this.mBlur = sm(BLUR, { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } });
    this.mFinal = sm(FINAL, {
      tScene: { value: null }, tBloom: { value: null }, tBloom2: { value: null }, tSoft: { value: null }, tAO: { value: null }, tDepth: { value: this.depth },
      bloom: { value: 0.85 }, time: { value: 0 }, exposure: { value: 1.55 }, useAO: { value: 1 }, focus: { value: 2 }, dof: { value: 0 }, px: { value: new THREE.Vector2() },
      ca: { value: 0.0022 }, grain: { value: 0.07 }, vig: { value: 0.8 }, fear: { value: 0 }, tint: { value: new THREE.Vector3(0.78, 0.92, 1.12) }, desat: { value: 0.2 }, flash: { value: 0 },
    });
    this.enabled = true; this.ao = true;
  }
  setSize(w, h) {
    this.w = w; this.h = h;
    this.rtScene.setSize(w, h);
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    this.rtAO.setSize(hw, hh); this.rtAO2.setSize(hw, hh); this.rtHalf.setSize(hw, hh); this.rtHalf2.setSize(hw, hh);
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
    this.rtA.setSize(bw, bh); this.rtB.setSize(bw, bh);
    this.rtC.setSize(Math.max(1, bw >> 2), Math.max(1, bh >> 2)); this.rtD.setSize(Math.max(1, bw >> 2), Math.max(1, bh >> 2));
    this.hw = hw; this.hh = hh; this.bw = bw; this.bh = bh;
    this.mAO.uniforms.px.value.set(1 / hw, 1 / hh);
    this.mFinal.uniforms.px.value.set(1 / w, 1 / h);
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  blur(src, tmp, w, h, s = 1) {
    this.mBlur.uniforms.tDiffuse.value = src.texture; this.mBlur.uniforms.dir.value.set(s / w, 0); this.pass(this.mBlur, tmp);
    this.mBlur.uniforms.tDiffuse.value = tmp.texture; this.mBlur.uniforms.dir.value.set(0, s / h); this.pass(this.mBlur, src);
  }
  render(scene, camera, t) {
    const r = this.r;
    if (!this.enabled) { r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3; r.render(scene, camera); return; }
    r.toneMapping = THREE.NoToneMapping;
    this.cn.cNear.value = camera.near; this.cn.cFar.value = camera.far;
    r.setRenderTarget(this.rtScene); r.render(scene, camera);
    const u = this.mFinal.uniforms;
    if (this.ao) {
      this.mAO.uniforms.projInv.value.copy(camera.projectionMatrixInverse); this.mAO.uniforms.time.value = t;
      this.pass(this.mAO, this.rtAO);
      this.mAOBlur.uniforms.tAO.value = this.rtAO.texture; this.mAOBlur.uniforms.dir.value.set(1 / this.hw, 0); this.pass(this.mAOBlur, this.rtAO2);
      this.mAOBlur.uniforms.tAO.value = this.rtAO2.texture; this.mAOBlur.uniforms.dir.value.set(0, 1 / this.hh); this.pass(this.mAOBlur, this.rtAO);
    }
    u.useAO.value = this.ao ? 1 : 0;
    if (u.dof.value > 0.01) {
      this.mDown.uniforms.tDiffuse.value = this.rtScene.texture; this.mDown.uniforms.px.value.set(0.5 / this.w, 0.5 / this.h); this.pass(this.mDown, this.rtHalf);
      this.blur(this.rtHalf, this.rtHalf2, this.hw, this.hh, 1.5);
    }
    this.mBright.uniforms.tDiffuse.value = this.rtScene.texture; this.pass(this.mBright, this.rtA);
    this.blur(this.rtA, this.rtB, this.bw, this.bh, 1); this.blur(this.rtA, this.rtB, this.bw, this.bh, 2);
    this.mDown.uniforms.tDiffuse.value = this.rtA.texture; this.mDown.uniforms.px.value.set(1 / this.bw, 1 / this.bh); this.pass(this.mDown, this.rtC);
    const cw = this.rtC.width, ch = this.rtC.height; this.blur(this.rtC, this.rtD, cw, ch, 1); this.blur(this.rtC, this.rtD, cw, ch, 2);
    u.tScene.value = this.rtScene.texture; u.tBloom.value = this.rtA.texture; u.tBloom2.value = this.rtC.texture; u.tSoft.value = this.rtHalf.texture; u.tAO.value = this.rtAO.texture; u.time.value = t;
    this.pass(this.mFinal, null);
  }
}
