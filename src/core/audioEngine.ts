import { AudioSettings } from '../types/sephiroth';

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscLeft: OscillatorNode | null = null;
  private oscRight: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private isRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public start(settings: AudioSettings): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.stopImmediate();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, settings.volume * 0.22),
      ctx.currentTime + 0.35
    );

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(settings.frequency, ctx.currentTime);

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    const rightFreq = settings.binauralEnabled
      ? settings.frequency + settings.binauralBeatHz
      : settings.frequency;
    oscRight.frequency.setValueAtTime(rightFreq, ctx.currentTime);

    // Subtle fifth/octave overtone so 33 Hz stays audible on laptop speakers
    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = 'triangle';
    const harmonicFreq = settings.frequency === 33 ? 99 : settings.frequency * 1.5;
    oscHarmonic.frequency.setValueAtTime(harmonicFreq, ctx.currentTime);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(settings.frequency === 33 ? 0.24 : 0.08, ctx.currentTime);

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner();
      panL.pan.setValueAtTime(settings.binauralEnabled ? -0.85 : 0, ctx.currentTime);
      const panR = ctx.createStereoPanner();
      panR.pan.setValueAtTime(settings.binauralEnabled ? 0.85 : 0, ctx.currentTime);

      oscLeft.connect(panL);
      panL.connect(filter);
      oscRight.connect(panR);
      panR.connect(filter);
    } else {
      oscLeft.connect(filter);
      oscRight.connect(filter);
    }

    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(filter);

    filter.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    oscLeft.start();
    oscRight.start();
    oscHarmonic.start();

    this.masterGain = masterGain;
    this.oscLeft = oscLeft;
    this.oscRight = oscRight;
    this.oscHarmonic = oscHarmonic;
    this.analyser = analyser;
    this.isRunning = true;
    return true;
  }

  public update(settings: AudioSettings): void {
    if (!settings.isPlaying) {
      this.stop();
      return;
    }
    if (!this.isRunning || !this.ctx || !this.oscLeft || !this.oscRight || !this.masterGain || !this.oscHarmonic) {
      this.start(settings);
      return;
    }

    const now = this.ctx.currentTime;
    this.oscLeft.frequency.setTargetAtTime(settings.frequency, now, 0.08);
    const rightFreq = settings.binauralEnabled
      ? settings.frequency + settings.binauralBeatHz
      : settings.frequency;
    this.oscRight.frequency.setTargetAtTime(rightFreq, now, 0.08);
    const harmonicFreq = settings.frequency === 33 ? 99 : settings.frequency * 1.5;
    this.oscHarmonic.frequency.setTargetAtTime(harmonicFreq, now, 0.08);
    this.masterGain.gain.setTargetAtTime(Math.max(0.001, settings.volume * 0.22), now, 0.06);
  }

  public stop(): void {
    if (!this.isRunning) return;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
      } catch {
        // ignore
      }
      const oldL = this.oscLeft;
      const oldR = this.oscRight;
      const oldH = this.oscHarmonic;
      this.oscLeft = null;
      this.oscRight = null;
      this.oscHarmonic = null;
      this.isRunning = false;
      setTimeout(() => {
        try {
          oldL?.stop();
          oldR?.stop();
          oldH?.stop();
        } catch {
          // ignore
        }
      }, 220);
    } else {
      this.stopImmediate();
    }
  }

  private stopImmediate(): void {
    try {
      this.oscLeft?.stop();
      this.oscRight?.stop();
      this.oscHarmonic?.stop();
    } catch {
      // ignore
    }
    this.oscLeft = null;
    this.oscRight = null;
    this.oscHarmonic = null;
    this.isRunning = false;
  }

  public getWaveformData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isRunning) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }
}

export const sacredAudioEngine = new SacredAudioEngine();
