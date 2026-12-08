import { describe, expect, it } from 'vitest';

import { summaryMessages } from '../../../src/ai/prompts';
import { buildInsights, type ReframeForInsight } from '../../../src/journal/insights';
import { gratitudeThemes } from '../../../src/journal/recap';
import { monthsOf, prefixQuery } from '../../../src/journal/search';
import { extractHashtags, normaliseTag, tagsFor } from '../../../src/journal/tags';

describe('tags', () => {
  it('normalise names: lowercase, no #, letters/digits/_/- only', () => {
    expect(normaliseTag('#Family')).toBe('family');
    expect(normaliseTag('  Self-care ')).toBe('self-care');
    expect(normaliseTag('two words')).toBeNull();
    expect(normaliseTag('#')).toBeNull();
    expect(normaliseTag('x'.repeat(31))).toBeNull();
  });

  it('finds #hashtags in writing, not inside words, links or rankings', () => {
    expect(extractHashtags('Dinner with #Family and #friends! #café')).toEqual([
      'family',
      'friends',
      'café',
    ]);
    expect(extractHashtags('I code in C# and read https://x.org/#top, came #1')).toEqual([]);
  });

  it('combine chips and hashtags without duplicates', () => {
    expect(tagsFor(['Family', 'walks'], 'a #walks day', 'with #family')).toEqual([
      'family',
      'walks',
    ]);
  });
});

describe('search', () => {
  it('turns what you type into a safe prefix query', () => {
    expect(prefixQuery('Cocoa bo')).toBe('cocoa:* & bo:*');
    expect(prefixQuery("it's (a) & | !test")).toBe('it:* & s:* & a:* & test:*');
    expect(prefixQuery('  !! ')).toBeNull();
  });

  it('knows each season’s months in both hemispheres', () => {
    expect(monthsOf('winter', 'northern')).toEqual([1, 2, 12]);
    expect(monthsOf('winter', 'southern')).toEqual([6, 7, 8]);
  });
});

describe('monthly recap', () => {
  it('finds gratitude themes that come up more than once', () => {
    const themes = gratitudeThemes([
      'Cocoa with Mum after the walk',
      'A long walk in the frost with mum',
      'Cocoa and a good book',
      'The dog’s happy wiggle',
    ]);
    expect(themes.slice(0, 3)).toEqual(['cocoa', 'mum', 'walk']);
    expect(themes).not.toContain('the');
  });

  it('keeps the AI summary request short, oldest first', () => {
    const [message] = summaryMessages('December 2026', [
      { date: '2026-12-01', type: 'gratitude', body: 'tea', reframe: null },
      { date: '2026-12-02', type: 'reframe', body: 'x'.repeat(1000), reframe: 'kinder' },
    ]);
    expect(message!.content).toContain('2026-12-01 · grateful for: tea');
    expect(message!.content).toContain('→ kinder view: kinder');
    expect(message!.content.length).toBeLessThan(800);
  });
});

describe('insights', () => {
  const r = (over: Partial<ReframeForInsight>): ReframeForInsight => ({
    entryId: Math.random().toString(36),
    date: '2026-12-01',
    thought: 'thought',
    reframe: 'reframe',
    moodBefore: null,
    moodAfter: null,
    complete: true,
    traps: [],
    ...over,
  });

  it('counts traps, picks the best reframes and notices trends', () => {
    const view = buildInsights(
      [
        r({
          traps: ['mind-reading'],
          date: '2026-12-01',
          moodBefore: 1,
          moodAfter: 4,
          reframe: 'best',
        }),
        r({ traps: ['mind-reading'], date: '2026-11-20', moodBefore: 2, moodAfter: 3 }),
        r({ traps: ['mind-reading', 'catastrophising'], date: '2026-08-01' }),
        r({ traps: ['catastrophising'], date: '2026-07-20' }),
        r({ traps: ['catastrophising'], date: '2026-07-10', complete: false, reframe: '' }),
      ],
      '2026-12-07',
    );
    // Equal counts keep the catalog's order.
    expect(view.noticed.map((t) => [t.id, t.count])).toEqual([
      ['mind-reading', 3],
      ['catastrophising', 3],
    ]);
    const mind = view.noticed.find((t) => t.id === 'mind-reading')!;
    expect(mind.best[0]).toMatchObject({ reframe: 'best', lift: 3 });
    expect(view.averageLift).toBe(2);
    expect(view.trends).toEqual([
      'Mind reading has come up more lately. Noticing it is the first step.',
      'You’ve caught yourself in catastrophising less often lately 🌱',
    ]);
    expect(view.others.length).toBe(10);
  });
});
