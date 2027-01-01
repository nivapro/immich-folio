'use client';

import { ja } from '@/lib/i18n/locales/ja';
import { I18nProvider } from '@/components/I18nProvider';

export function JaI18nProvider({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider locale="ja" dictionary={ja}>
      {children}
    </I18nProvider>
  );
}
