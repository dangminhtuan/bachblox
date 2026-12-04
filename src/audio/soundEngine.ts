class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.25,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    const peak = Math.max(0.001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.06, 'triangle', 0.14, 380);
  }

  playCoin() {
    this.playTone(987.77, 0.1, 'sine', 0.2, undefined, 0);
    this.playTone(1318.51, 0.22, 'sine', 0.22, undefined, 0.075);
  }

  playKick(power = 0.6) {
    const startFreq = 165 + power * 60;
    this.playTone(startFreq, 0.13, 'triangle', 0.32, 52);
  }

  playSuperShot() {
    this.playTone(220, 0.28, 'sawtooth', 0.28, 760, 0);
    this.playTone(110, 0.35, 'square', 0.22, 48, 0.04);
  }

  playWhistle() {
    this.playTone(2450, 0.22, 'sine', 0.16, 2580, 0);
    this.playTone(2550, 0.3, 'sine', 0.14, 2400, 0.26);
  }

  playGoalCheer() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.22, undefined, idx * 0.08);
    });
  }

  playChop() {
    this.playTone(190, 0.09, 'square', 0.22, 70);
    this.playTone(420, 0.05, 'triangle', 0.12, 200, 0.02);
  }

  playFireFeed() {
    this.playTone(240, 0.18, 'triangle', 0.18, 520);
    this.playTone(480, 0.16, 'sine', 0.14, 720, 0.06);
  }

  playMonsterGrowl() {
    this.playTone(98, 0.42, 'sawtooth', 0.22, 54);
    this.playTone(124, 0.36, 'square', 0.12, 62, 0.05);
  }

  playFlashlightClick() {
    this.playTone(880, 0.045, 'square', 0.14, 620);
  }

  playNightSurvived() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'sine', 0.2, undefined, idx * 0.11);
    });
  }

  playKeyHit(combo = 0) {
    const pitchBoost = Math.min(280, combo * 7);
    this.playTone(480 + pitchBoost, 0.055, 'triangle', 0.16, 360 + pitchBoost);
  }

  playKeyError() {
    this.playTone(170, 0.14, 'sawtooth', 0.2, 115);
  }

  playNitro() {
    this.playTone(360, 0.28, 'sawtooth', 0.22, 1040);
  }

  playCountdown(go = false) {
    if (go) {
      this.playTone(880, 0.28, 'triangle', 0.25, 1120);
    } else {
      this.playTone(440, 0.14, 'triangle', 0.18);
    }
  }

  playFinish(rank: number) {
    if (rank === 1) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((n, i) => this.playTone(n, 0.24, 'triangle', 0.24, undefined, i * 0.09));
    } else {
      this.playTone(440, 0.18, 'triangle', 0.18);
      this.playTone(554.37, 0.24, 'triangle', 0.18, undefined, 0.14);
    }
  }
}

export const soundEngine = new SoundEngine();
