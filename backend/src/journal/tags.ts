import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

import { getDb, type Db } from '../db';
import { entries, entryTags, journalDays, tags } from '../db/schema';
import type { Owner } from './service';

/**
 * Tags (plan §3.10): typing `#family` in an entry tags it, and tags can also be added as
 * chips. Names are lowercased, so `#Family` and `#family` are one tag.
 */

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;

export const MAX_TAG_LENGTH = 30;
export const MAX_TAGS_PER_ENTRY = 12;

const TAG_CHARS = /^[\p{L}\p{N}_-]+$/u;

/** "#Family " → "family"; null when nothing usable is left. */
export function normaliseTag(raw: string): string | null {
  const name = raw.trim().replace(/^#+/, '').toLowerCase();
  if (!name || name.length > MAX_TAG_LENGTH || !TAG_CHARS.test(name)) return null;
  return name;
}

/** `#hashtags` in a piece of writing (not inside words, e.g. not "C#" or URLs' #anchors). */
export function extractHashtags(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(/(^|[^\p{L}\p{N}_/&#])#([\p{L}\p{N}_-]{1,30})/gu)) {
    const name = normaliseTag(match[2] ?? '');
    // A tag needs at least one letter, so "#1" (a ranking) isn't a tag.
    if (name && /\p{L}/u.test(name)) found.push(name);
  }
  return found;
}

export const tagListSchema = z
  .array(z.string().max(MAX_TAG_LENGTH + 1))
  .max(MAX_TAGS_PER_ENTRY * 2)
  .default([]);

/** Chips plus hashtags from the entry's text, de-duplicated and capped. */
export function tagsFor(chips: string[], ...texts: string[]): string[] {
  const all = [...chips.map(normaliseTag), ...texts.flatMap((t) => extractHashtags(t))].filter(
    (t): t is string => t !== null,
  );
  return [...new Set(all)].slice(0, MAX_TAGS_PER_ENTRY);
}

/** Replaces an entry's tags (creating any new tag names for the owner). */
export async function setEntryTags(
  tx: Executor,
  owner: Owner,
  entryId: string,
  names: string[],
): Promise<void> {
  await tx.delete(entryTags).where(eq(entryTags.entryId, entryId));
  if (names.length === 0) return;
  await tx
    .insert(tags)
    .values(names.map((name) => ({ userId: owner.id, name })))
    .onConflictDoNothing();
  const rows = await tx
    .select({ id: tags.id })
    .from(tags)
    .where(and(eq(tags.userId, owner.id), inArray(tags.name, names)));
  await tx
    .insert(entryTags)
    .values(rows.map((r) => ({ entryId, tagId: r.id })))
    .onConflictDoNothing();
}

/** Tag names per entry, alphabetical. */
export async function tagsOfEntries(
  tx: Executor,
  entryIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (entryIds.length === 0) return map;
  const rows = await tx
    .select({ entryId: entryTags.entryId, name: tags.name })
    .from(entryTags)
    .innerJoin(tags, eq(tags.id, entryTags.tagId))
    .where(inArray(entryTags.entryId, entryIds))
    .orderBy(asc(tags.name));
  for (const r of rows) map.set(r.entryId, [...(map.get(r.entryId) ?? []), r.name]);
  return map;
}

export interface TagCount {
  name: string;
  count: number;
}

/** The owner's tags that are in use, most used first. */
export async function listTags(owner: Owner): Promise<TagCount[]> {
  const rows = await getDb()
    .select({ name: tags.name, count: count(entryTags.entryId) })
    .from(tags)
    .innerJoin(entryTags, eq(entryTags.tagId, tags.id))
    .innerJoin(entries, eq(entries.id, entryTags.entryId))
    .innerJoin(journalDays, eq(journalDays.id, entries.journalDayId))
    .where(and(eq(tags.userId, owner.id), eq(journalDays.userId, owner.id)))
    .groupBy(tags.name)
    .orderBy(sql`count(${entryTags.entryId}) desc`, asc(tags.name));
  return rows.map((r) => ({ name: r.name, count: Number(r.count) }));
}
