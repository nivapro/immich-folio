'use client';

import { zhCN } from '@/lib/i18n/locales/zh-CN';
import { I18nProvider } from '@/components/I18nProvider';

export function ZhCnI18nProvider({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider locale="zh-CN" dictionary={zhCN}>
      {children}
    </I18nProvider>
  );
}
