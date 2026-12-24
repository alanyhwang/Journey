export const MAX_TAGS = 12;
const MAX_TAG_LENGTH = 30;
const ALLOWED_TAG = /^[\p{L}\p{N}_-]+$/u;

export function normaliseTag(raw: string): string | null {
  const name = raw.trim().replace(/^#+/, '').toLowerCase();
  return name.length <= MAX_TAG_LENGTH && ALLOWED_TAG.test(name) ? name : null;
}
