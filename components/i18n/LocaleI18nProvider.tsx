import type { Locale } from '@/lib/i18n/locales';
import { EnI18nProvider } from './EnI18nProvider';
import { DeI18nProvider } from './DeI18nProvider';
import { FrI18nProvider } from './FrI18nProvider';
import { EsI18nProvider } from './EsI18nProvider';
import { ItI18nProvider } from './ItI18nProvider';
import { NlI18nProvider } from './NlI18nProvider';
import { SvI18nProvider } from './SvI18nProvider';
import { JaI18nProvider } from './JaI18nProvider';
import { ZhCnI18nProvider } from './ZhCnI18nProvider';

/**
 * Server-only dispatcher that renders only the configured locale's client
 * provider, so unused visitor dictionaries are never bundled for the browser.
 */
export function LocaleI18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  switch (locale) {
    case 'de':
      return <DeI18nProvider>{children}</DeI18nProvider>;
    case 'fr':
      return <FrI18nProvider>{children}</FrI18nProvider>;
    case 'es':
      return <EsI18nProvider>{children}</EsI18nProvider>;
    case 'it':
      return <ItI18nProvider>{children}</ItI18nProvider>;
    case 'nl':
      return <NlI18nProvider>{children}</NlI18nProvider>;
    case 'sv':
      return <SvI18nProvider>{children}</SvI18nProvider>;
    case 'ja':
      return <JaI18nProvider>{children}</JaI18nProvider>;
    case 'zh-CN':
      return <ZhCnI18nProvider>{children}</ZhCnI18nProvider>;
    default:
      return <EnI18nProvider>{children}</EnI18nProvider>;
  }
}
