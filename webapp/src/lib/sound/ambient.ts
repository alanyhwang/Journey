/**
 * Cozy ambient music (plan §3.12, D22): an original piece generated live with the Web
 * Audio API, so there's no audio file to load or license and it never loops identically.
 *
 *   - warm pads on a slow progression in C major (Fmaj7 → Em7 → Dm7 → Cmaj7, then
 *     Am7 → Dm7 → G7sus4 → Cmaj7), two bars per chord at 66 BPM;
 *   - a soft bass note under each chord;
 *   - a wandering music-box melody on the C-major pentatonic, denser and sparser in slow
 *     waves, with the odd high sparkle;
 *   - everything through a gentle low-pass and a small generated reverb.
 *
 * Notes are scheduled slightly ahead on the audio clock (the usual "look-ahead" pattern),
 * so timing stays steady even if the page is busy. It fades in and out, and pauses while
 * the tab is hidden.
 */

import { getSoundEngine } from './engine';

const BPM = 66;
const BEAT = 60 / BPM;
const BEATS_PER_CHORD = 8;
const LOOKAHEAD_S = 0.6;
const TICK_MS = 120;

/** Chords as MIDI notes (pad voicing) plus a bass root. */
export const PROGRESSION: { name: string; pad: number[]; bass: number }[] = [
  { name: 'Fmaj7', pad: [53, 57, 60, 64], bass: 41 },
  { name: 'Em7', pad: [52, 55, 59, 62], bass: 40 },
  { name: 'Dm7', pad: [50, 57, 60, 65], bass: 38 },
  { name: 'Cmaj7', pad: [48, 55, 59, 64], bass: 36 },
  { name: 'Am7', pad: [52, 55, 57, 60], bass: 45 },
  { name: 'Dm7', pad: [50, 57, 60, 65], bass: 38 },
  { name: 'G7sus4', pad: [55, 60, 62, 65], bass: 43 },
  { name: 'Cmaj7', pad: [48, 55, 59, 64], bass: 36 },
];

/** C-major pentatonic from C5 to C7: the music box's notes. */
export const MELODY_SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

export const midiToFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** The chord playing on a given beat. */
export function chordAt(beat: number) {
  const index = Math.floor(beat / BEATS_PER_CHORD) % PROGRESSION.length;
  return PROGRESSION[index]!;
}

/**
 * The music box's next note: a small step from the last one (a gentle random walk), kept
 * in the middle of the range so it doesn't drift to the extremes.
 */
export function nextMelodyIndex(previous: number, random: () => number): number {
  const steps = [-2, -1, -1, 1, 1, 2, 0];
  let next = previous + steps[Math.floor(random() * steps.length)]!;
  if (next < 1) next = 2;
  if (next > MELODY_SCALE.length - 3) next = MELODY_SCALE.length - 4;
  return next;
}

/** How busy the melody is on a beat: slow waves between quiet and chatty (0.1–0.6). */
export function melodyDensity(beat: number): number {
  return 0.35 + 0.25 * Math.sin((beat / 48) * Math.PI * 2);
}

class AmbientMusic {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private bus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextBeatTime = 0;
  private beat = 0;
  private melody = 4;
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

  get playing(): boolean {
    return this.timer !== null;
  }

  /** The music sits well under the UI sounds: full volume is still gentle. */
  private level() {
    return this.volume * 0.3;
  }

  private refresh() {
    if (this.enabled && !this.hidden) this.start();
    else this.stop();
  }

  private build(ctx: AudioContext) {
    const output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);

    // Instruments → mellow low-pass → dry + reverb.
    const bus = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 3200;
    bus.connect(tone);

    const dry = ctx.createGain();
    dry.gain.value = 0.75;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(ctx, 3.2);
    tone.connect(dry).connect(output);
    tone.connect(reverb).connect(wet).connect(output);

    this.output = output;
    this.bus = bus;
  }

  private start() {
    if (this.timer) return;
    const ctx = getSoundEngine().context();
    if (!ctx) return;
    if (this.ctx !== ctx) {
      this.ctx = ctx;
      this.build(ctx);
    }
    const output = this.output!;
    const now = ctx.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.linearRampToValueAtTime(this.level(), now + 3); // fade in
    // Start on a chord boundary so the pads always enter with a full chord.
    this.beat = Math.ceil(this.beat / BEATS_PER_CHORD) * BEATS_PER_CHORD;
    this.nextBeatTime = now + 0.1;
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
    this.output.gain.linearRampToValueAtTime(0, now + 1.5); // fade out; notes ring off
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return; // waits for the first click to unlock audio
    mark('playing');
    if (this.nextBeatTime < ctx.currentTime) this.nextBeatTime = ctx.currentTime + 0.05;
    while (this.nextBeatTime < ctx.currentTime + LOOKAHEAD_S) {
      this.playBeat(this.beat, this.nextBeatTime);
      this.beat++;
      this.nextBeatTime += BEAT;
    }
  }

  private playBeat(beat: number, t: number) {
    const ctx = this.ctx!;
    const bus = this.bus!;
    const chord = chordAt(beat);
    const inChord = beat % BEATS_PER_CHORD;

    if (inChord === 0) {
      pad(ctx, bus, t, chord.pad, BEAT * BEATS_PER_CHORD);
      bassNote(ctx, bus, t, chord.bass, 0.16);
    } else if (inChord === 4 && Math.random() < 0.6) {
      bassNote(ctx, bus, t, chord.bass + 7, 0.08); // a soft fifth halfway through
    }

    // Music box: up to two eighth notes per beat, more or fewer in slow waves.
    const density = melodyDensity(beat);
    for (const half of [0, 0.5]) {
      if (Math.random() > density * (half ? 0.55 : 1)) continue;
      // On a chord change, lean towards a note of the new chord.
      if (inChord === 0 && half === 0) {
        const tones = MELODY_SCALE.map((m, i) => [m, i] as const).filter(([m]) =>
          chord.pad.some((p) => (m - p) % 12 === 0),
        );
        const pick = tones[Math.floor(Math.random() * tones.length)];
        if (pick) this.melody = pick[1];
      } else {
        this.melody = nextMelodyIndex(this.melody, Math.random);
      }
      const when = t + half * BEAT + (Math.random() - 0.5) * 0.02; // a little human
      musicBox(ctx, bus, when, MELODY_SCALE[this.melody]!, 0.05 + Math.random() * 0.035);
    }

    if (Math.random() < 0.035) {
      const sparkle = MELODY_SCALE[MELODY_SCALE.length - 1 - Math.floor(Math.random() * 3)]!;
      musicBox(ctx, bus, t + BEAT * 0.75, sparkle, 0.025);
    }
  }
}

/** Marks the page while music plays (handy for styling and tests). */
function mark(state: 'playing' | 'off') {
  if (typeof document !== 'undefined') document.documentElement.dataset.ambient = state;
}

// ── instruments ──────────────────────────────────────────────────────────────

/** Warm pad: two slightly detuned triangles per note, slow swell and release. */
function pad(ctx: AudioContext, out: AudioNode, t: number, notes: number[], length: number) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.045, t + 2);
  gain.gain.setValueAtTime(0.045, t + length - 0.5);
  gain.gain.linearRampToValueAtTime(0, t + length + 2.5);
  filter.connect(gain).connect(out);
  for (const midi of notes) {
    for (const detune of [-6, 6]) {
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

/** Round bass: a sine with a soft pluck and a long decay. */
function bassNote(ctx: AudioContext, out: AudioNode, t: number, midi: number, level: number) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = midiToFreq(midi);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + 3.6);
}

/** Music box: a bright sine with a faint high partial, plucked and fading. */
function musicBox(ctx: AudioContext, out: AudioNode, t: number, midi: number, level: number) {
  const freq = midiToFreq(midi);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  gain.connect(out);
  for (const [ratio, amount] of [
    [1, 1],
    [4.01, 0.12], // the tine's shimmer, slightly inharmonic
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

/** A small room: stereo decaying noise as the reverb's impulse response. */
function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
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

let music: AmbientMusic | null = null;

/** The app-wide ambient music (it shares the sound engine's AudioContext). */
export function getAmbientMusic(): AmbientMusic {
  music ??= new AmbientMusic();
  return music;
}
