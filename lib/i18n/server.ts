/**
 * Server-side entry point for i18n. Separate from `lib/i18n/index.ts` because
 * it reaches into `lib/config`, which pulls in `fs` — importing this from a
 * client component breaks the build (same split as `lib/journal.ts` vs
 * `lib/admin/journal-service.ts`).
 */

import { cookies, headers } from 'next/headers';
import { getConfigOrNull } from '@/lib/config';
import { resolveLocale, getDictionary, type Dictionary, type Locale } from './index';
import { LANGUAGE_COOKIE, chosenLocale, preferredLocale } from './visitorLanguage';

/**
 * The language to show this visitor when the site offers several: the one they
 * picked in the language menu, else the one their browser asks for. Null when
 * the menu is off or neither is on offer, and then the site's own applies.
 */
export async function getVisitorLocale(): Promise<Locale | null> {
  const offered = getConfigOrNull()?.languages ?? [];
  if (offered.length === 0) return null;
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  return (
    chosenLocale(cookieStore.get(LANGUAGE_COOKIE)?.value, offered) ??
    preferredLocale(requestHeaders.get('accept-language'), offered)
  );
}

/** Locale of this request: the visitor's, else `settings.yaml: lang`. */
export async function getLocale(): Promise<Locale> {
  return (await getVisitorLocale()) ?? resolveLocale(getConfigOrNull()?.lang);
}

/** Dictionary for this request. */
export async function getServerDictionary(): Promise<Dictionary> {
  return getDictionary(await getLocale());
}
