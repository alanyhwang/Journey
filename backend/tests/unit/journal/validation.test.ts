import { describe, expect, it } from 'vitest';

import { MAX_TEXT } from '../../../src/journal/constants';
import { gratitudeInputSchema, reframeInputSchema } from '../../../src/journal/validation';

describe('gratitudeInputSchema', () => {
  it('trims text and defaults the mood to unrated', () => {
    expect(gratitudeInputSchema.parse({ body: '  warm soup  ' })).toEqual({
      body: 'warm soup',
      moodRating: null,
      tags: [],
    });
  });

  it('rejects empty, whitespace-only and over-long entries', () => {
    expect(gratitudeInputSchema.safeParse({ body: '   ' }).success).toBe(false);
    expect(gratitudeInputSchema.safeParse({ body: 'x'.repeat(MAX_TEXT + 1) }).success).toBe(false);
  });

  it('only allows 0–5 whole flowers', () => {
    expect(gratitudeInputSchema.safeParse({ body: 'ok', moodRating: 6 }).success).toBe(false);
    expect(gratitudeInputSchema.safeParse({ body: 'ok', moodRating: 2.5 }).success).toBe(false);
    expect(gratitudeInputSchema.safeParse({ body: 'ok', moodRating: 0 }).success).toBe(true);
  });
});

describe('reframeInputSchema', () => {
  it('needs a situation; everything else is optional', () => {
    expect(reframeInputSchema.safeParse({ situation: '' }).success).toBe(false);
    expect(reframeInputSchema.parse({ situation: 'Meeting ran late' })).toEqual({
      situation: 'Meeting ran late',
      emotions: [],
      automaticThought: '',
      finalReframe: '',
      moodBefore: null,
      moodAfter: null,
      thinkingTraps: [],
      aiProvider: null,
      aiModel: null,
      aiTranscript: null,
      tags: [],
    });
  });

  it('accepts only known emotion chips and removes duplicates', () => {
    expect(reframeInputSchema.safeParse({ situation: 's', emotions: ['furious'] }).success).toBe(
      false,
    );
    expect(
      reframeInputSchema.parse({ situation: 's', emotions: ['sad', 'sad', 'tired'] }).emotions,
    ).toEqual(['sad', 'tired']);
  });
});
