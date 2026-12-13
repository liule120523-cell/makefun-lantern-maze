// Tiny WebAudio sound bank: every effect is synthesized, no audio files.
// The context is created on the first user gesture, as browsers require.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) this.ctx = new AudioCtor();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator note with a soft decay envelope. */
  tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  step() { this.tone(180 + Math.random() * 40, 0.05, { type: 'triangle', gain: 0.025 }); }
  coin() { this.tone(1320, 0.09, { gain: 0.08 }); this.tone(1760, 0.14, { gain: 0.07, delay: 0.06 }); }
  key() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', gain: 0.1, delay: i * 0.07 })); }
  trap() { this.tone(220, 0.22, { type: 'sawtooth', gain: 0.1, slideTo: 70 }); }
  flare() { this.tone(520, 0.4, { type: 'triangle', gain: 0.09, slideTo: 1560 }); }
  locked() { this.tone(160, 0.12, { type: 'square', gain: 0.05 }); this.tone(140, 0.16, { type: 'square', gain: 0.05, delay: 0.1 }); }
  levelClear() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', gain: 0.11, delay: i * 0.11 })); }
  win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', gain: 0.11, delay: i * 0.14 })); }
}
