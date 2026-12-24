import { SOUND_RECIPES, type SoundName } from './recipes';
import { createWhiteNoise } from './synth';

export type { SoundName };

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private whiteNoise: AudioBuffer | null = null;
  private volume = 0.6;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioContextClass =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      this.setUp(new AudioContextClass());
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private setUp(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = this.volume;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    this.whiteNoise = createWhiteNoise(ctx, 1);
  }

  context(): AudioContext | null {
    return this.ensureContext();
  }

  unlock(): void {
    this.ensureContext();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master) this.master.gain.value = this.volume;
  }

  play(name: SoundName): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || !this.whiteNoise || ctx.state !== 'running') return;
    SOUND_RECIPES[name](ctx, this.master, this.whiteNoise);
  }
}

let engine: SoundEngine | null = null;

export function getSoundEngine(): SoundEngine {
  engine ??= new SoundEngine();
  return engine;
}
