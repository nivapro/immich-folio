import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Locale } from '../i18n';

const request = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  acceptLanguage: null as string | null,
}));
const config = vi.hoisted(() => ({ lang: 'sv', languages: [] as string[] }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => (request.cookie ? { value: request.cookie } : undefined),
  }),
  headers: async () => new Headers({ 'accept-language': request.acceptLanguage ?? '' }),
}));
vi.mock('@/lib/config', () => ({ getConfigOrNull: () => config }));

const { getLocale, getServerDictionary } = await import('../i18n/server');

describe('getLocale', () => {
  beforeEach(() => {
    config.languages = ['sv', 'en', 'de'] satisfies Locale[];
    request.cookie = undefined;
    request.acceptLanguage = null;
  });

  it('puts the choice before the browser and the browser before the site', async () => {
    expect(await getLocale()).toBe('sv');
    request.acceptLanguage = 'en-GB';
    expect(await getLocale()).toBe('en');
    request.cookie = 'de';
    expect(await getLocale()).toBe('de');
    expect((await getServerDictionary()).nav.language).toBe('Sprache');
  });

  it('follows neither while the menu is off', async () => {
    config.languages = [];
    request.cookie = 'de';
    request.acceptLanguage = 'en-GB';
    expect(await getLocale()).toBe('sv');
  });
});
