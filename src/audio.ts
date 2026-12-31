// Procedural Web Audio API synthesizer for wuxia raid sound effects (zero external assets required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playIgnite() {
    // Warm rising chime + flicker
    this.playTone(392, 0.22, 'triangle', 0.16, 587);
    this.playTone(784, 0.28, 'sine', 0.1, 1046, 0.05);
  }

  public playExtinguish() {
    // Crystalline ice descent
    this.playTone(1046, 0.25, 'sine', 0.14, 523);
    this.playTone(1568, 0.18, 'triangle', 0.08, 784, 0.04);
  }

  public playBuffPickup(element: 'fire' | 'ice') {
    if (element === 'fire') {
      this.playTone(440, 0.18, 'triangle', 0.14, 659);
      this.playTone(659, 0.24, 'sine', 0.12, 880, 0.08);
    } else {
      this.playTone(659, 0.18, 'sine', 0.14, 988);
      this.playTone(1318, 0.26, 'sine', 0.1, 1568, 0.07);
    }
  }

  public playJump() {
    this.playTone(220, 0.12, 'sine', 0.08, 360);
  }

  public playDash() {
    this.playTone(300, 0.14, 'sawtooth', 0.05, 110);
    this.playTone(520, 0.12, 'sine', 0.06, 260, 0.02);
  }

  public playAttack() {
    this.playTone(260, 0.1, 'triangle', 0.1, 120);
    this.playTone(620, 0.08, 'sine', 0.07, 420, 0.01);
  }

  public playParry() {
    // Crisp metallic ring (卸勢)
    this.playTone(1174, 0.35, 'triangle', 0.18, 1100);
    this.playTone(2349, 0.28, 'sine', 0.12, 2200, 0.01);
    this.playTone(880, 0.22, 'sawtooth', 0.06, 440);
  }

  public playWarning() {
    // Guqin / temple gong alert
    this.playTone(196, 0.45, 'triangle', 0.16, 185);
    this.playTone(392, 0.35, 'sine', 0.12, 370, 0.05);
  }

  public playErrorBoom() {
    this.playTone(110, 0.5, 'sawtooth', 0.2, 42);
    this.playTone(155, 0.4, 'square', 0.1, 55, 0.03);
  }

  public playSuccess() {
    // Pentatonic victory flourish (宮商角徵羽)
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.35, 'triangle', 0.13, undefined, i * 0.08);
    });
  }

  public playPhaseClear() {
    this.playTone(523.25, 0.22, 'triangle', 0.14);
    this.playTone(659.25, 0.25, 'triangle', 0.14, undefined, 0.09);
    this.playTone(783.99, 0.35, 'sine', 0.14, undefined, 0.18);
  }

  public playCountdownTick(urgent = false) {
    this.playTone(urgent ? 880 : 660, 0.07, 'triangle', urgent ? 0.1 : 0.065);
  }

  public playMount() {
    // Rising fiery warhorse surge
    this.playTone(220, 0.16, 'sawtooth', 0.07, 440);
    this.playTone(440, 0.22, 'triangle', 0.12, 660, 0.05);
  }

  public playChainSnap() {
    // Crisp metallic shatter + release chime
    this.playTone(1320, 0.16, 'sawtooth', 0.12, 420);
    this.playTone(988, 0.25, 'triangle', 0.14, 1480, 0.05);
  }

  public playShieldTick() {
    // Subtle metallic ping when arrows slam into 【御】 shield
    this.playTone(1480, 0.09, 'triangle', 0.075, 1180);
  }
}

export const sound = new SoundEngine();
