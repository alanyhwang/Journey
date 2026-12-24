import { SEASONS, type Season, type SeasonWeights } from '@/lib/season';

import { BackgroundSound } from './background-sound';
import { buildNatureBeds, type NatureBeds } from './nature-beds';
import {
  EVENTS_PER_SECOND,
  eventsIn,
  playBirdPhrase,
  playFireCrackle,
  playRaindrop,
  swellLeafRustle,
  type NatureEvent,
} from './nature-events';
import { createWhiteNoise } from './synth';

const LOOKAHEAD_S = 0.4;
const NOISE_LOOP_S = 4;
const SEASON_CROSSFADE_S = 0.4;
const WINTER_BIRDSONG = 0.15;

interface Soundscape {
  seasons: Record<Season, GainNode>;
  noise: AudioBuffer;
  beds: NatureBeds;
}

class NatureSounds extends BackgroundSound {
  private soundscape: Soundscape | null = null;
  private clock: BaseAudioContext | null = null;
  private scheduledUntil = 0;
  private weights: SeasonWeights = { winter: 0, spring: 0, summer: 0, autumn: 0 };

  constructor() {
    super({ marker: 'nature', loudness: 0.5, fadeInS: 2.5, fadeOutS: 1.2 });
  }

  setWeights(weights: SeasonWeights): void {
    const changed = SEASONS.some((s) => Math.abs(weights[s] - this.weights[s]) > 0.01);
    if (!changed) return;
    this.weights = { ...weights };
    if (!this.soundscape || !this.clock) return;
    for (const s of SEASONS) {
      this.soundscape.seasons[s].gain.setTargetAtTime(
        this.weights[s],
        this.clock.currentTime,
        SEASON_CROSSFADE_S,
      );
    }
  }

  protected build(ctx: AudioContext, output: GainNode): void {
    for (const source of this.soundscape?.beds.sources ?? []) source.stop();
    const noise = createWhiteNoise(ctx, NOISE_LOOP_S);
    const seasonGain = (season: Season) => {
      const gain = ctx.createGain();
      gain.gain.value = this.weights[season];
      gain.connect(output);
      return gain;
    };
    const seasons = {
      winter: seasonGain('winter'),
      spring: seasonGain('spring'),
      summer: seasonGain('summer'),
      autumn: seasonGain('autumn'),
    };
    this.soundscape = { seasons, noise, beds: buildNatureBeds(ctx, noise, seasons) };
    this.clock = ctx;
  }

  protected resetSchedule(now: number): void {
    this.scheduledUntil = now;
  }

  protected scheduleAhead(ctx: AudioContext): void {
    if (!this.soundscape) return;
    const { seasons, noise, beds } = this.soundscape;
    const from = Math.max(this.scheduledUntil, ctx.currentTime);
    const to = ctx.currentTime + LOOKAHEAD_S;
    if (to <= from) return;
    const span = to - from;

    const count = (event: NatureEvent, weight: number) =>
      eventsIn(span, EVENTS_PER_SECOND[event], weight, Math.random);
    const scatter = (times: number, playAt: (t: number) => void) => {
      for (let i = 0; i < times; i++) playAt(from + Math.random() * span);
    };

    const { winter, spring, autumn } = this.weights;
    scatter(count('chirp', spring + winter * WINTER_BIRDSONG), (t) =>
      playBirdPhrase(ctx, seasons.spring, t),
    );
    scatter(count('drop', autumn), (t) => playRaindrop(ctx, seasons.autumn, t));
    scatter(count('crackle', winter), (t) => playFireCrackle(ctx, seasons.winter, noise, t));
    scatter(Math.min(1, count('gust', autumn)), (t) => swellLeafRustle(beds.leafRustle, t));
    this.scheduledUntil = to;
  }
}

let nature: NatureSounds | null = null;

export function getNatureSounds(): NatureSounds {
  nature ??= new NatureSounds();
  return nature;
}
