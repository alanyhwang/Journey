import { and, between, eq } from 'drizzle-orm';

import { addDays, type IsoDate } from '../src/dates';
import { loadRootEnv } from '../src/load-env';
import {
  ANY_SEASON_GRATITUDES,
  AUTUMN_GRATITUDES,
  DEMO_REFRAMES,
  THANKSGIVING_GRATITUDES,
  WINTER_GRATITUDES,
} from './demo-content';
import { createSeededRandom } from './seeded-random';

loadRootEnv();

const { getCurrentUser } = await import('../src/auth/current-user');
const { getDb } = await import('../src/db');
const { journalDays } = await import('../src/db/schema');
const { createGratitudeEntry, createReframeEntry } = await import('../src/journal/entries');

const FIRST_SUNDAY = '2026-11-01';
const LAST_SATURDAY = '2026-12-05';
const THANKSGIVING = '2026-11-26';
const FIRST_WINTRY_DAY = '2026-11-27';
const DEFAULT_SEED = 2026;

const args = process.argv.slice(2);
const keepExistingDays = args.includes('--keep');
const replaceExistingDays = args.includes('--replace');
const random = createSeededRandom(seedFromArgs());

const drawAutumn = random.drawWithoutRepeats(AUTUMN_GRATITUDES);
const drawWinter = random.drawWithoutRepeats(WINTER_GRATITUDES);
const drawAnySeason = random.drawWithoutRepeats(ANY_SEASON_GRATITUDES);
const drawThanksgiving = random.drawWithoutRepeats(THANKSGIVING_GRATITUDES);
const drawReframe = random.drawWithoutRepeats(DEMO_REFRAMES);

function seedFromArgs(): number {
  const flagIndex = args.indexOf('--seed');
  return (flagIndex >= 0 && Number(args[flagIndex + 1])) || DEFAULT_SEED;
}

function planDays(keptDays: Set<IsoDate>): IsoDate[] {
  const planned: IsoDate[] = [];
  for (let sunday = FIRST_SUNDAY; sunday <= LAST_SATURDAY; sunday = addDays(sunday, 7)) {
    const week = Array.from({ length: 7 }, (_, offset) => addDays(sunday, offset));
    const writtenDayTarget = random.integerBetween(2, 4);
    const chosen = new Set(week.filter((day) => keptDays.has(day)));
    if (week.includes(THANKSGIVING)) chosen.add(THANKSGIVING);
    while (chosen.size < writtenDayTarget) chosen.add(random.pick(week));
    planned.push(...[...chosen].filter((day) => !keptDays.has(day)).sort());
  }
  return planned;
}

function gratitudeText(date: IsoDate, index: number): string {
  if (date === THANKSGIVING && index < 2) return drawThanksgiving();
  if (random.next() >= 0.45) return drawAnySeason();
  return date >= FIRST_WINTRY_DAY ? drawWinter() : drawAutumn();
}

function gratitudeMood(): number | null {
  return random.pickWeighted<number | null>([
    [5, 30],
    [4, 34],
    [3, 18],
    [2, 4],
    [null, 14],
  ]);
}

const user = await getCurrentUser();
const db = getDb();
const inDemoRange = and(
  eq(journalDays.userId, user.id),
  between(journalDays.date, FIRST_SUNDAY, LAST_SATURDAY),
);

async function writeGratitudes(date: IsoDate): Promise<number> {
  const total = random.integerBetween(1, 5);
  for (let index = 0; index < total; index++) {
    const body = gratitudeText(date, index);
    await createGratitudeEntry(user, date, { body, moodRating: gratitudeMood() });
  }
  return total;
}

async function writeReframe(date: IsoDate): Promise<void> {
  const demo = drawReframe();
  const isDraft = random.next() < 0.2;
  const moodBefore = random.integerBetween(1, 3);
  const aiHelp = demo.reflection && {
    thinkingTraps: isDraft ? [] : demo.traps,
    aiProvider: 'local' as const,
    aiModel: process.env.LOCAL_LLM_MODEL?.trim() || null,
    aiTranscript: [
      { role: 'assistant' as const, content: demo.reflection },
      ...(demo.answer ? [{ role: 'user' as const, content: demo.answer }] : []),
    ],
  };
  await createReframeEntry(user, date, {
    situation: demo.situation,
    emotions: demo.emotions,
    automaticThought: demo.thought,
    finalReframe: isDraft ? '' : demo.reframe,
    moodBefore,
    moodAfter: isDraft ? null : Math.min(5, moodBefore + random.integerBetween(1, 2)),
    ...(aiHelp || {}),
  });
}

async function writeReframes(date: IsoDate): Promise<number> {
  const total = random.pickWeighted([
    [0, 35],
    [1, 45],
    [2, 20],
  ]);
  for (let index = 0; index < total; index++) await writeReframe(date);
  return total;
}

const existing = await db.select({ date: journalDays.date }).from(journalDays).where(inDemoRange);
if (existing.length > 0 && !keepExistingDays && !replaceExistingDays) {
  console.error(
    `✗ ${existing.length} day(s) between ${FIRST_SUNDAY} and ${LAST_SATURDAY} already have entries.\n` +
      '  Run with --keep to leave those days as they are, or --replace to clear the range\n' +
      '  first (Dec 6 onwards is never touched).',
  );
  process.exit(1);
}
if (existing.length > 0 && !keepExistingDays) {
  await db.delete(journalDays).where(inDemoRange);
  console.log(`  cleared ${existing.length} existing day(s) in the range`);
}

const keptDays = new Set(keepExistingDays ? existing.map((day) => day.date) : []);
if (keptDays.size > 0) {
  console.log(`  keeping your entries on ${[...keptDays].sort().join(', ')}`);
}

const days = planDays(keptDays);
let gratitudeCount = 0;
let reframeCount = 0;
for (const date of days) {
  gratitudeCount += await writeGratitudes(date);
  reframeCount += await writeReframes(date);
}

console.log(
  `✓ Demo journal: ${days.length} days (${FIRST_SUNDAY} – ${LAST_SATURDAY}), ` +
    `${gratitudeCount} gratitudes, ${reframeCount} reframes.\n  Days: ${days.join(', ')}`,
);
process.exit(0);
