// Suara synth WebAudio — tanpa file audio, tanpa network.
// Setiap aksi punya bunyi pendeknya sendiri; AudioContext baru dibuat saat
// interaksi pertama (aturan autoplay browser), dan tombol Suara mematikannya.
export class SoundBox {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  plant() { this.blip(320, 0.12, 'triangle', 0.16, 180); }
  water() { this.blip(900, 0.22, 'sine', 0.14, 420); }
  harvest() { this.blip(520, 0.14, 'triangle', 0.18, 880); this.blip(780, 0.18, 'sine', 0.12, 1180); }
  coin() { this.blip(1180, 0.1, 'square', 0.07, 1560); }
  pest() { this.blip(220, 0.16, 'sawtooth', 0.1, 110); }
  shoo() { this.blip(660, 0.1, 'triangle', 0.14, 990); }
  season() { this.blip(440, 0.3, 'sine', 0.14, 660); this.blip(660, 0.3, 'sine', 0.1, 880); }
  error() { this.blip(160, 0.18, 'square', 0.08, 120); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.28, 'triangle', 0.15), i * 130)); }
}
