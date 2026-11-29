// Tiny WebAudio synth: every sound is an oscillator sweep or filtered noise.
export class Synth {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freqA, freqB, dur, type = 'sine', gain = 0.12) {
    if (this.muted || !this.ensure()) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freqA, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  noise(dur = 0.18, gain = 0.16) {
    if (this.muted || !this.ensure()) return;
    const len = Math.floor(this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = buf; g.gain.value = gain; src.connect(g).connect(this.ctx.destination); src.start();
  }
  launch() { this.tone(180, 720, 0.35, 'sawtooth', 0.08); this.noise(0.25, 0.1); }
  hit() { this.noise(0.14, 0.14); this.tone(140, 55, 0.16, 'triangle', 0.1); }
  attach() { this.tone(520, 880, 0.12, 'sine', 0.1); }
  place() { this.tone(300, 460, 0.1, 'sine', 0.09); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.22, 'sine', 0.1), i * 110)); }
}
