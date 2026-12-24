export const BEATS_PER_CHORD = 8;
const DENSITY_WAVE_BEATS = 48;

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

export const MELODY_SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

const MELODY_STEPS = [-2, -1, -1, 1, 1, 2, 0];

export const midiToFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function chordAt(beat: number) {
  const index = Math.floor(beat / BEATS_PER_CHORD) % PROGRESSION.length;
  return PROGRESSION[index]!;
}

export function nextMelodyIndex(previous: number, random: () => number): number {
  let next = previous + MELODY_STEPS[Math.floor(random() * MELODY_STEPS.length)]!;
  if (next < 1) next = 2;
  if (next > MELODY_SCALE.length - 3) next = MELODY_SCALE.length - 4;
  return next;
}

export function melodyDensity(beat: number): number {
  return 0.35 + 0.25 * Math.sin((beat / DENSITY_WAVE_BEATS) * Math.PI * 2);
}

export function melodyIndexInChord(
  chordNotes: readonly number[],
  random: () => number,
): number | null {
  const candidates = MELODY_SCALE.flatMap((note, index) =>
    chordNotes.some((chordNote) => (note - chordNote) % 12 === 0) ? [index] : [],
  );
  return candidates[Math.floor(random() * candidates.length)] ?? null;
}
