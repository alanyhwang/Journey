export const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

export const SILENCE = 0.0001;
const DEFAULT_NOISE_ATTACK_S = 0.004;
const DEFAULT_TONE_ATTACK_S = 0.003;

export function createWhiteNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

interface NoiseBurst {
  at?: number;
  duration: number;
  type: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  q?: number;
  gain: number;
  attack?: number;
}

export function playNoise(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  burst: NoiseBurst,
) {
  const t = ctx.currentTime + (burst.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = burst.type;
  filter.frequency.setValueAtTime(burst.freq, t);
  if (burst.freqEnd)
    filter.frequency.exponentialRampToValueAtTime(burst.freqEnd, t + burst.duration);
  filter.Q.value = burst.q ?? 1;
  const env = ctx.createGain();
  const attack = burst.attack ?? DEFAULT_NOISE_ATTACK_S;
  env.gain.setValueAtTime(SILENCE, t);
  env.gain.linearRampToValueAtTime(burst.gain, t + attack);
  env.gain.exponentialRampToValueAtTime(SILENCE, t + burst.duration);
  src.connect(filter).connect(env).connect(out);
  src.start(t, randomBetween(0, 0.8), burst.duration + 0.05);
}

interface Tone {
  at?: number;
  type?: OscillatorType;
  freq: number;
  freqEnd?: number;
  duration: number;
  gain: number;
  attack?: number;
}

export function playTone(ctx: AudioContext, out: AudioNode, note: Tone) {
  const t = ctx.currentTime + (note.at ?? 0);
  const osc = ctx.createOscillator();
  osc.type = note.type ?? 'sine';
  osc.frequency.setValueAtTime(note.freq, t);
  if (note.freqEnd) osc.frequency.exponentialRampToValueAtTime(note.freqEnd, t + note.duration);
  const env = ctx.createGain();
  env.gain.setValueAtTime(SILENCE, t);
  env.gain.linearRampToValueAtTime(note.gain, t + (note.attack ?? DEFAULT_TONE_ATTACK_S));
  env.gain.exponentialRampToValueAtTime(SILENCE, t + note.duration);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + note.duration + 0.05);
}
