import { playNoise, playTone, randomBetween, SILENCE } from './synth';

export type SoundName =
  | 'wood'
  | 'tick'
  | 'pop'
  | 'thup'
  | 'peel'
  | 'tape'
  | 'jar'
  | 'page'
  | 'calendar'
  | 'pencil'
  | 'eraser'
  | 'key'
  | 'key-back'
  | 'type'
  | 'type-back'
  | 'ding'
  | 'purr'
  | 'chirp'
  | 'boop'
  | 'yip'
  | 'squeak';

const JAR_LID_TWISTS = 3;
const PURR_FLUTTER_HZ = { min: 20, max: 26 };

type Recipe = (ctx: AudioContext, out: AudioNode, whiteNoise: AudioBuffer) => void;

export const SOUND_RECIPES: Record<SoundName, Recipe> = {
  wood: (ctx, out, whiteNoise) => {
    const f = randomBetween(230, 270);
    playTone(ctx, out, { freq: f, freqEnd: f * 0.92, duration: 0.11, gain: 0.15 });
    playTone(ctx, out, { freq: f * 2.3, duration: 0.045, gain: 0.035 });
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: 900,
      q: 0.7,
      duration: 0.03,
      gain: 0.07,
    });
  },
  tick: (ctx, out, whiteNoise) => {
    const f = randomBetween(520, 580);
    playTone(ctx, out, { freq: f, freqEnd: f * 0.86, duration: 0.09, gain: 0.11, attack: 0.006 });
    playTone(ctx, out, { freq: f * 2, duration: 0.04, gain: 0.016, attack: 0.006 });
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: 750,
      q: 0.5,
      duration: 0.025,
      gain: 0.035,
    });
  },
  pop: (ctx, out) => {
    const f = randomBetween(500, 560);
    playTone(ctx, out, { freq: f, freqEnd: f * 1.9, duration: 0.11, gain: 0.32 });
    playTone(ctx, out, { freq: f * 2, freqEnd: f * 3.6, duration: 0.07, gain: 0.08 });
  },
  thup: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: 600,
      q: 0.8,
      duration: 0.07,
      gain: 0.35,
    });
    playTone(ctx, out, { freq: 110, freqEnd: 70, duration: 0.08, gain: 0.25 });
  },
  jar: (ctx, out, whiteNoise) => {
    for (let twist = 0; twist < JAR_LID_TWISTS; twist++) {
      playNoise(ctx, out, whiteNoise, {
        type: 'bandpass',
        freq: randomBetween(700, 1100),
        q: 2,
        duration: 0.06,
        gain: 0.1,
        attack: 0.02,
        at: twist * 0.09,
      });
    }
    playTone(ctx, out, { freq: 2600, duration: 0.25, gain: 0.05, at: 0.32 });
    playTone(ctx, out, { freq: 3900, duration: 0.18, gain: 0.02, at: 0.32 });
  },
  peel: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: 900,
      freqEnd: 2600,
      q: 1.2,
      duration: 0.12,
      gain: 0.12,
      attack: 0.03,
    });
  },
  tape: (ctx, out, whiteNoise) => {
    const crackles = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < crackles; i++) {
      playNoise(ctx, out, whiteNoise, {
        type: 'bandpass',
        freq: randomBetween(1800, 3000),
        q: 1.4,
        duration: randomBetween(0.018, 0.03),
        gain: randomBetween(0.08, 0.13),
        at: i * randomBetween(0.025, 0.035),
      });
    }
  },
  page: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: 500,
      freqEnd: 3200,
      q: 0.6,
      duration: 0.55,
      gain: 0.16,
      attack: 0.16,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'highpass',
      freq: 4000,
      q: 0.5,
      duration: 0.4,
      gain: 0.05,
      attack: 0.12,
      at: 0.05,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: 400,
      q: 0.7,
      duration: 0.08,
      gain: 0.12,
      at: 0.62,
    });
  },
  calendar: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: 700,
      freqEnd: 2600,
      q: 0.7,
      duration: 0.35,
      gain: 0.13,
      attack: 0.08,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'highpass',
      freq: 3000,
      q: 0.7,
      duration: 0.02,
      gain: 0.12,
      at: 0.4,
    });
  },
  pencil: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: randomBetween(900, 1300),
      q: 0.8,
      duration: randomBetween(0.12, 0.17),
      gain: 0.16,
      attack: 0.02,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: randomBetween(1000, 1500),
      q: 0.8,
      duration: 0.1,
      gain: 0.1,
      attack: 0.02,
      at: 0.07,
    });
  },
  eraser: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: randomBetween(2800, 4800),
      q: randomBetween(0.7, 1.3),
      duration: randomBetween(0.045, 0.085),
      gain: randomBetween(0.12, 0.2),
    });
    if (Math.random() < 0.35) {
      playNoise(ctx, out, whiteNoise, {
        type: 'bandpass',
        freq: randomBetween(3200, 5200),
        q: 1,
        duration: 0.03,
        gain: 0.08,
        at: randomBetween(0.03, 0.05),
      });
    }
  },
  key: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: randomBetween(1000, 1500),
      q: 0.9,
      duration: 0.035,
      gain: 0.22,
    });
    playTone(ctx, out, {
      freq: randomBetween(170, 200),
      freqEnd: 110,
      duration: 0.045,
      gain: 0.18,
    });
  },
  'key-back': (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'lowpass',
      freq: 900,
      q: 0.9,
      duration: 0.04,
      gain: 0.22,
    });
    playTone(ctx, out, { freq: 140, freqEnd: 90, duration: 0.05, gain: 0.2 });
  },
  type: (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'highpass',
      freq: randomBetween(1800, 2400),
      q: 0.8,
      duration: 0.018,
      gain: 0.3,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: randomBetween(1500, 1900),
      q: 4,
      duration: 0.04,
      gain: 0.18,
      at: 0.008,
    });
  },
  'type-back': (ctx, out, whiteNoise) => {
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: 1200,
      q: 3,
      duration: 0.05,
      gain: 0.25,
    });
  },
  ding: (ctx, out) => {
    playTone(ctx, out, { freq: 2093, duration: 1.1, gain: 0.12 });
    playTone(ctx, out, { freq: 4186, duration: 0.6, gain: 0.04 });
  },

  purr: (ctx, out, whiteNoise) => {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = whiteNoise;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 230;
    const flutter = ctx.createGain();
    flutter.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = randomBetween(PURR_FLUTTER_HZ.min, PURR_FLUTTER_HZ.max);
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(flutter.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(SILENCE, t);
    env.gain.linearRampToValueAtTime(0.55, t + 0.15);
    env.gain.linearRampToValueAtTime(0.45, t + 0.6);
    env.gain.exponentialRampToValueAtTime(SILENCE, t + 0.9);
    src.connect(lowpass).connect(flutter).connect(env).connect(out);
    src.start(t, randomBetween(0, 0.05), 1);
    lfo.start(t);
    lfo.stop(t + 1);
  },
  chirp: (ctx, out) => {
    playTone(ctx, out, {
      freq: randomBetween(2500, 2800),
      freqEnd: randomBetween(3600, 4000),
      duration: 0.06,
      gain: 0.09,
    });
    playTone(ctx, out, {
      freq: randomBetween(2700, 3000),
      freqEnd: randomBetween(3900, 4300),
      duration: 0.06,
      gain: 0.08,
      at: 0.09,
    });
  },
  boop: (ctx, out) => {
    const f = randomBetween(580, 660);
    playTone(ctx, out, { freq: f, freqEnd: f * 0.68, duration: 0.13, gain: 0.13 });
    playTone(ctx, out, { freq: f * 2, freqEnd: f * 1.36, duration: 0.07, gain: 0.025 });
  },
  yip: (ctx, out, whiteNoise) => {
    playTone(ctx, out, {
      type: 'triangle',
      freq: randomBetween(650, 750),
      freqEnd: randomBetween(950, 1050),
      duration: 0.09,
      gain: 0.08,
    });
    playNoise(ctx, out, whiteNoise, {
      type: 'bandpass',
      freq: 1500,
      q: 2,
      duration: 0.05,
      gain: 0.04,
    });
  },
  squeak: (ctx, out) => {
    playTone(ctx, out, {
      freq: randomBetween(1700, 1900),
      freqEnd: randomBetween(2500, 2700),
      duration: 0.07,
      gain: 0.07,
    });
  },
};
