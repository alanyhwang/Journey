import { midiToFreq } from './ambient-score';
import { SILENCE } from './synth';

const PAD_LEVEL = 0.045;
const PAD_DETUNE_CENTS = [-6, 6];
const TINE_SHIMMER_RATIO = 4.01;

export function playPad(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  notes: number[],
  length: number,
) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(PAD_LEVEL, t + 2);
  gain.gain.setValueAtTime(PAD_LEVEL, t + length - 0.5);
  gain.gain.linearRampToValueAtTime(0, t + length + 2.5);
  filter.connect(gain).connect(out);
  for (const midi of notes) {
    for (const detune of PAD_DETUNE_CENTS) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + length + 2.6);
    }
  }
}

export function playBass(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  midi: number,
  level: number,
) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = midiToFreq(midi);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENCE, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(SILENCE, t + 3.5);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + 3.6);
}

export function playMusicBox(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  midi: number,
  level: number,
) {
  const freq = midiToFreq(midi);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENCE, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(SILENCE, t + 1.8);
  gain.connect(out);
  for (const [ratio, amount] of [
    [1, 1],
    [TINE_SHIMMER_RATIO, 0.12],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    const partial = ctx.createGain();
    partial.gain.value = amount;
    osc.connect(partial).connect(gain);
    osc.start(t);
    osc.stop(t + 1.9);
  }
}

export function createReverbImpulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
    }
  }
  return buffer;
}
