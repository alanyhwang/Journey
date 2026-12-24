import { createReverbImpulse, playBass, playMusicBox, playPad } from './ambient-instruments';
import {
  BEATS_PER_CHORD,
  chordAt,
  MELODY_SCALE,
  melodyDensity,
  melodyIndexInChord,
  nextMelodyIndex,
} from './ambient-score';
import { BackgroundSound } from './background-sound';

const BPM = 66;
const BEAT_S = 60 / BPM;
const LOOKAHEAD_S = 0.6;
const HALF_CHORD_BEAT = BEATS_PER_CHORD / 2;
const FIFTH_SEMITONES = 7;
const OFFBEAT_LIKELIHOOD = 0.55;
const HUMAN_TIMING_SPREAD_S = 0.02;
const SPARKLE_LIKELIHOOD = 0.035;
const SPARKLE_NOTE_COUNT = 3;

class AmbientMusic extends BackgroundSound {
  private instruments: GainNode | null = null;
  private nextBeatTime = 0;
  private beat = 0;
  private melodyIndex = 4;

  constructor() {
    super({ marker: 'ambient', loudness: 0.3, fadeInS: 3, fadeOutS: 1.5 });
  }

  protected build(ctx: AudioContext, output: GainNode): void {
    const instruments = ctx.createGain();
    const mellowTone = ctx.createBiquadFilter();
    mellowTone.type = 'lowpass';
    mellowTone.frequency.value = 3200;
    instruments.connect(mellowTone);

    const dry = ctx.createGain();
    dry.gain.value = 0.75;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    const reverb = ctx.createConvolver();
    reverb.buffer = createReverbImpulse(ctx, 3.2);
    mellowTone.connect(dry).connect(output);
    mellowTone.connect(reverb).connect(wet).connect(output);

    this.instruments = instruments;
  }

  protected resetSchedule(now: number): void {
    const nextChordStart = Math.ceil(this.beat / BEATS_PER_CHORD) * BEATS_PER_CHORD;
    this.beat = nextChordStart;
    this.nextBeatTime = now + 0.1;
  }

  protected scheduleAhead(ctx: AudioContext): void {
    if (!this.instruments) return;
    if (this.nextBeatTime < ctx.currentTime) this.nextBeatTime = ctx.currentTime + 0.05;
    while (this.nextBeatTime < ctx.currentTime + LOOKAHEAD_S) {
      this.playHarmony(ctx, this.instruments, this.beat, this.nextBeatTime);
      this.playMelody(ctx, this.instruments, this.beat, this.nextBeatTime);
      this.beat++;
      this.nextBeatTime += BEAT_S;
    }
  }

  private playHarmony(ctx: AudioContext, out: AudioNode, beat: number, t: number): void {
    const chord = chordAt(beat);
    const beatInChord = beat % BEATS_PER_CHORD;
    if (beatInChord === 0) {
      playPad(ctx, out, t, chord.pad, BEAT_S * BEATS_PER_CHORD);
      playBass(ctx, out, t, chord.bass, 0.16);
    } else if (beatInChord === HALF_CHORD_BEAT && Math.random() < 0.6) {
      playBass(ctx, out, t, chord.bass + FIFTH_SEMITONES, 0.08);
    }
  }

  private playMelody(ctx: AudioContext, out: AudioNode, beat: number, t: number): void {
    const density = melodyDensity(beat);
    const startsChord = beat % BEATS_PER_CHORD === 0;
    for (const eighth of [0, 0.5]) {
      const likelihood = eighth === 0 ? density : density * OFFBEAT_LIKELIHOOD;
      if (Math.random() > likelihood) continue;
      this.melodyIndex =
        startsChord && eighth === 0
          ? (melodyIndexInChord(chordAt(beat).pad, Math.random) ?? this.melodyIndex)
          : nextMelodyIndex(this.melodyIndex, Math.random);
      const humanized = t + eighth * BEAT_S + (Math.random() - 0.5) * HUMAN_TIMING_SPREAD_S;
      const level = 0.05 + Math.random() * 0.035;
      playMusicBox(ctx, out, humanized, MELODY_SCALE[this.melodyIndex]!, level);
    }

    if (Math.random() < SPARKLE_LIKELIHOOD) {
      const fromTop = 1 + Math.floor(Math.random() * SPARKLE_NOTE_COUNT);
      const sparkle = MELODY_SCALE[MELODY_SCALE.length - fromTop]!;
      playMusicBox(ctx, out, t + BEAT_S * 0.75, sparkle, 0.025);
    }
  }
}

let music: AmbientMusic | null = null;

export function getAmbientMusic(): AmbientMusic {
  music ??= new AmbientMusic();
  return music;
}
