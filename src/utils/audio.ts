class FireworksAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  public setEnabled(value: boolean): void {
    this.enabled = value;
    if (value) {
      this.unlock();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playLaunch(isGrand = false): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = isGrand ? 0.42 : 0.24;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isGrand ? 220 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(isGrand ? 640 : 520, now + dur);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGrand ? 0.055 : 0.025, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playBoom(isGrand = false): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Dentuman bass ("DUAR")
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isGrand ? 118 : 148, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + (isGrand ? 0.65 : 0.32));

    oscGain.gain.setValueAtTime(isGrand ? 0.42 : 0.14, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isGrand ? 0.72 : 0.36));

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isGrand ? 0.74 : 0.38));

    // Desis & percikan udara
    const duration = isGrand ? 0.9 : 0.38;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.34));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isGrand ? 920 : 1350, now);
    filter.Q.setValueAtTime(0.75, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(isGrand ? 0.28 : 0.085, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);
  }
}

export const fireworksAudio = new FireworksAudio();
