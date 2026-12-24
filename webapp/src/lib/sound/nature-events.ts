import { randomBetween, SILENCE } from './synth';

export type NatureEvent = 'chirp' | 'drop' | 'crackle' | 'gust';

export const EVENTS_PER_SECOND: Record<NatureEvent, number> = {
  chirp: 0.35,
  drop: 9,
  crackle: 3.5,
  gust: 0.12,
};

const LOUD_CRACKLE_LIKELIHOOD = 0.15;

export function eventsIn(
  seconds: number,
  perSecond: number,
  seasonWeight: number,
  random: () => number,
): number {
  const expected = seconds * perSecond * seasonWeight;
  const guaranteed = Math.floor(expected);
  return random() < expected - guaranteed ? guaranteed + 1 : guaranteed;
}

export function playBirdPhrase(ctx: AudioContext, out: AudioNode, t: number): void {
  const notes = 2 + Math.floor(Math.random() * 4);
  let pitch = randomBetween(2600, 4200);
  for (let i = 0; i < notes; i++) {
    const start = t + i * randomBetween(0.07, 0.13);
    const length = randomBetween(0.05, 0.1);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(
      pitch * randomBetween(1.15, 1.5),
      start + length * 0.6,
    );
    osc.frequency.exponentialRampToValueAtTime(pitch * randomBetween(0.85, 1), start + length);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(randomBetween(0.025, 0.05), start + 0.01);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, start + length);
    osc.connect(envelope).connect(out);
    osc.start(start);
    osc.stop(start + length + 0.02);
    pitch *= randomBetween(0.92, 1.1);
  }
}

export function playRaindrop(ctx: AudioContext, out: AudioNode, t: number): void {
  const osc = ctx.createOscillator();
  const pitch = randomBetween(1400, 3200);
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, t + 0.03);
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(randomBetween(0.006, 0.02), t);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, t + 0.035);
  osc.connect(envelope).connect(out);
  osc.start(t);
  osc.stop(t + 0.05);
}

export function playFireCrackle(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  t: number,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = randomBetween(1800, 5000);
  filter.Q.value = 0.9;
  const envelope = ctx.createGain();
  const length = randomBetween(0.004, 0.02);
  const loudest = Math.random() < LOUD_CRACKLE_LIKELIHOOD ? 0.45 : 0.2;
  envelope.gain.setValueAtTime(randomBetween(0.08, loudest), t);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, t + length);
  src.connect(filter).connect(envelope).connect(out);
  src.start(t, Math.random() * 3.5, length + 0.01);
}

export function swellLeafRustle(rustle: AudioParam, t: number): void {
  const length = randomBetween(1.5, 3.5);
  rustle.cancelScheduledValues(t);
  rustle.setValueAtTime(rustle.value, t);
  rustle.linearRampToValueAtTime(randomBetween(0.08, 0.16), t + length * 0.4);
  rustle.linearRampToValueAtTime(0, t + length);
}
