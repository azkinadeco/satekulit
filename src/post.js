// Small post-processing chain: HDR scene → bloom (quarter res) → ACES, colour grade,
// chromatic aberration, vignette, film grain. No external addons.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BRIGHT = `uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv;
void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126,0.7152,0.0722));
  gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.6, l), 1.0); }`;

const BLUR = `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227;
  s += texture2D(tDiffuse, vUv + dir * 1.384).rgb * 0.316; s += texture2D(tDiffuse, vUv - dir * 1.384).rgb * 0.316;
  s += texture2D(tDiffuse, vUv + dir * 3.230).rgb * 0.070; s += texture2D(tDiffuse, vUv - dir * 3.230).rgb * 0.070;
  gl_FragColor = vec4(s, 1.0); }`;

const FINAL = `uniform sampler2D tScene; uniform sampler2D tBloom; uniform float bloom; uniform float time;
uniform float exposure; uniform float ca; uniform float grain; uniform float vig; uniform float fear; uniform vec3 tint; uniform float desat;
varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv; vec2 d = uv - 0.5; float r2 = dot(d, d);
  float k = ca * (0.4 + r2 * 2.0) + fear * 0.004 * sin(time * 40.0);
  vec3 c;
  c.r = texture2D(tScene, uv + d * k).r; c.g = texture2D(tScene, uv).g; c.b = texture2D(tScene, uv - d * k).b;
  c += texture2D(tBloom, uv).rgb * bloom;
  c = aces(c * exposure);
  c = toSRGB(c);
  float l = dot(c, vec3(0.299,0.587,0.114));
  c = mix(c, vec3(l), desat);
  // split tone: cold shadows, sodium highlights
  c = mix(c * tint, c, smoothstep(0.15, 0.7, l));
  c *= 1.0 - smoothstep(0.25, 0.95, r2 * 2.2) * vig;
  c += (hash(uv * vec2(1931.7, 1117.3) + fract(time)) - 0.5) * grain;
  c = mix(c, c * vec3(1.15, 0.6, 0.55), fear * 0.35);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    const hf = { type: THREE.HalfFloatType, depthBuffer: true };
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples: 4 });
    this.rtA = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.rtB = this.rtA.clone();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const sm = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
    this.mBright = sm(BRIGHT, { tDiffuse: { value: null }, threshold: { value: 0.75 } });
    this.mBlur = sm(BLUR, { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } });
    this.mFinal = sm(FINAL, {
      tScene: { value: null }, tBloom: { value: null }, bloom: { value: 0.9 }, time: { value: 0 }, exposure: { value: 1.55 },
      ca: { value: 0.0025 }, grain: { value: 0.06 }, vig: { value: 0.75 }, fear: { value: 0 }, tint: { value: new THREE.Vector3(0.78, 0.92, 1.12) }, desat: { value: 0.18 },
    });
    this.enabled = true;
  }
  setSize(w, h) {
    this.w = w; this.h = h;
    this.rtScene.setSize(w, h);
    const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
    this.rtA.setSize(bw, bh); this.rtB.setSize(bw, bh);
    this.bw = bw; this.bh = bh;
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera, t) {
    const r = this.r;
    if (!this.enabled) { r.setRenderTarget(null); r.toneMapping = THREE.ACESFilmicToneMapping; r.render(scene, camera); return; }
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.rtScene); r.render(scene, camera);
    this.mBright.uniforms.tDiffuse.value = this.rtScene.texture; this.pass(this.mBright, this.rtA);
    for (let i = 0; i < 2; i++) {
      this.mBlur.uniforms.tDiffuse.value = this.rtA.texture; this.mBlur.uniforms.dir.value.set((1 + i) / this.bw, 0); this.pass(this.mBlur, this.rtB);
      this.mBlur.uniforms.tDiffuse.value = this.rtB.texture; this.mBlur.uniforms.dir.value.set(0, (1 + i) / this.bh); this.pass(this.mBlur, this.rtA);
    }
    const u = this.mFinal.uniforms;
    u.tScene.value = this.rtScene.texture; u.tBloom.value = this.rtA.texture; u.time.value = t;
    this.pass(this.mFinal, null);
  }
}
