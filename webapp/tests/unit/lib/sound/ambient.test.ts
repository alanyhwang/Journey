import { describe, expect, it } from 'vitest';

import {
  chordAt,
  MELODY_SCALE,
  melodyDensity,
  melodyIndexInChord,
  midiToFreq,
  nextMelodyIndex,
  PROGRESSION,
} from '@/lib/sound/ambient-score';

describe('ambient music', () => {
  it('tunes to concert pitch', () => {
    expect(midiToFreq(69)).toBe(440);
    expect(midiToFreq(60)).toBeCloseTo(261.63, 1);
  });

  it('holds each chord for two bars and cycles the progression', () => {
    expect(chordAt(0).name).toBe('Fmaj7');
    expect(chordAt(7).name).toBe('Fmaj7');
    expect(chordAt(8).name).toBe('Em7');
    expect(chordAt(8 * PROGRESSION.length).name).toBe('Fmaj7');
  });

  it('keeps the melody to the C-major pentatonic (no clashing notes)', () => {
    const pentatonic = new Set([0, 2, 4, 7, 9]);
    for (const midi of MELODY_SCALE) expect(pentatonic.has(midi % 12)).toBe(true);
  });

  it('walks the melody in small steps and keeps it in range', () => {
    let index = 4;
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 2000; i++) {
      const next = nextMelodyIndex(index, random);
      expect(Math.abs(next - index)).toBeLessThanOrEqual(3);
      expect(next).toBeGreaterThanOrEqual(1);
      expect(next).toBeLessThanOrEqual(MELODY_SCALE.length - 3);
      index = next;
    }
  });

  it('leans on a note of the new chord when the chord changes', () => {
    const cMajor = [48, 52, 55];
    for (const roll of [0, 0.3, 0.6, 0.99]) {
      const index = melodyIndexInChord(cMajor, () => roll);
      expect([0, 4, 7]).toContain(MELODY_SCALE[index!]! % 12);
    }
    expect(melodyIndexInChord([], () => 0)).toBeNull();
  });

  it('breathes between quiet and busier passages', () => {
    const densities = Array.from({ length: 48 }, (_, beat) => melodyDensity(beat));
    expect(Math.min(...densities)).toBeGreaterThanOrEqual(0.0999);
    expect(Math.max(...densities)).toBeLessThanOrEqual(0.6001);
  });
});
