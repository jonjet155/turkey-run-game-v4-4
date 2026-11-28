// THE TURKEY HEIST — all sound is synthesized with WebAudio. No audio files.
const AudioBox = {
  ctx: null,
  muted: false,
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* silent */ }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, vol, when, slideTo) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },
  gobble() { // Gus's two-note gobble
    this.tone(420, 0.09, "square", 0.12, 0, 300);
    this.tone(340, 0.12, "square", 0.12, 0.1, 220);
  },
  jump() { this.tone(300, 0.22, "sine", 0.16, 0, 640); },
  corn() { this.tone(880, 0.1, "triangle", 0.2); this.tone(1320, 0.14, "triangle", 0.16, 0.08); },
  hide() { this.tone(180, 0.25, "sine", 0.1, 0, 120); },
  shield() { this.tone(520, 0.12, "triangle", 0.18); this.tone(780, 0.16, "triangle", 0.18, 0.1); },
  alarm() { // farmer spots Gus: two-tone "!"
    this.tone(660, 0.14, "square", 0.14);
    this.tone(880, 0.2, "square", 0.14, 0.15);
  },
  hurt() { this.tone(220, 0.3, "sawtooth", 0.16, 0, 90); },
  caught() { this.tone(392, 0.25, "sawtooth", 0.16, 0, 196); this.tone(196, 0.6, "sawtooth", 0.16, 0.25, 98); },
  escaped() { // little fanfare
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.18, i * 0.13));
  },
};
