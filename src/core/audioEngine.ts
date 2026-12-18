import { AudioSettings } from '../types/sephiroth';
import { computeStereoChannels } from './engine';

class SacredAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscLeft: OscillatorNode | null = null;
  private oscRight: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private harmonicGain: GainNode | null = null;
  private panL: StereoPannerNode | null = null;
  private panR: StereoPannerNode | null = null;
  private analyser: AnalyserNode | null = null;
  private isRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private computeHarmonicProfile(carrierHz: number): { freq: number; gain: number } {
    if (carrierHz <= 60) {
      // Sub-bass (33 Hz Malkuth): add warm 3rd harmonic so laptop speakers remain audible
      return { freq: carrierHz * 3, gain: 0.22 };
    }
    if (carrierHz >= 700) {
      // High Solfeggio (741-963 Hz): add gentle sub-octave warmth for lush meditation tone
      return { freq: carrierHz * 0.5, gain: 0.1 };
    }
    return { freq: carrierHz * 1.5, gain: 0.06 };
  }

  public start(settings: AudioSettings): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.stopImmediate();

    const now = ctx.currentTime;
    const channels = computeStereoChannels(
      settings.frequency,
      settings.binauralBeatHz,
      settings.binauralEnabled
    );
    const harmonic = this.computeHarmonicProfile(settings.frequency);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, settings.volume * 0.22),
      now + 0.32
    );

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(1800, settings.frequency * 2.6), now);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(channels.leftHz, now);

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(channels.rightHz, now);

    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(harmonic.freq, now);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(harmonic.gain, now);

    let panL: StereoPannerNode | null = null;
    let panR: StereoPannerNode | null = null;

    if (typeof ctx.createStereoPanner === 'function') {
      panL = ctx.createStereoPanner();
      panL.pan.setValueAtTime(settings.binauralEnabled ? -0.92 : 0, now);
      panR = ctx.createStereoPanner();
      panR.pan.setValueAtTime(settings.binauralEnabled ? 0.92 : 0, now);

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
    this.filter = filter;
    this.oscLeft = oscLeft;
    this.oscRight = oscRight;
    this.oscHarmonic = oscHarmonic;
    this.harmonicGain = harmonicGain;
    this.panL = panL;
    this.panR = panR;
    this.analyser = analyser;
    this.isRunning = true;
    return true;
  }

  public update(settings: AudioSettings): void {
    if (!settings.isPlaying) {
      this.stop();
      return;
    }
    if (
      !this.isRunning ||
      !this.ctx ||
      !this.oscLeft ||
      !this.oscRight ||
      !this.masterGain ||
      !this.oscHarmonic
    ) {
      this.start(settings);
      return;
    }

    const now = this.ctx.currentTime;
    const channels = computeStereoChannels(
      settings.frequency,
      settings.binauralBeatHz,
      settings.binauralEnabled
    );
    const harmonic = this.computeHarmonicProfile(settings.frequency);

    this.oscLeft.frequency.setTargetAtTime(channels.leftHz, now, 0.09);
    this.oscRight.frequency.setTargetAtTime(channels.rightHz, now, 0.09);
    this.oscHarmonic.frequency.setTargetAtTime(harmonic.freq, now, 0.09);
    this.harmonicGain?.gain.setTargetAtTime(harmonic.gain, now, 0.09);
    this.filter?.frequency.setTargetAtTime(Math.max(1800, settings.frequency * 2.6), now, 0.09);
    this.panL?.pan.setTargetAtTime(settings.binauralEnabled ? -0.92 : 0, now, 0.06);
    this.panR?.pan.setTargetAtTime(settings.binauralEnabled ? 0.92 : 0, now, 0.06);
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
      this.harmonicGain = null;
      this.filter = null;
      this.panL = null;
      this.panR = null;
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
    this.harmonicGain = null;
    this.filter = null;
    this.panL = null;
    this.panR = null;
    this.isRunning = false;
  }

  public getWaveformData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isRunning) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }
}

export const sacredAudioEngine = new SacredAudioEngine();

