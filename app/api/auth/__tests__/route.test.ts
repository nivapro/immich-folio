import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * A slug without a password must be indistinguishable from a wrong password.
 * A separate "not password-protected" answer let anyone probing slugs tell
 * which ones exist behind a lock — drafts and offline subpages included, whose
 * pages answer 404 and give nothing away themselves.
 */

const config = {
  authSecret: 'test-secret-that-is-at-least-32-chars-long',
  subpages: [
    { slug: 'private', name: 'Private', password: 'letmein', albumIds: [] },
    { slug: 'public', name: 'Public', albumIds: [] },
  ],
  albumSettings: {},
  sitePassword: undefined as string | undefined,
  gate: {} as { skipHome?: boolean },
};

vi.mock('@/lib/config', () => ({
  getConfig: () => config,
  getConfigOrNull: () => config,
}));

const loadSiteNav = vi.fn(async () => [{ href: '/first' }, { href: '/second' }]);
vi.mock('@/lib/siteNav.server', () => ({ loadSiteNav: () => loadSiteNav() }));
vi.mock('@/lib/rate-limit', () => ({
  checkRateLimit: () => ({ success: true }),
  getClientIp: () => '',
  retryAfterSeconds: () => 1,
}));

const { POST } = await import('../route');

async function attempt(slug: string, password: string, type = 'subpage') {
  const res = await POST(
    new NextRequest('http://localhost/api/auth', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug, password, type }),
    }),
  );
  return { status: res.status, body: await res.json() };
}

describe('POST /api/auth', () => {
  it('unlocks a protected subpage with its password', async () => {
    const res = await attempt('private', 'letmein');
    expect(res.status).toBe(200);
  });

  it('answers a slug without a password like a wrong password', async () => {
    const wrong = await attempt('private', 'nope');
    expect(wrong.status).toBe(401);

    for (const [slug, type] of [
      ['public', 'subpage'],
      ['does-not-exist', 'subpage'],
      ['does-not-exist', 'journal'],
      ['does-not-exist', 'page'],
      ['00000000-0000-0000-0000-000000000000', 'album'],
      ['__site__', 'site'],
    ]) {
      expect(await attempt(slug, 'nope', type)).toEqual(wrong);
    }
  });
});

describe('POST /api/auth with gate.skipHome', () => {
  beforeEach(() => {
    config.sitePassword = 'open-sesame';
    config.gate = { skipHome: true };
  });
  afterEach(() => {
    config.sitePassword = undefined;
    config.gate = {};
  });

  it('names the first menu page, but only to the right password', async () => {
    const right = await attempt('__site__', 'open-sesame', 'site');
    expect(right).toEqual({ status: 200, body: { success: true, next: '/first' } });

    const wrong = await attempt('__site__', 'nope', 'site');
    expect(wrong.status).toBe(401);
    expect(wrong.body).not.toHaveProperty('next');
  });

  it('names no page when the setting is off', async () => {
    config.gate = {};
    const res = await attempt('__site__', 'open-sesame', 'site');
    expect(res.body).toEqual({ success: true });
  });

  it('still unlocks when the menu is empty or cannot be loaded', async () => {
    loadSiteNav.mockResolvedValueOnce([]);
    expect((await attempt('__site__', 'open-sesame', 'site')).body).toEqual({ success: true });
    loadSiteNav.mockRejectedValueOnce(new Error('Immich is down'));
    expect((await attempt('__site__', 'open-sesame', 'site')).body).toEqual({ success: true });
  });
});
