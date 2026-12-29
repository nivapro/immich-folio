'use client';

import { sv } from '@/lib/i18n/locales/sv';
import { I18nProvider } from '@/components/I18nProvider';

export function SvI18nProvider({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider locale="sv" dictionary={sv}>
      {children}
    </I18nProvider>
  );
}
