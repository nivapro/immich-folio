import { describe, it, expect } from 'vitest';
import {
  LANGUAGE_COOKIE,
  chosenLocale,
  languageCookie,
  offeredLocales,
  preferredLocale,
} from '../i18n/visitorLanguage';

describe('offeredLocales', () => {
  it('offers the site language first, then the listed ones, each once', () => {
    expect(offeredLocales({ enabled: true, languages: ['en', 'sv', 'de', 'en'] }, 'sv-SE')).toEqual(
      ['sv', 'en', 'de'],
    );
  });

  it('offers nothing while switched off, whatever is listed', () => {
    expect(offeredLocales({ enabled: false, languages: ['en'] }, 'sv')).toEqual([]);
    expect(offeredLocales({ languages: ['en'] }, 'sv')).toEqual([]);
    expect(offeredLocales(undefined, 'sv')).toEqual([]);
  });

  it('offers nothing when there is nothing to choose between', () => {
    expect(offeredLocales({ enabled: true }, 'sv')).toEqual([]);
    expect(offeredLocales({ enabled: true, languages: ['sv'] }, 'sv')).toEqual([]);
  });

  it('drops languages without a dictionary, and survives hand-edited YAML', () => {
    expect(offeredLocales({ enabled: true, languages: ['pt', 'en'] }, 'sv')).toEqual(['sv', 'en']);
    expect(offeredLocales({ enabled: true, languages: 'en' as never }, 'sv')).toEqual([]);
    expect(offeredLocales(null, 'sv')).toEqual([]);
  });
});

describe('chosenLocale', () => {
  it('accepts only a language that is still offered', () => {
    expect(chosenLocale('en', ['sv', 'en'])).toBe('en');
    expect(chosenLocale('de', ['sv', 'en'])).toBeNull();
    expect(chosenLocale('"><script>', ['sv', 'en'])).toBeNull();
    expect(chosenLocale(undefined, ['sv', 'en'])).toBeNull();
  });
});

describe('preferredLocale', () => {
  it('takes the first offered language in the order the browser weighs them', () => {
    expect(preferredLocale('en;q=0.5, sv-SE, de;q=0.9', ['sv', 'en'])).toBe('sv');
    expect(preferredLocale('fr-FR, fr;q=0.9, en-GB;q=0.8', ['sv', 'en'])).toBe('en');
  });

  it('does not read an unknown language as a wish for English', () => {
    expect(preferredLocale('pt-BR, zh-TW', ['sv', 'en'])).toBeNull();
    expect(preferredLocale('pt-BR, sv;q=0.5', ['sv', 'en'])).toBe('sv');
  });

  it('ignores refused languages, wildcards, junk and a missing header', () => {
    expect(preferredLocale('en;q=0, *', ['sv', 'en'])).toBeNull();
    expect(preferredLocale(';;q=x,,', ['sv', 'en'])).toBeNull();
    expect(preferredLocale(null, ['sv', 'en'])).toBeNull();
  });
});

describe('languageCookie', () => {
  it('is marked secure only over https', () => {
    expect(languageCookie('en', true)).toMatch(
      new RegExp(`^${LANGUAGE_COOKIE}=en; path=/;.*secure$`),
    );
    expect(languageCookie('en', false)).not.toContain('secure');
  });
});
