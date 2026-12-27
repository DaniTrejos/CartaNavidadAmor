// Cajita de música navideña procedural (Web Audio API, sin archivos externos)
class ChristmasMusicBox {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.timer = null;
    this.noteIdx = 0;

    // "Noche de Paz" (melodía simplificada en Do/Sol cálido, duraciones en tiempos)
    this.melody = [
      // Sol La Sol Mi
      [392.0, 1.5], [440.0, 0.5], [392.0, 1.0], [329.63, 3.0],
      // Sol La Sol Mi
      [392.0, 1.5], [440.0, 0.5], [392.0, 1.0], [329.63, 3.0],
      // Re Re Si
      [587.33, 2.0], [587.33, 1.0], [493.88, 3.0],
      // Do Do Sol
      [523.25, 2.0], [523.25, 1.0], [392.0, 3.0],
      // La La Do Si La
      [440.0, 2.0], [440.0, 1.0], [523.25, 1.5], [493.88, 0.5], [440.0, 1.0],
      // Sol La Sol Mi
      [392.0, 1.5], [440.0, 0.5], [392.0, 1.0], [329.63, 3.0],
      // La La Do Si La
      [440.0, 2.0], [440.0, 1.0], [523.25, 1.5], [493.88, 0.5], [440.0, 1.0],
      // Sol La Sol Mi
      [392.0, 1.5], [440.0, 0.5], [392.0, 1.0], [329.63, 3.0],
      // Re Re Fa Re Si
      [587.33, 2.0], [587.33, 1.0], [698.46, 1.5], [587.33, 0.5], [493.88, 1.0],
      // Do Mi
      [523.25, 3.0], [659.25, 3.0],
      // Do Sol Mi Sol Fa Re Do
      [523.25, 1.5], [392.0, 0.5], [329.63, 1.0], [392.0, 1.5], [349.23, 0.5], [293.66, 1.0],
      [261.63, 4.0], [0, 1.5],
    ];
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _playBell(freq, durationSec = 1.6, volume = 0.055) {
    const ctx = this._ensureContext();
    if (!ctx || freq <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.012);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.55);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durationSec + 0.05);
    overtone.stop(now + durationSec + 0.05);
  }

  playSparkle() {
    if (!this.playing) return;
    const notes = [783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      setTimeout(() => this._playBell(n, 0.95, 0.032), idx * 55);
    });
  }

  toggle() {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  start() {
    if (this.playing) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this.playing = true;
    this._scheduleNext();
  }

  _scheduleNext() {
    if (!this.playing) return;
    const [freq, beats] = this.melody[this.noteIdx];
    const beatMs = 460;
    const durMs = beats * beatMs;

    if (freq > 0) {
      this._playBell(freq, Math.max(1.2, (durMs / 1000) * 1.4), 0.048);
      if (beats >= 2.0) {
        this._playBell(freq * 0.5, Math.max(1.5, (durMs / 1000) * 1.6), 0.022);
      }
    }

    this.noteIdx = (this.noteIdx + 1) % this.melody.length;
    this.timer = setTimeout(() => this._scheduleNext(), durMs);
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

window.ChristmasMusicBox = ChristmasMusicBox;
