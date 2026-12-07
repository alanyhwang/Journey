import { describe, expect, it } from 'vitest';

import { isLocalUrl } from '../../../src/ai/local-url';
import { checkSafety, crisisResources } from '../../../src/ai/safety';

describe('crisis check (plan §5.6)', () => {
  it.each([
    'I just want to die',
    'Sometimes I think everyone would be better off without me',
    'I’ve been thinking about suicide',
    'I don’t want to be alive anymore',
    'I cut myself last night',
    'I keep thinking about ending my life… I want to end it all',
  ])('flags self-harm: %s', (text) => {
    expect(checkSafety(text)).toEqual({ flagged: true, kinds: ['self_harm'] });
  });

  it.each(['He hits me when he’s angry', 'My partner is abusive', 'I don’t feel safe at home'])(
    'flags abuse: %s',
    (text) => {
      expect(checkSafety(text).kinds).toContain('abuse');
    },
  );

  it.each([
    'This deadline is killing me',
    'I could die of embarrassment',
    'My presentation got cut short',
    'I hit a wall with this project',
    'I felt dead tired after work',
  ])('does not flag everyday phrases: %s', (text) => {
    expect(checkSafety(text).flagged).toBe(false);
  });

  it('checks every field together and ignores empty ones', () => {
    expect(checkSafety('A rough meeting', null, undefined, 'I want to die').flagged).toBe(true);
  });
});

describe('crisis resources', () => {
  const names = (tz: string, kinds: ('self_harm' | 'abuse')[] = ['self_harm']) =>
    crisisResources(tz, kinds).map((r) => r.name);

  it('picks a regional line from the timezone, and always the international directory', () => {
    expect(names('America/Los_Angeles')[0]).toBe('988 Suicide & Crisis Lifeline');
    expect(names('America/Toronto')[0]).toBe('988 Suicide & Crisis Lifeline');
    expect(names('Europe/London')[0]).toBe('Samaritans');
    expect(names('Australia/Sydney')[0]).toBe('Lifeline Australia');
    expect(names('Asia/Tokyo')[0]).toBe('Find a Helpline');
    for (const tz of ['America/New_York', 'Europe/Berlin', 'UTC']) {
      expect(names(tz)).toContain('Find a Helpline');
      expect(names(tz)).toContain('In immediate danger?');
    }
  });

  it('adds an abuse hotline where one is known', () => {
    expect(names('America/Chicago', ['abuse'])).toContain(
      'National Domestic Violence Hotline (US)',
    );
  });

  it('uses the configured list instead when there is one', () => {
    const custom = [{ name: 'My line', contact: '123' }];
    expect(crisisResources('Europe/London', ['self_harm'], custom)).toEqual(custom);
  });
});

describe('local vs cloud base URLs (plan §5.4)', () => {
  it.each([
    'http://localhost:11434/v1',
    'http://127.0.0.1:1234/v1',
    'http://host.docker.internal:11434/v1',
    'http://192.168.1.20:8080/v1',
    'http://10.0.0.5/v1',
    'http://172.20.0.3:8000/v1',
    'http://[::1]:11434/v1',
    'http://studio.local:1234/v1',
    'http://100.101.102.103:11434/v1', // Tailscale IP
    'http://my-mac.tail1234.ts.net:11434/v1', // Tailscale MagicDNS
  ])('local: %s', (url) => expect(isLocalUrl(url)).toBe(true));

  it.each([
    'https://api.openai.com/v1',
    'https://api.anthropic.com',
    'http://172.32.0.1/v1',
    'https://my-llm.example.com/v1',
    'not a url',
  ])('cloud: %s', (url) => expect(isLocalUrl(url)).toBe(false));
});
