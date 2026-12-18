export type AmbientSoundMode = 'off' | 'river' | 'rain' | 'breeze';

/**
 * Procedural Web Audio API soundscape generator for Bangladesh environments.
 * Zero external audio files required — runs cleanly offline as well.
 */
class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private currentMode: AmbientSoundMode = 'off';
  private volume = 0.28;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.2;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private stopActiveNodes() {
    try {
      this.sourceNode?.stop();
      this.sourceNode?.disconnect();
    } catch {
      // Already stopped
    }
    try {
      this.lfoNode?.stop();
      this.lfoNode?.disconnect();
    } catch {
      // Already stopped
    }
    this.sourceNode = null;
    this.lfoNode = null;
  }

  public setMode(mode: AmbientSoundMode) {
    if (mode === this.currentMode) return;
    this.currentMode = mode;

    if (mode === 'off') {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.2);
        window.setTimeout(() => {
          if (this.currentMode === 'off') this.stopActiveNodes();
        }, 550);
      } else {
        this.stopActiveNodes();
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.stopActiveNodes();

    const buffer = this.createNoiseBuffer(ctx, mode === 'rain' ? 'pink' : 'brown');
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    if (mode === 'river') {
      // Gentle rolling river wave lap
      filter.type = 'lowpass';
      filter.frequency.value = 380;
      filter.Q.value = 0.8;
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain).connect(filter.frequency);
    } else if (mode === 'rain') {
      // Soft monsoon rain pattering shimmer
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 0.45;
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 240;
      lfo.connect(lfoGain).connect(filter.frequency);
    } else {
      // Sweeping hill breeze
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 1.6;
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain).connect(filter.frequency);
    }

    src.connect(filter).connect(this.masterGain);
    src.start();
    lfo.start();

    this.sourceNode = src;
    this.lfoNode = lfo;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume, now, 0.35);
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.ctx && this.masterGain && this.currentMode !== 'off') {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.12);
    }
  }

  public dispose() {
    this.currentMode = 'off';
    this.stopActiveNodes();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const ambientAudio = new AmbientSoundEngine();
