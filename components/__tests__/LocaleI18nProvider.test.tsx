// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LocaleI18nProvider } from '@/components/i18n/LocaleI18nProvider';
import { useDictionary } from '@/components/I18nProvider';
import { SUPPORTED_LOCALES, getDictionary } from '@/lib/i18n';

afterEach(cleanup);

function CloseLabel() {
  return <span>{useDictionary().lightbox.close}</span>;
}

describe('LocaleI18nProvider', () => {
  it.each(SUPPORTED_LOCALES)('gives client components the %s dictionary', (locale) => {
    render(
      <LocaleI18nProvider locale={locale}>
        <CloseLabel />
      </LocaleI18nProvider>,
    );
    expect(screen.getByText(getDictionary(locale).lightbox.close)).toBeTruthy();
  });
});
