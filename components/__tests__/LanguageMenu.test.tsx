// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LanguageMenu } from '../LanguageMenu';

afterEach(cleanup);

describe('LanguageMenu', () => {
  it('names each offered language in that language, with the current one selected', () => {
    render(<LanguageMenu current="sv" languages={['sv', 'en']} />);
    const menu = screen.getByRole('combobox', { name: 'Language' }) as HTMLSelectElement;
    expect([...menu.options].map((o) => o.textContent)).toEqual(['Svenska', 'English']);
    expect(menu.value).toBe('sv');
  });

  it('renders nothing when the site offers no choice', () => {
    const { container } = render(<LanguageMenu current="sv" languages={[]} />);
    expect(container.innerHTML).toBe('');
  });
});
