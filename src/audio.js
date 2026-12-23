// Procedural WebAudio: night ambience, rain, charcoal sizzle, stingers, voice clips.
export class Audio {
  constructor() { this.ctx = null; this.buf = new Map(); this.voiceOn = true; this.voiceSrc = null; }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    // reverb
    this.verb = c.createConvolver(); this.verb.buffer = this._impulse(2.4, 2.6);
    this.verbIn = c.createGain(); this.verbIn.gain.value = 0.25; this.verbIn.connect(this.verb); this.verb.connect(this.master);
    this.noiseBuf = this._noise(3);
    // beds
    this.ambGain = this._loopNoise(300, 'lowpass', 0.05);           // distant city hum
    this.rainGain = this._loopNoise(2500, 'highpass', 0);           // rain
    this.sizzle = this._loopNoise(4200, 'bandpass', 0, 2.5);        // charcoal sizzle
    this.radioBed = this._loopNoise(1800, 'bandpass', 0, 1.2);      // radio static
    this.drone = this._drone();
    this._crickets();
    // resume when iOS suspends (tab switch / interruption)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && c.state !== 'running') c.resume(); });
  }

  _noise(sec) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  _impulse(sec, decay) {
    const c = this.ctx, len = c.sampleRate * sec, b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  _loopNoise(freq, type, gain, q = 0.7) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
    return g;
  }
  _drone() {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    for (const fr of [55, 55.7, 82.4, 110.9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); }
    f.connect(g); g.connect(this.master); g.connect(this.verbIn);
    return g;
  }
  _crickets() {
    const c = this.ctx;
    this.cricketGain = c.createGain(); this.cricketGain.gain.value = 0.035; this.cricketGain.connect(this.master);
    const chirp = () => {
      if (!this.ctx) return;
      const t = c.currentTime;
      for (let i = 0; i < 3; i++) {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = 4300 + Math.random() * 400; o.type = 'sine';
        g.gain.setValueAtTime(0, t + i * 0.07); g.gain.linearRampToValueAtTime(1, t + i * 0.07 + 0.01); g.gain.linearRampToValueAtTime(0, t + i * 0.07 + 0.05);
        o.connect(g); g.connect(this.cricketGain); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.06);
      }
      setTimeout(chirp, 500 + Math.random() * 1400);
    };
    chirp();
  }
  set(gainNode, v, time = 0.4) { if (!this.ctx || !gainNode) return; gainNode.gain.setTargetAtTime(v, this.ctx.currentTime, time); }

  // one-shot noise burst
  burst({ freq = 1000, type = 'bandpass', q = 1, dur = 0.2, vol = 0.3, attack = 0.005, verb = 0, sweep }) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verbIn); }
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  tone({ freq = 440, type = 'sine', dur = 0.3, vol = 0.2, to, verb = 0.3, delay = 0 }) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verbIn);
    o.start(t); o.stop(t + dur + 0.05);
  }
  step(wet) { this.burst({ freq: wet ? 900 : 380, q: 0.8, dur: 0.09, vol: wet ? 0.12 : 0.08 }); }
  fan() { this.burst({ freq: 600, type: 'lowpass', dur: 0.35, vol: 0.25, attack: 0.08, sweep: 2000 }); }
  pick() { this.tone({ freq: 660, type: 'triangle', dur: 0.08, vol: 0.06, verb: 0.05 }); }
  place() { this.burst({ freq: 2400, q: 3, dur: 0.06, vol: 0.12 }); this.tone({ freq: 300, dur: 0.06, vol: 0.05 }); }
  plate() { this.tone({ freq: 1800, type: 'sine', dur: 0.25, vol: 0.06, verb: 0.2 }); this.tone({ freq: 2500, dur: 0.15, vol: 0.04 }); }
  coin() { this.tone({ freq: 1300, type: 'square', dur: 0.08, vol: 0.04 }); this.tone({ freq: 1950, type: 'square', dur: 0.12, vol: 0.04, delay: 0.08 }); }
  door() { this.tone({ freq: 180, type: 'sawtooth', dur: 0.9, vol: 0.05, to: 120, verb: 0.4 }); this.tone({ freq: 240, type: 'sawtooth', dur: 0.6, vol: 0.03, to: 330, verb: 0.4, delay: 0.2 }); }
  thunder() { this.burst({ freq: 120, type: 'lowpass', dur: 3.5, vol: 0.6, attack: 0.05, verb: 0.6 }); }
  chew() { for (let i = 0; i < 4; i++) setTimeout(() => this.burst({ freq: 500, q: 2, dur: 0.12, vol: 0.18 }), i * 330); }
  heartbeat(n = 4) { for (let i = 0; i < n; i++) { this.tone({ freq: 60, dur: 0.18, vol: 0.4, verb: 0.05, delay: i * 0.8 }); this.tone({ freq: 52, dur: 0.18, vol: 0.3, verb: 0.05, delay: i * 0.8 + 0.22 }); } }
  sting(v = 1) {
    // dissonant cluster swell
    for (const f of [233, 247, 349, 370, 523]) this.tone({ freq: f, type: 'sawtooth', dur: 2.2, vol: 0.045 * v, verb: 0.6 });
    this.burst({ freq: 3000, q: 0.5, dur: 1.6, vol: 0.18 * v, attack: 0.5, verb: 0.5 });
  }
  scare() {
    this.burst({ freq: 1800, q: 0.4, dur: 1.2, vol: 0.9, attack: 0.002, verb: 0.4 });
    this.tone({ freq: 1400, type: 'sawtooth', dur: 1.0, vol: 0.25, to: 300, verb: 0.5 });
    this.tone({ freq: 70, type: 'square', dur: 0.8, vol: 0.4, to: 35 });
  }
  whisper(dur = 1.6) { this.burst({ freq: 3500, q: 6, dur, vol: 0.25, attack: 0.3, verb: 0.8, sweep: 2200 }); }
  scratch() { for (let i = 0; i < 6; i++) setTimeout(() => this.burst({ freq: 5200, q: 2, dur: 0.06, vol: 0.06 }), i * 90); }
  engine(ok) {
    if (ok) { this.tone({ freq: 60, type: 'sawtooth', dur: 2.5, vol: 0.25, to: 120, verb: 0.2 }); this.burst({ freq: 200, type: 'lowpass', dur: 2.5, vol: 0.3 }); }
    else { this.tone({ freq: 80, type: 'sawtooth', dur: 0.5, vol: 0.2, to: 40 }); this.burst({ freq: 300, type: 'lowpass', dur: 0.4, vol: 0.2 }); }
  }
  meow() { this.tone({ freq: 700, type: 'triangle', dur: 0.5, vol: 0.06, to: 500, verb: 0.3 }); }
  hiss() { this.burst({ freq: 4000, q: 0.6, dur: 0.9, vol: 0.15, attack: 0.05 }); }
  laugh() { for (let i = 0; i < 5; i++) this.tone({ freq: 140 - i * 6, type: 'sawtooth', dur: 0.16, vol: 0.06, verb: 0.6, delay: i * 0.2 }); }

  // ---- voice clips ----
  async load(url) {
    if (this.buf.has(url)) return this.buf.get(url);
    const p = fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej))).catch(() => null);
    this.buf.set(url, p);
    return p;
  }
  stopVoice() { try { this.voiceSrc?.stop(); } catch (e) { } this.voiceSrc = null; }
  // returns duration in seconds (0 if missing)
  async voice(url, fx) {
    if (!this.ctx || !this.voiceOn) return 0;
    const b = await this.load(url);
    if (!b) return 0;
    this.stopVoice();
    const c = this.ctx, s = c.createBufferSource(); s.buffer = b;
    let node = s;
    if (fx === 'radio') {
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 1.1; node.connect(f); node = f;
    } else if (fx === 'ghost') {
      s.playbackRate.value = 0.86;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; node.connect(f); node = f;
    }
    const g = c.createGain(); g.gain.value = fx === 'radio' ? 0.9 : 1.15;
    node.connect(g); g.connect(this.master);
    const v = c.createGain(); v.gain.value = fx === 'ghost' ? 0.9 : 0.1; g.connect(v); v.connect(this.verbIn);
    s.start();
    this.voiceSrc = s;
    return b.duration / s.playbackRate.value;
  }
}

// ---- sampled horror SFX (assets/sfx/*.mp3) with procedural fallbacks ----
Audio.prototype.sfx = async function (name, vol = 0.8, verb = 0.3) {
  if (!this.ctx) return false;
  const b = await this.load(`assets/sfx/${name}.mp3`);
  if (!b) return false;
  const c = this.ctx, s = c.createBufferSource(); s.buffer = b;
  const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(this.master);
  const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verbIn);
  s.start(); return true;
};
Audio.prototype.howl = async function () { if (!(await this.sfx('dog_howl', 0.5, 0.6))) this.tone({ freq: 600, type: 'sine', dur: 2.5, vol: 0.05, to: 420, verb: 0.9 }); };
Audio.prototype.gamelan = async function () { if (!(await this.sfx('gamelan', 0.35, 0.7))) [523, 587, 659, 523].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 1.6, vol: 0.04, verb: 0.9, delay: i * 0.7 })); };
Audio.prototype.bamboo = async function () { if (!(await this.sfx('bamboo', 0.5, 0.4))) this.burst({ freq: 300, q: 4, dur: 1.2, vol: 0.08, attack: 0.3 }); };
Audio.prototype.thump = async function () { if (!(await this.sfx('pocong_thump', 0.8, 0.3))) this.tone({ freq: 70, dur: 0.3, vol: 0.4 }); };
Audio.prototype.laugh2 = async function () { if (!(await this.sfx('kunti_laugh', 0.7, 0.8))) this.laugh(); };
Audio.prototype.incense = function () { this.sfx('wind', 0.5, 0.5); };
