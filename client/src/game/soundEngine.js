const STORAGE_KEY = 'bongo_sound_enabled';

class SoundEngine {
  constructor() {
    this.ctx = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      this.enabled = saved === 'true';
    } catch {
      this.enabled = false;
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    try {
      localStorage.setItem(STORAGE_KEY, String(this.enabled));
    } catch {
      // Ignore storage failures
    }
    if (this.enabled) {
      this.playClick();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  getContext() {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, duration = 0.06, type = 'sine', gain = 0.04, delay = 0 }) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playClick() {
    this.playTone({ freq: 520, duration: 0.035, type: 'triangle', gain: 0.025 });
  }

  playNumberCalled() {
    this.playTone({ freq: 440, duration: 0.07, type: 'sine', gain: 0.035 });
    this.playTone({ freq: 587, duration: 0.08, type: 'sine', gain: 0.03, delay: 0.045 });
  }

  playNumberMarked() {
    this.playTone({ freq: 330, duration: 0.055, type: 'triangle', gain: 0.028 });
  }

  playTurnChanged() {
    this.playTone({ freq: 660, duration: 0.06, type: 'sine', gain: 0.022 });
  }

  playLineCompleted() {
    this.playTone({ freq: 523.25, duration: 0.11, type: 'sine', gain: 0.04 });
    this.playTone({ freq: 659.25, duration: 0.14, type: 'sine', gain: 0.04, delay: 0.07 });
    this.playTone({ freq: 783.99, duration: 0.18, type: 'sine', gain: 0.045, delay: 0.14 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        duration: 0.22,
        type: 'sine',
        gain: 0.045,
        delay: idx * 0.09
      });
    });
  }

  playDefeat() {
    this.playTone({ freq: 392, duration: 0.16, type: 'sine', gain: 0.035 });
    this.playTone({ freq: 329.63, duration: 0.22, type: 'sine', gain: 0.035, delay: 0.12 });
  }
}

export const soundEngine = new SoundEngine();

