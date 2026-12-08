import { and, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';

import { isIsoDate, type IsoDate } from '../dates';
import { getDb } from '../db';
import { entries, entryTags, journalDays, reframeDetails, tags, users } from '../db/schema';
import { seasonOfMonth, type Season } from '../rewards/rules';
import { HIGHLIGHT_START, HIGHLIGHT_STOP } from './constants';
import { JournalError } from './errors';
import type { Owner } from './service';
import { normaliseTag, tagsOfEntries } from './tags';

/**
 * Search (plan §3.11): Postgres full-text search across all entries — gratitude text, and a
 * reframe's situation, thought and kinder reframe — with filters for type, tag, mood, dates
 * and season. Words match as prefixes, so results appear while you type.
 */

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
  /**
   * A short excerpt. Matched words are wrapped in «…» (plain text, no HTML), so the page can
   * highlight them safely.
   */
  snippet: string;
  mood: number | null;
  tags: string[];
}

export interface SearchView {
  results: SearchResult[];
  /** More matched than were returned. */
  more: boolean;
  /** Something was asked (a query or a filter); otherwise these are the latest entries. */
  searched: boolean;
}

const LIMIT = 50;

/**
 * "cocoa bo" → `cocoa:* & bo:*` (every word must appear, each as a prefix). Only letters and
 * digits are kept, so the query can't be malformed; null when nothing is left.
 */
export function prefixQuery(q: string): string | null {
  const words =
    q
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.slice(0, 8) ?? [];
  return words.length > 0 ? words.map((w) => `${w}:*`).join(' & ') : null;
}

/** Months (1–12) of a season in this hemisphere. */
export function monthsOf(season: Season, hemisphere: 'northern' | 'southern'): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1).filter(
    (m) => seasonOfMonth(m, hemisphere) === season,
  );
}

export async function searchEntries(owner: Owner, input: SearchInput): Promise<SearchView> {
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) throw JournalError.fromZod(parsed.error);
  const f = parsed.data;
  const db = getDb();

  const query = prefixQuery(f.q);
  const tsquery = query ? sql`to_tsquery('english', ${query})` : null;
  // Everything searchable about an entry, for matching reframe fields and for the excerpt.
  const document = sql`${entries.body} || ' ' || coalesce(${reframeDetails.automaticThought}, '') || ' ' || coalesce(${reframeDetails.finalReframe}, '')`;
  const mood = sql<
    number | null
  >`coalesce(${entries.moodRating}, ${reframeDetails.moodAfter}, ${reframeDetails.moodBefore})`;

  const where: SQL[] = [eq(journalDays.userId, owner.id)];
  if (tsquery) {
    where.push(
      sql`(${entries.searchVector} @@ ${tsquery} or to_tsvector('english', coalesce(${reframeDetails.automaticThought}, '') || ' ' || coalesce(${reframeDetails.finalReframe}, '')) @@ ${tsquery})`,
    );
  }
  if (f.type) where.push(eq(entries.type, f.type));
  if (f.moodMin !== null) where.push(sql`${mood} >= ${f.moodMin}`);
  if (f.moodMax !== null) where.push(sql`${mood} <= ${f.moodMax}`);
  if (f.from) where.push(gte(journalDays.date, f.from));
  if (f.to) where.push(lte(journalDays.date, f.to));
  if (f.season) {
    const [user] = await db
      .select({ hemisphere: users.hemisphere })
      .from(users)
      .where(eq(users.id, owner.id));
    const months = monthsOf(f.season, user?.hemisphere ?? 'northern');
    where.push(inArray(sql<number>`extract(month from ${journalDays.date})::int`, months));
  }
  const tag = f.tag ? normaliseTag(f.tag) : null;
  if (f.tag) {
    where.push(
      sql`exists (select 1 from ${entryTags} join ${tags} on ${tags.id} = ${entryTags.tagId} where ${entryTags.entryId} = ${entries.id} and ${tags.name} = ${tag ?? ''})`,
    );
  }

  const snippet = tsquery
    ? sql<string>`ts_headline('english', ${document}, ${tsquery}, ${`StartSel=${HIGHLIGHT_START}, StopSel=${HIGHLIGHT_STOP}, MaxWords=28, MinWords=10, ShortWord=2, MaxFragments=2, FragmentDelimiter=" … "`})`
    : sql<string>`left(${entries.body}, 180)`;

  const rows = await db
    .select({
      entryId: entries.id,
      date: journalDays.date,
      type: entries.type,
      snippet,
      mood,
    })
    .from(entries)
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .leftJoin(reframeDetails, eq(reframeDetails.entryId, entries.id))
    .where(and(...where))
    .orderBy(
      ...(tsquery ? [desc(sql`ts_rank(${entries.searchVector}, ${tsquery})`)] : []),
      desc(journalDays.date),
      desc(entries.createdAt),
    )
    .limit(LIMIT + 1);

  const page = rows.slice(0, LIMIT);
  const tagMap = await tagsOfEntries(
    db,
    page.map((r) => r.entryId),
  );
  return {
    results: page.map((r) => ({
      ...r,
      snippet: r.snippet,
      mood: r.mood === null ? null : Number(r.mood),
      tags: tagMap.get(r.entryId) ?? [],
    })),
    more: rows.length > LIMIT,
    searched: Boolean(
      query ||
      f.type ||
      f.tag ||
      f.moodMin !== null ||
      f.moodMax !== null ||
      f.from ||
      f.to ||
      f.season,
    ),
  };
}
