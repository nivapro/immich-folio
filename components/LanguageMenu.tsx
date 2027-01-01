'use client';

/**
 * LanguageMenu — lets a visitor pick one of the languages the site offers
 * (`settings.yaml: languageSwitch`).
 *
 * A native select rather than a menu of our own: it is keyboard and screen
 * reader friendly as it is, opens the system picker on a phone, and looks the
 * same for two languages as for nine. The choice goes into a cookie because
 * the server renders most of the text; the reload fetches the page in it.
 */

import { LOCALE_NAMES, type Locale } from '@/lib/i18n/locales';
import { languageCookie } from '@/lib/i18n/visitorLanguage';
import { useDictionary } from './I18nProvider';

export function LanguageMenu({
  current,
  languages,
  floating = false,
}: {
  current: Locale;
  languages: readonly Locale[];
  /** In the corner of the page, for the password page, which has no header. */
  floating?: boolean;
}) {
  const t = useDictionary();
  if (languages.length === 0) return null;

  return (
    <select
      className={`language-menu${floating ? ' language-menu--floating' : ''}`}
      aria-label={t.nav.language}
      title={t.nav.language}
      value={current}
      // Firefox restores form controls on reload, over the server's value.
      autoComplete="off"
      onChange={(e) => {
        document.cookie = languageCookie(
          e.target.value as Locale,
          window.location.protocol === 'https:',
        );
        window.location.reload();
      }}
    >
      {languages.map((locale) => (
        <option key={locale} value={locale} lang={locale}>
          {LOCALE_NAMES[locale]}
        </option>
      ))}
    </select>
  );
}
