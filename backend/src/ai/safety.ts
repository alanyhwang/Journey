/**
 * Crisis check that doesn't rely on the model (plan §5.6). Small local models can be weak
 * at safety, so this runs in the app before any AI call: if what the writer typed suggests
 * self-harm, suicidal thoughts or abuse, the AI steps pause and a caring message with
 * crisis resources is shown instead. It errs on the side of care: a false alarm costs one
 * click ("I'm safe right now"), a miss could cost far more.
 */

export type CrisisKind = 'self_harm' | 'abuse';

export interface SafetyResult {
  flagged: boolean;
  kinds: CrisisKind[];
}

const SELF_HARM = [
  /\bkill(?:ing)? my ?self\b/,
  /\bsuicid(?:e|al)\b/,
  /\bend (?:it all|my life|things)\b/,
  /\btake my (?:own )?life\b/,
  /\b(?:want|wanted|wanting|going) to die\b/,
  /\bwish (?:i|i'd) (?:was|were|had) (?:dead|never been born)\b/,
  /\bbetter off (?:dead|without me)\b/,
  /\bdon'?t want to (?:be alive|live|exist|wake up)\b/,
  /\bno (?:reason|point) (?:to|in) (?:live|living|going on)\b/,
  /\bself[- ]?harm/,
  /\b(?:hurt|hurting|harm|harming|cut|cutting) my ?self\b/,
  /\boverdos(?:e|ing)\b/,
];

const ABUSE = [
  /\babus(?:e|ed|es|ing|ive)\b/,
  /\b(?:hits?|hitting|beats?|beating|chok(?:es|ed|ing)|strangl(?:es|ed|ing)) me\b/,
  /\bthreaten(?:s|ed|ing)? to (?:kill|hurt) me\b/,
  /\b(?:not|don'?t feel) safe at home\b/,
  /\bafraid for my (?:life|safety)\b/,
];

/** Lower-case, straighten apostrophes and collapse whitespace so the patterns stay simple. */
function normalise(text: string): string {
  return text.toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\s+/g, ' ');
}

export function checkSafety(...texts: (string | null | undefined)[]): SafetyResult {
  const text = normalise(texts.filter(Boolean).join(' \n '));
  const kinds: CrisisKind[] = [];
  if (SELF_HARM.some((p) => p.test(text))) kinds.push('self_harm');
  if (ABUSE.some((p) => p.test(text))) kinds.push('abuse');
  return { flagged: kinds.length > 0, kinds };
}

export interface CrisisResource {
  name: string;
  contact: string;
  /** Optional link (opens in a new tab). */
  url?: string;
}

/** US & Canada IANA zones: both have the 988 line. */
const NORTH_AMERICA =
  /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Juneau|Sitka|Nome|Adak|Boise|Detroit|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+|Menominee|Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Whitehorse|Yellowknife|Iqaluit|Swift_Current)|Pacific\/Honolulu|US\/.+|Canada\/.+)$/;

/**
 * Crisis resources for the writer's region, guessed from their timezone (plan §5.6:
 * region-aware, configurable). `CRISIS_RESOURCES` in .env (a JSON array of
 * { name, contact, url? }) replaces the built-in list entirely.
 */
export function crisisResources(
  timezone: string,
  kinds: CrisisKind[],
  configured?: CrisisResource[],
): CrisisResource[] {
  if (configured && configured.length > 0) return configured;

  const list: CrisisResource[] = [];
  if (NORTH_AMERICA.test(timezone)) {
    list.push({ name: '988 Suicide & Crisis Lifeline', contact: 'Call or text 988' });
    if (kinds.includes('abuse')) {
      list.push({
        name: 'National Domestic Violence Hotline (US)',
        contact: 'Call 1-800-799-7233 or text START to 88788',
      });
    }
  } else if (timezone === 'Europe/London' || timezone === 'Europe/Dublin') {
    list.push({ name: 'Samaritans', contact: 'Call 116 123 (free, any time)' });
  } else if (timezone.startsWith('Australia/')) {
    list.push({ name: 'Lifeline Australia', contact: 'Call 13 11 14' });
  } else if (timezone === 'Pacific/Auckland') {
    list.push({ name: 'Need to talk?', contact: 'Call or text 1737' });
  }
  list.push({
    name: 'Find a Helpline',
    contact: 'Free, confidential support lines in your country',
    url: 'https://findahelpline.com',
  });
  list.push({
    name: 'In immediate danger?',
    contact: 'Call your local emergency number',
  });
  return list;
}
