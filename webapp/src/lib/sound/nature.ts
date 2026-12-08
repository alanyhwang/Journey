/**
 * Seasonal nature soundscapes (plan §3.12): synthesised live with the Web Audio API, like
 * the rest of Journey's sound, and crossfaded with the meadow's season blend.
 *
 *   spring  a soft breeze and birdsong (little chirp phrases)
 *   summer  cicadas (pulsing high noise that swells) and a babbling stream
 *   autumn  rustling leaves in gusts and light rain (a soft hiss plus drops)
 *   winter  wind sweeping through the pines and a crackling fire
 *
 * The beds are looping filtered noise; the chirps, drops and crackles are scheduled a little
 * ahead on the audio clock, as often as their season's weight allows. Off by default; pauses
 * while the tab is hidden.
 */

import type { Season, SeasonWeights } from '@/lib/season';

import { getSoundEngine } from './engine';

const TICK_MS = 120;
const LOOKAHEAD_S = 0.4;

/** Events per second at full weight. */
export const EVENT_RATES: Record<'chirp' | 'drop' | 'crackle' | 'gust', number> = {
  chirp: 0.35,
  drop: 9,
  crackle: 3.5,
  gust: 0.12,
};

/** How many events of a kind to schedule in a window, given its rate and the season weight. */
export function eventsIn(seconds: number, rate: number, weight: number, random: () => number) {
  const expected = seconds * rate * weight;
  let n = Math.floor(expected);
  if (random() < expected - n) n++;
  return n;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

class NatureSounds {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private seasons: Partial<Record<Season, GainNode>> = {};
  private rustle: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private scheduledUntil = 0;
  private weights: SeasonWeights = { winter: 0, spring: 0, summer: 0, autumn: 0 };
  private volume = 0.5;
  private enabled = false;
  private hidden = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.hidden = document.visibilityState === 'hidden';
        this.refresh();
      });
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.refresh();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.output && this.timer) {
      this.output.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.3);
    }
  }

  /** Follow the meadow's season blend (called as it glides between months). */
  setWeights(weights: SeasonWeights): void {
    const changed = (Object.keys(weights) as Season[]).some(
      (s) => Math.abs(weights[s] - this.weights[s]) > 0.01,
    );
    if (!changed) return;
    this.weights = { ...weights };
    if (!this.ctx) return;
    for (const s of Object.keys(this.seasons) as Season[]) {
      this.seasons[s]!.gain.setTargetAtTime(this.weights[s], this.ctx.currentTime, 0.4);
    }
  }

  get playing(): boolean {
    return this.timer !== null;
  }

  private level() {
    return this.volume * 0.5;
  }

  private refresh() {
    if (this.enabled && !this.hidden) this.start();
    else this.stop();
  }

  private start() {
    if (this.timer) return;
    const ctx = getSoundEngine().context();
    if (!ctx) return;
    if (this.ctx !== ctx) {
      this.ctx = ctx;
      this.build(ctx);
    }
    const now = ctx.currentTime;
    const out = this.output!;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(this.level(), now + 2.5);
    this.scheduledUntil = now;
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  private stop() {
    if (!this.timer || !this.ctx || !this.output) return;
    clearInterval(this.timer);
    this.timer = null;
    mark('off');
    const now = this.ctx.currentTime;
    this.output.gain.cancelScheduledValues(now);
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(0, now + 1.2);
  }

  // ── beds ──────────────────────────────────────────────────────────────────

  private build(ctx: AudioContext) {
    for (const s of this.sources) s.stop();
    this.sources = [];
    const output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    this.output = output;

    const length = ctx.sampleRate * 4;
    const noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = noise;

    for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
      const g = ctx.createGain();
      g.gain.value = this.weights[season];
      g.connect(output);
      this.seasons[season] = g;
    }
    const { spring, summer, autumn, winter } = this.seasons as Record<Season, GainNode>;

    // Spring: a soft breeze that rises and falls.
    this.bed(ctx, spring, { type: 'lowpass', freq: 500, gain: 0.25, sway: 0.07, depth: 0.15 });
    // Summer: cicadas — narrow high noise, pulsing fast, swelling slowly — and a stream.
    const cicadas = this.bed(ctx, summer, {
      type: 'bandpass',
      freq: 4600,
      q: 6,
      gain: 0.1,
      sway: 0.05,
      depth: 0.08,
    });
    this.pulse(ctx, cicadas, 38, 0.06);
    this.bed(ctx, summer, {
      type: 'bandpass',
      freq: 1100,
      q: 0.6,
      gain: 0.16,
      sway: 0.3,
      depth: 0.04,
    });
    // Autumn: a light rain hiss, and leaves that rustle in gusts.
    this.bed(ctx, autumn, { type: 'bandpass', freq: 2600, q: 0.4, gain: 0.06 });
    this.rustle = this.bed(ctx, autumn, { type: 'highpass', freq: 3000, gain: 0.0 });
    // Winter: wind sweeping through the pines, and the fire's low rumble.
    const wind = this.bed(ctx, winter, {
      type: 'bandpass',
      freq: 500,
      q: 1.2,
      gain: 0.3,
      sway: 0.06,
      depth: 0.2,
    });
    this.sweep(ctx, wind, 0.045, 260);
    this.bed(ctx, winter, { type: 'lowpass', freq: 160, gain: 0.25 });
  }

  /** A looping noise bed through a filter, optionally swaying in loudness. */
  private bed(
    ctx: AudioContext,
    into: AudioNode,
    o: {
      type: BiquadFilterType;
      freq: number;
      q?: number;
      gain: number;
      sway?: number;
      depth?: number;
    },
  ): GainNode & { filter?: BiquadFilterNode } {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = o.type;
    filter.frequency.value = o.freq;
    if (o.q) filter.Q.value = o.q;
    const gain = ctx.createGain() as GainNode & { filter?: BiquadFilterNode };
    gain.gain.value = o.gain;
    gain.filter = filter;
    src.connect(filter).connect(gain).connect(into);
    src.start(0, Math.random() * 3.5);
    this.sources.push(src);
    if (o.sway && o.depth) this.lfo(ctx, gain.gain, o.sway, o.depth);
    return gain;
  }

  private lfo(ctx: AudioContext, param: AudioParam, hz: number, depth: number) {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    const amount = ctx.createGain();
    amount.gain.value = depth;
    osc.connect(amount).connect(param);
    osc.start();
    this.sources.push(osc);
  }

  /** Fast tremolo (the cicadas' buzz). */
  private pulse(ctx: AudioContext, node: GainNode, hz: number, depth: number) {
    this.lfo(ctx, node.gain, hz, depth);
  }

  /** Slowly sweep a bed's filter (the wind's whistle). */
  private sweep(
    ctx: AudioContext,
    node: GainNode & { filter?: BiquadFilterNode },
    hz: number,
    depth: number,
  ) {
    if (node.filter) this.lfo(ctx, node.filter.frequency, hz, depth);
  }

  // ── events ────────────────────────────────────────────────────────────────

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    mark('playing');
    const now = ctx.currentTime;
    const from = Math.max(this.scheduledUntil, now);
    const to = now + LOOKAHEAD_S;
    if (to <= from) return;
    const span = to - from;
    const at = () => from + Math.random() * span;
    const w = this.weights;
    for (
      let i = eventsIn(span, EVENT_RATES.chirp, w.spring + w.winter * 0.15, Math.random);
      i > 0;
      i--
    )
      this.chirp(ctx, at());
    for (let i = eventsIn(span, EVENT_RATES.drop, w.autumn, Math.random); i > 0; i--)
      this.drop(ctx, at());
    for (let i = eventsIn(span, EVENT_RATES.crackle, w.winter, Math.random); i > 0; i--)
      this.crackle(ctx, at());
    if (eventsIn(span, EVENT_RATES.gust, w.autumn, Math.random) > 0) this.gust(ctx, at());
    this.scheduledUntil = to;
  }

  /** A little bird phrase: a few quick whistled sweeps. */
  private chirp(ctx: AudioContext, t: number) {
    const out = this.seasons.spring!;
    const notes = 2 + Math.floor(Math.random() * 4);
    let base = rand(2600, 4200);
    for (let i = 0; i < notes; i++) {
      const start = t + i * rand(0.07, 0.13);
      const len = rand(0.05, 0.1);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * rand(1.15, 1.5), start + len * 0.6);
      osc.frequency.exponentialRampToValueAtTime(base * rand(0.85, 1), start + len);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(rand(0.025, 0.05), start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + len);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + len + 0.02);
      base *= rand(0.92, 1.1);
    }
  }

  /** A raindrop: a tiny, high, falling blip. */
  private drop(ctx: AudioContext, t: number) {
    const osc = ctx.createOscillator();
    const f = rand(1400, 3200);
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.03);
    const g = ctx.createGain();
    g.gain.setValueAtTime(rand(0.006, 0.02), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(g).connect(this.seasons.autumn!);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  /** A fire crackle: a very short, bright click of noise. */
  private crackle(ctx: AudioContext, t: number) {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = rand(1800, 5000);
    filter.Q.value = 0.9;
    const g = ctx.createGain();
    const len = rand(0.004, 0.02);
    g.gain.setValueAtTime(rand(0.08, Math.random() < 0.15 ? 0.45 : 0.2), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(filter).connect(g).connect(this.seasons.winter!);
    src.start(t, Math.random() * 3.5, len + 0.01);
  }

  /** A gust through dry leaves: the rustle bed swells and settles. */
  private gust(ctx: AudioContext, t: number) {
    const g = this.rustle?.gain;
    if (!g) return;
    const len = rand(1.5, 3.5);
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(rand(0.08, 0.16), t + len * 0.4);
    g.linearRampToValueAtTime(0, t + len);
  }
}

function mark(state: 'playing' | 'off') {
  if (typeof document !== 'undefined') document.documentElement.dataset.nature = state;
}

let nature: NatureSounds | null = null;

/** The app-wide nature soundscape (it shares the sound engine's AudioContext). */
export function getNatureSounds(): NatureSounds {
  nature ??= new NatureSounds();
  return nature;
}
