// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LocaleI18nProvider } from '@/components/i18n/LocaleI18nProvider';
import { useDictionary } from '@/components/I18nProvider';

afterEach(cleanup);

function CloseLabel() {
  return <span>{useDictionary().lightbox.close}</span>;
}

describe('LocaleI18nProvider', () => {
  it('gives client components the Swedish dictionary on a Swedish site', () => {
    render(
      <LocaleI18nProvider locale="sv">
        <CloseLabel />
      </LocaleI18nProvider>,
    );
    expect(screen.getByText('Stäng')).toBeTruthy();
  });
});
