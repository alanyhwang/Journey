/**
 * Journey's sound engine (plan §3.12): every sound is synthesised with the Web Audio API —
 * filtered noise for paper and pencil, damped partials for wood — so there are no audio
 * files to load or license, playback is instant, and each play varies slightly so typing
 * never sounds robotic. A recorded sample can replace any recipe later without touching
 * callers (they only use `play(name)`).
 *
 * Browsers only allow audio after a user gesture; `unlock()` is called on the first
 * pointer/key event.
 */

export type SoundName =
  | 'wood' // wooden button clonk
  | 'tick' // soft felt tap for small buttons, calendar days, cards
  | 'pop' // felted flower bloom
  | 'thup' // something removed / stuck down
  | 'peel' // a sticker peeled off its sheet
  | 'tape' // a strip of washi tape torn off
  | 'jar' // the sunshine jar's lid twisting open
  | 'page' // journal page turn
  | 'calendar' // wall-calendar sheet flip
  | 'pencil' // typing: pencil on paper
  | 'eraser' // backspace: eraser rub
  | 'key' // typing: soft keyboard thock
  | 'key-back'
  | 'type' // typing: typewriter clack
  | 'type-back'
  | 'ding' // typewriter bell on Enter
  | 'purr' // meadow animals (phase 4)
  | 'chirp'
  | 'boop'
  | 'yip'
  | 'squeak';

type Ctx = AudioContext;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private volume = 0.6;

  private ensure(): Ctx | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(ctx.destination);
      // One second of white noise, reused (from a random offset) by every noisy sound.
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.noise = buffer;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** The shared AudioContext (created on demand), e.g. for the ambient music. */
  context(): Ctx | null {
    return this.ensure();
  }

  /** Call from a user gesture so later sounds are allowed to play. */
  unlock(): void {
    this.ensure();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master) this.master.gain.value = this.volume;
  }

  play(name: SoundName): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noise || ctx.state !== 'running') return;
    RECIPES[name](ctx, this.master, this.noise);
  }
}

// ── building blocks ──────────────────────────────────────────────────────────

interface NoiseOpts {
  at?: number;
  duration: number;
  type: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  q?: number;
  gain: number;
  attack?: number;
}

function noise(ctx: Ctx, out: AudioNode, buf: AudioBuffer, o: NoiseOpts) {
  const t = ctx.currentTime + (o.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = o.type;
  filter.frequency.setValueAtTime(o.freq, t);
  if (o.freqEnd) filter.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.duration);
  filter.Q.value = o.q ?? 1;
  const env = ctx.createGain();
  const attack = o.attack ?? 0.004;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(o.gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + o.duration);
  src.connect(filter).connect(env).connect(out);
  src.start(t, rand(0, 0.8), o.duration + 0.05);
}

interface ToneOpts {
  at?: number;
  type?: OscillatorType;
  freq: number;
  freqEnd?: number;
  duration: number;
  gain: number;
  /** Seconds to fade in (default 3 ms); a little longer avoids an audible click. */
  attack?: number;
}

function tone(ctx: Ctx, out: AudioNode, o: ToneOpts) {
  const t = ctx.currentTime + (o.at ?? 0);
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t);
  if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.duration);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(o.gain, t + (o.attack ?? 0.003));
  env.gain.exponentialRampToValueAtTime(0.0001, t + o.duration);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + o.duration + 0.05);
}

// ── recipes ──────────────────────────────────────────────────────────────────

type Recipe = (ctx: Ctx, out: AudioNode, buf: AudioBuffer) => void;

const RECIPES: Record<SoundName, Recipe> = {
  wood: (ctx, out, buf) => {
    // A soft, warm wooden "tok" — like tapping a wooden button with a fingertip.
    // Kept quiet and low on purpose: the first, brighter clonk was harsh and too loud.
    const f = rand(230, 270);
    tone(ctx, out, { freq: f, freqEnd: f * 0.92, duration: 0.11, gain: 0.15 });
    tone(ctx, out, { freq: f * 2.3, duration: 0.045, gain: 0.035 });
    noise(ctx, out, buf, { type: 'lowpass', freq: 900, q: 0.7, duration: 0.03, gain: 0.07 });
  },
  tick: (ctx, out, buf) => {
    // A soft felt tap: a warm, rounded note that dips slightly, a faint overtone and a tiny
    // muffled thud. Replaced a bright paper tick (high-passed hiss at ~3 kHz plus a 1.5 kHz
    // blip) that sounded sharp on every calendar day and card click.
    const f = rand(520, 580);
    tone(ctx, out, { freq: f, freqEnd: f * 0.86, duration: 0.09, gain: 0.11, attack: 0.006 });
    tone(ctx, out, { freq: f * 2, duration: 0.04, gain: 0.016, attack: 0.006 });
    noise(ctx, out, buf, { type: 'lowpass', freq: 750, q: 0.5, duration: 0.025, gain: 0.035 });
  },
  pop: (ctx, out) => {
    const f = rand(500, 560);
    tone(ctx, out, { freq: f, freqEnd: f * 1.9, duration: 0.11, gain: 0.32 });
    tone(ctx, out, { freq: f * 2, freqEnd: f * 3.6, duration: 0.07, gain: 0.08 });
  },
  thup: (ctx, out, buf) => {
    noise(ctx, out, buf, { type: 'lowpass', freq: 600, q: 0.8, duration: 0.07, gain: 0.35 });
    tone(ctx, out, { freq: 110, freqEnd: 70, duration: 0.08, gain: 0.25 });
  },
  jar: (ctx, out, buf) => {
    // A lid twisting open: a few soft grinding turns, then a little glass tink.
    for (let i = 0; i < 3; i++) {
      noise(ctx, out, buf, {
        type: 'bandpass',
        freq: rand(700, 1100),
        q: 2,
        duration: 0.06,
        gain: 0.1,
        attack: 0.02,
        at: i * 0.09,
      });
    }
    tone(ctx, out, { freq: 2600, duration: 0.25, gain: 0.05, at: 0.32 });
    tone(ctx, out, { freq: 3900, duration: 0.18, gain: 0.02, at: 0.32 });
  },
  peel: (ctx, out, buf) => {
    // Lifting a sticker off its backing: a short, soft, rising unstick.
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: 900,
      freqEnd: 2600,
      q: 1.2,
      duration: 0.12,
      gain: 0.12,
      attack: 0.03,
    });
  },
  tape: (ctx, out, buf) => {
    // Tearing washi tape: a few quick, papery crackles.
    const n = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      noise(ctx, out, buf, {
        type: 'bandpass',
        freq: rand(1800, 3000),
        q: 1.4,
        duration: rand(0.018, 0.03),
        gain: rand(0.08, 0.13),
        at: i * rand(0.025, 0.035),
      });
    }
  },
  page: (ctx, out, buf) => {
    // A paper swish that brightens as the page sweeps over, then a soft landing.
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: 500,
      freqEnd: 3200,
      q: 0.6,
      duration: 0.55,
      gain: 0.16,
      attack: 0.16,
    });
    noise(ctx, out, buf, {
      type: 'highpass',
      freq: 4000,
      q: 0.5,
      duration: 0.4,
      gain: 0.05,
      attack: 0.12,
      at: 0.05,
    });
    noise(ctx, out, buf, {
      type: 'lowpass',
      freq: 400,
      q: 0.7,
      duration: 0.08,
      gain: 0.12,
      at: 0.62,
    });
  },
  calendar: (ctx, out, buf) => {
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: 700,
      freqEnd: 2600,
      q: 0.7,
      duration: 0.35,
      gain: 0.13,
      attack: 0.08,
    });
    noise(ctx, out, buf, {
      type: 'highpass',
      freq: 3000,
      q: 0.7,
      duration: 0.02,
      gain: 0.12,
      at: 0.4,
    });
  },
  pencil: (ctx, out, buf) => {
    // Graphite on paper: a soft, mid-range stroke with a short follow-through.
    // (Swapped with the old eraser recipe after listening — this one reads as writing.)
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: rand(900, 1300),
      q: 0.8,
      duration: rand(0.12, 0.17),
      gain: 0.16,
      attack: 0.02,
    });
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: rand(1000, 1500),
      q: 0.8,
      duration: 0.1,
      gain: 0.1,
      attack: 0.02,
      at: 0.07,
    });
  },
  eraser: (ctx, out, buf) => {
    // Rubbing out: a short bright scrape, sometimes a second tiny one.
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: rand(2800, 4800),
      q: rand(0.7, 1.3),
      duration: rand(0.045, 0.085),
      gain: rand(0.12, 0.2),
    });
    if (Math.random() < 0.35) {
      noise(ctx, out, buf, {
        type: 'bandpass',
        freq: rand(3200, 5200),
        q: 1,
        duration: 0.03,
        gain: 0.08,
        at: rand(0.03, 0.05),
      });
    }
  },
  key: (ctx, out, buf) => {
    noise(ctx, out, buf, {
      type: 'lowpass',
      freq: rand(1000, 1500),
      q: 0.9,
      duration: 0.035,
      gain: 0.22,
    });
    tone(ctx, out, { freq: rand(170, 200), freqEnd: 110, duration: 0.045, gain: 0.18 });
  },
  'key-back': (ctx, out, buf) => {
    noise(ctx, out, buf, { type: 'lowpass', freq: 900, q: 0.9, duration: 0.04, gain: 0.22 });
    tone(ctx, out, { freq: 140, freqEnd: 90, duration: 0.05, gain: 0.2 });
  },
  type: (ctx, out, buf) => {
    noise(ctx, out, buf, {
      type: 'highpass',
      freq: rand(1800, 2400),
      q: 0.8,
      duration: 0.018,
      gain: 0.3,
    });
    noise(ctx, out, buf, {
      type: 'bandpass',
      freq: rand(1500, 1900),
      q: 4,
      duration: 0.04,
      gain: 0.18,
      at: 0.008,
    });
  },
  'type-back': (ctx, out, buf) => {
    noise(ctx, out, buf, { type: 'bandpass', freq: 1200, q: 3, duration: 0.05, gain: 0.25 });
  },
  ding: (ctx, out) => {
    tone(ctx, out, { freq: 2093, duration: 1.1, gain: 0.12 });
    tone(ctx, out, { freq: 4186, duration: 0.6, gain: 0.04 });
  },

  // ── meadow animals (phase 4): soft and short, never startling ──
  purr: (ctx, out, buf) => {
    // Low rumble with a ~23 Hz flutter.
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 230;
    const flutter = ctx.createGain();
    flutter.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rand(20, 26);
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(flutter.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.55, t + 0.15);
    env.gain.linearRampToValueAtTime(0.45, t + 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(lowpass).connect(flutter).connect(env).connect(out);
    src.start(t, rand(0, 0.05), 1);
    lfo.start(t);
    lfo.stop(t + 1);
  },
  chirp: (ctx, out) => {
    tone(ctx, out, {
      freq: rand(2500, 2800),
      freqEnd: rand(3600, 4000),
      duration: 0.06,
      gain: 0.09,
    });
    tone(ctx, out, {
      freq: rand(2700, 3000),
      freqEnd: rand(3900, 4300),
      duration: 0.06,
      gain: 0.08,
      at: 0.09,
    });
  },
  boop: (ctx, out) => {
    const f = rand(580, 660);
    tone(ctx, out, { freq: f, freqEnd: f * 0.68, duration: 0.13, gain: 0.13 });
    tone(ctx, out, { freq: f * 2, freqEnd: f * 1.36, duration: 0.07, gain: 0.025 });
  },
  yip: (ctx, out, buf) => {
    tone(ctx, out, {
      type: 'triangle',
      freq: rand(650, 750),
      freqEnd: rand(950, 1050),
      duration: 0.09,
      gain: 0.08,
    });
    noise(ctx, out, buf, { type: 'bandpass', freq: 1500, q: 2, duration: 0.05, gain: 0.04 });
  },
  squeak: (ctx, out) => {
    tone(ctx, out, {
      freq: rand(1700, 1900),
      freqEnd: rand(2500, 2700),
      duration: 0.07,
      gain: 0.07,
    });
  },
};

let engine: SoundEngine | null = null;

/** The app-wide engine (one AudioContext for the whole page). */
export function getSoundEngine(): SoundEngine {
  engine ??= new SoundEngine();
  return engine;
}
