import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

import { getDb, type DbExecutor } from '../db';
import { entries, entryTags, journalDays, tags } from '../db/schema';
import type { Owner } from '../users/owner';

export const MAX_TAG_LENGTH = 30;
export const MAX_TAGS_PER_ENTRY = 12;

const TAG_CHARACTERS = /^[\p{L}\p{N}_-]+$/u;

export function normaliseTag(raw: string): string | null {
  const name = raw.trim().replace(/^#+/, '').toLowerCase();
  if (!name || name.length > MAX_TAG_LENGTH || !TAG_CHARACTERS.test(name)) return null;
  return name;
}

const HASHTAG_NOT_INSIDE_WORD_OR_URL = /(^|[^\p{L}\p{N}_/&#])#([\p{L}\p{N}_-]{1,30})/gu;
const CONTAINS_LETTER = /\p{L}/u;

export function extractHashtags(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(HASHTAG_NOT_INSIDE_WORD_OR_URL)) {
    const name = normaliseTag(match[2] ?? '');
    if (name && CONTAINS_LETTER.test(name)) found.push(name);
  }
  return found;
}

export const tagListSchema = z
  .array(z.string().max(MAX_TAG_LENGTH + 1))
  .max(MAX_TAGS_PER_ENTRY * 2)
  .default([]);

export function tagsFor(chips: string[], ...texts: string[]): string[] {
  const all = [...chips.map(normaliseTag), ...texts.flatMap((t) => extractHashtags(t))].filter(
    (t): t is string => t !== null,
  );
  return [...new Set(all)].slice(0, MAX_TAGS_PER_ENTRY);
}

export async function setEntryTags(
  tx: DbExecutor,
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

export async function tagsOfEntries(
  tx: DbExecutor,
  entryIds: string[],
): Promise<Map<string, string[]>> {
  const namesByEntry = new Map<string, string[]>();
  if (entryIds.length === 0) return namesByEntry;
  const rows = await tx
    .select({ entryId: entryTags.entryId, name: tags.name })
    .from(entryTags)
    .innerJoin(tags, eq(tags.id, entryTags.tagId))
    .where(inArray(entryTags.entryId, entryIds))
    .orderBy(asc(tags.name));
  for (const { entryId, name } of rows) {
    namesByEntry.set(entryId, [...(namesByEntry.get(entryId) ?? []), name]);
  }
  return namesByEntry;
}

export async function tagsOfEntry(tx: DbExecutor, entryId: string): Promise<string[]> {
  return (await tagsOfEntries(tx, [entryId])).get(entryId) ?? [];
}

export interface TagCount {
  name: string;
  count: number;
}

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
