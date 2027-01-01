/**
 * The languages a visitor can switch between (`settings.yaml: languageSwitch`) and
 * the cookie that remembers the choice. Client-safe: the menu writes the
 * cookie, `lib/i18n/server.ts` reads it.
 */

import type { LanguageSwitchYaml } from '@/lib/config/schema';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, resolveLocale, type Locale } from './locales';

export const LANGUAGE_COOKIE = 'folio_lang';

/** A year, so a returning visitor keeps their language. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * The languages to offer, the site's own first. Empty when the menu is off or
 * there is nothing to choose between, which is also what hides it. Names without a dictionary
 * are dropped rather than offered as a second English.
 */
export function offeredLocales(
  setting: LanguageSwitchYaml | null | undefined,
  siteLang?: string | null,
): Locale[] {
  if (setting?.enabled !== true || !Array.isArray(setting.languages)) return [];
  const known = setting.languages.filter((value): value is Locale =>
    (SUPPORTED_LOCALES as readonly unknown[]).includes(value),
  );
  const offered = [...new Set([resolveLocale(siteLang), ...known])];
  return offered.length > 1 ? offered : [];
}

/** The cookie's language, if the site still offers it. */
export function chosenLocale(
  cookie: string | undefined,
  offered: readonly Locale[],
): Locale | null {
  return offered.find((locale) => locale === cookie) ?? null;
}

/**
 * The offered language the browser asks for first (`Accept-Language`), for a
 * visitor who has not chosen. A language without a dictionary is skipped:
 * `resolveLocale` answers English for it, which the browser did not ask for.
 */
export function preferredLocale(
  acceptLanguage: string | null | undefined,
  offered: readonly Locale[],
): Locale | null {
  const wanted = (acceptLanguage ?? '')
    .split(',')
    .map((entry) => {
      const [tag, ...params] = entry.split(';').map((part) => part.trim());
      const q = params.find((param) => /^q=/i.test(param));
      return { tag, weight: q ? Number.parseFloat(q.slice(2)) : 1 };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);

  for (const { tag } of wanted) {
    const locale = resolveLocale(tag);
    if (locale === DEFAULT_LOCALE && !/^en(-|$)/i.test(tag)) continue;
    if (offered.includes(locale)) return locale;
  }
  return null;
}

/** The `document.cookie` assignment that stores a choice. */
export function languageCookie(locale: Locale, secure: boolean): string {
  return `${LANGUAGE_COOKIE}=${locale}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax${
    secure ? '; secure' : ''
  }`;
}
