class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTrashPickup(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(320 * jitter, 0.09, 'sine', 0.11, 560 * jitter, 0);
    this.playTone(680 * jitter, 0.12, 'triangle', 0.08, 880 * jitter, 0.045);
  }

  playPlantTree(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(220 * jitter, 0.08, 'triangle', 0.1, 150, 0);
    this.playTone(440 * jitter, 0.14, 'sine', 0.09, 554 * jitter, 0.04);
    this.playTone(659 * jitter, 0.18, 'sine', 0.07, 659 * jitter, 0.09);
  }

  playSortSuccess(): void {
    this.playTone(523.25, 0.1, 'sine', 0.09, 659.25, 0);
    this.playTone(783.99, 0.16, 'triangle', 0.08, 987.77, 0.06);
  }

  playSoftError(): void {
    this.playTone(190, 0.14, 'sawtooth', 0.05, 140, 0);
  }

  playVictoryFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.24, 'triangle', 0.09, n * 1.02, i * 0.09);
    });
  }
}

export const soundFx = new SoundEngine();
