import { getSoundEngine } from './engine';

const SCHEDULE_TICK_MS = 120;
const VOLUME_GLIDE_S = 0.3;

interface BackgroundSoundOptions {
  marker: 'ambient' | 'nature';
  loudness: number;
  fadeInS: number;
  fadeOutS: number;
}

export abstract class BackgroundSound {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private volume = 0.5;
  private enabled = false;
  private tabHidden = false;

  constructor(private readonly options: BackgroundSoundOptions) {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      this.tabHidden = document.visibilityState === 'hidden';
      this.startOrStop();
    });
  }

  protected abstract build(ctx: AudioContext, output: GainNode): void;
  protected abstract resetSchedule(now: number): void;
  protected abstract scheduleAhead(ctx: AudioContext): void;

  get playing(): boolean {
    return this.timer !== null;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.startOrStop();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.output && this.playing) {
      this.output.gain.setTargetAtTime(this.level, this.ctx.currentTime, VOLUME_GLIDE_S);
    }
  }

  private get level(): number {
    return this.volume * this.options.loudness;
  }

  private startOrStop(): void {
    if (this.enabled && !this.tabHidden) this.start();
    else this.stop();
  }

  private start(): void {
    if (this.playing) return;
    const ctx = getSoundEngine().context();
    if (!ctx) return;
    const output = this.outputFor(ctx);
    fadeTo(output.gain, this.level, ctx.currentTime, this.options.fadeInS);
    this.resetSchedule(ctx.currentTime);
    this.timer = setInterval(() => this.tick(), SCHEDULE_TICK_MS);
    this.tick();
  }

  private stop(): void {
    if (!this.timer || !this.ctx || !this.output) return;
    clearInterval(this.timer);
    this.timer = null;
    this.markPage('off');
    fadeTo(this.output.gain, 0, this.ctx.currentTime, this.options.fadeOutS);
  }

  private outputFor(ctx: AudioContext): GainNode {
    if (this.output && this.ctx === ctx) return this.output;
    const output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    this.ctx = ctx;
    this.output = output;
    this.build(ctx, output);
    return output;
  }

  private tick(): void {
    if (this.ctx?.state !== 'running') return;
    this.markPage('playing');
    this.scheduleAhead(this.ctx);
  }

  private markPage(state: 'playing' | 'off'): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset[this.options.marker] = state;
  }
}

function fadeTo(gain: AudioParam, level: number, now: number, seconds: number): void {
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(level, now + seconds);
}
