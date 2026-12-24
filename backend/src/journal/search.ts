import { and, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';

import { isIsoDate, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, entryTags, journalDays, reframeDetails, tags, users } from '../db/schema';
import { seasonOfMonth, type Season } from '../rewards/rules';
import { HIGHLIGHT_START, HIGHLIGHT_STOP } from './constants';
import type { Owner } from '../users/owner';
import { parseInput } from '../validation';
import { normaliseTag, tagsOfEntries } from './tags';

export const searchSchema = z.object({
  q: z.string().max(200).default(''),
  type: z.enum(['gratitude', 'reframe']).nullable().default(null),
  tag: z.string().max(40).nullable().default(null),
  moodMin: z.number().int().min(0).max(5).nullable().default(null),
  moodMax: z.number().int().min(0).max(5).nullable().default(null),
  from: z.string().refine(isIsoDate).nullable().default(null),
  to: z.string().refine(isIsoDate).nullable().default(null),
  season: z.enum(['winter', 'spring', 'summer', 'autumn']).nullable().default(null),
});
export type SearchInput = z.input<typeof searchSchema>;

export interface SearchResult {
  entryId: string;
  date: IsoDate;
  type: 'gratitude' | 'reframe';
  snippet: string;
  mood: number | null;
  tags: string[];
}

export interface SearchView {
  results: SearchResult[];
  more: boolean;
  searched: boolean;
}

const MAX_RESULTS = 50;
const MAX_QUERY_WORDS = 8;
const UNSEARCHED_SNIPPET_LENGTH = 180;
const HIGHLIGHT_OPTIONS = `StartSel=${HIGHLIGHT_START}, StopSel=${HIGHLIGHT_STOP}, MaxWords=28, MinWords=10, ShortWord=2, MaxFragments=2, FragmentDelimiter=" … "`;

export function prefixQuery(text: string): string | null {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length === 0) return null;
  return words
    .slice(0, MAX_QUERY_WORDS)
    .map((word) => `${word}:*`)
    .join(' & ');
}

export function monthsOf(season: Season, hemisphere: 'northern' | 'southern'): number[] {
  return Array.from({ length: 12 }, (_, index) => index + 1).filter(
    (month) => seasonOfMonth(month, hemisphere) === season,
  );
}

type SearchFilters = z.output<typeof searchSchema>;

const reframeText = sql`coalesce(${reframeDetails.automaticThought}, '') || ' ' || coalesce(${reframeDetails.finalReframe}, '')`;
const searchableText = sql`${entries.body} || ' ' || ${reframeText}`;
const shownMood = sql<
  number | null
>`coalesce(${entries.moodRating}, ${reframeDetails.moodAfter}, ${reframeDetails.moodBefore})`;

async function writtenInSeason(owner: Owner, season: Season): Promise<SQL> {
  const [user] = await getDb()
    .select({ hemisphere: users.hemisphere })
    .from(users)
    .where(eq(users.id, owner.id));
  const months = monthsOf(season, user?.hemisphere ?? 'northern');
  return inArray(sql<number>`extract(month from ${journalDays.date})::int`, months);
}

function hasTag(rawTag: string): SQL {
  const name = normaliseTag(rawTag) ?? '';
  return sql`exists (select 1 from ${entryTags} join ${tags} on ${tags.id} = ${entryTags.tagId} where ${entryTags.entryId} = ${entries.id} and ${tags.name} = ${name})`;
}

async function searchConditions(
  owner: Owner,
  filters: SearchFilters,
  tsquery: SQL | null,
): Promise<SQL[]> {
  const conditions: SQL[] = [eq(journalDays.userId, owner.id)];
  if (tsquery) {
    conditions.push(
      sql`(${entries.searchVector} @@ ${tsquery} or to_tsvector('english', ${reframeText}) @@ ${tsquery})`,
    );
  }
  if (filters.type) conditions.push(eq(entries.type, filters.type));
  if (filters.moodMin !== null) conditions.push(sql`${shownMood} >= ${filters.moodMin}`);
  if (filters.moodMax !== null) conditions.push(sql`${shownMood} <= ${filters.moodMax}`);
  if (filters.from) conditions.push(gte(journalDays.date, filters.from));
  if (filters.to) conditions.push(lte(journalDays.date, filters.to));
  if (filters.season) conditions.push(await writtenInSeason(owner, filters.season));
  if (filters.tag) conditions.push(hasTag(filters.tag));
  return conditions;
}

function isSearching(filters: SearchFilters, query: string | null): boolean {
  const { type, tag, moodMin, moodMax, from, to, season } = filters;
  return Boolean(
    query || type || tag || moodMin !== null || moodMax !== null || from || to || season,
  );
}

export async function searchEntries(owner: Owner, input: SearchInput): Promise<SearchView> {
  const filters = parseInput(searchSchema, input);
  const db = getDb();
  const query = prefixQuery(filters.q);
  const tsquery = query ? sql`to_tsquery('english', ${query})` : null;

  const snippet = tsquery
    ? sql<string>`ts_headline('english', ${searchableText}, ${tsquery}, ${HIGHLIGHT_OPTIONS})`
    : sql<string>`left(${entries.body}, ${sql.raw(String(UNSEARCHED_SNIPPET_LENGTH))})`;
  const bestMatchFirst = tsquery ? [desc(sql`ts_rank(${entries.searchVector}, ${tsquery})`)] : [];

  const rows = await db
    .select({
      entryId: entries.id,
      date: journalDays.date,
      type: entries.type,
      snippet,
      mood: shownMood,
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(and(...(await searchConditions(owner, filters, tsquery))))
    .orderBy(...bestMatchFirst, desc(journalDays.date), desc(entries.createdAt))
    .limit(MAX_RESULTS + 1);

  const page = rows.slice(0, MAX_RESULTS);
  const tagsByEntry = await tagsOfEntries(
    db,
    page.map((row) => row.entryId),
  );
  return {
    results: page.map((row) => ({
      ...row,
      mood: row.mood === null ? null : Number(row.mood),
      tags: tagsByEntry.get(row.entryId) ?? [],
    })),
    more: rows.length > MAX_RESULTS,
    searched: isSearching(filters, query),
  };
}
