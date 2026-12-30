/**
 * Auth API — validates passwords and sets auth cookies.
 * POST /api/auth { slug, password, type }
 *
 * `type: 'site'` unlocks the whole site; its `slug` is the fixed
 * SITE_AUTH_KEY, since there is only ever one site-wide gate.
 */

import { NextRequest, NextResponse } from 'next/server';
import { authenticate, isHttpsRequest, siteLockResponse, type ProtectedType } from '@/lib/auth';
import { checkRateLimit, getClientIp, retryAfterSeconds } from '@/lib/rate-limit';
import { readJsonBodyCapped } from '@/lib/requestBody';
import { checkWriteOrigin } from '@/lib/originCheck';
import { getConfig } from '@/lib/config';
import { loadSiteNav } from '@/lib/siteNav.server';

/** Tight limit for auth attempts — 10 per minute per IP. */
const AUTH_RPM = 10;

/** Global ceiling across all IPs to defend against distributed password spraying. */
const AUTH_GLOBAL_RPM = 60;

/** Auth payloads hold only slug, password and type. */
const MAX_AUTH_BODY_BYTES = 4 * 1024;

/**
 * Where a visitor who just unlocked the home page goes on to, or undefined to
 * stay there. Part of this answer rather than of the password page, which must
 * not name a page behind the password.
 */
async function pageAfterUnlock(): Promise<string | undefined> {
  try {
    if (!getConfig().gate.skipHome) return undefined;
    return (await loadSiteNav())[0]?.href;
  } catch {
    // The password was right either way: stay on the home page.
    return undefined;
  }
}

export async function POST(request: NextRequest) {
  const csrfDenied = checkWriteOrigin(request);
  if (csrfDenied) return csrfDenied;

  // ── Rate limiting (brute-force protection) ──────────
  const ip = getClientIp(request);
  const { success, remaining, resetAt } = checkRateLimit(`auth:${ip}`, AUTH_RPM);
  const globalRl = success ? checkRateLimit('auth:__global__', AUTH_GLOBAL_RPM) : null;

  if (!success || (globalRl && !globalRl.success)) {
    const retryReset = !success ? resetAt : globalRl!.resetAt;
    return NextResponse.json(
      { error: 'Too many attempts, try again later' },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfterSeconds(retryReset)),
          'X-RateLimit-Limit': String(AUTH_RPM),
          'X-RateLimit-Remaining': String(success ? 0 : remaining),
        },
      },
    );
  }

  try {
    const parsed = await readJsonBodyCapped(request, MAX_AUTH_BODY_BYTES);
    if (!parsed.ok) {
      return parsed.reason === 'too-large'
        ? NextResponse.json({ error: 'Payload too large' }, { status: 413 })
        : NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    if (!parsed.data || typeof parsed.data !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    const { slug, password, type = 'subpage' } = parsed.data as Record<string, unknown>;

    if (!slug || !password) {
      return NextResponse.json({ error: 'Missing slug or password' }, { status: 400 });
    }

    // 🛡️ SECURITY: Validate input types and limit length to prevent DoS attacks
    if (typeof slug !== 'string' || slug.length > 100) {
      return NextResponse.json({ error: 'Invalid slug format or length' }, { status: 400 });
    }

    if (typeof password !== 'string' || password.length > 100) {
      return NextResponse.json({ error: 'Invalid password format or length' }, { status: 400 });
    }

    const TYPES: ProtectedType[] = ['subpage', 'album', 'journal', 'page', 'site'];
    if (typeof type !== 'string' || !TYPES.includes(type as ProtectedType)) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    // Only `type: 'site'` may run before the site-wide password gate is unlocked;
    // strangers must not probe subpage/album/journal/page passwords on a locked site.
    if (type !== 'site') {
      const locked = siteLockResponse(request);
      if (locked) return locked;
    }

    // A key with no password (or none at all) answers exactly like a wrong
    // password: `authenticate()` returns null for both. A distinct "not
    // password-protected" reply told anyone probing slugs which ones hold a
    // locked entry — including drafts and offline subpages, whose pages answer
    // 404 and so give nothing away themselves.
    const setCookie = await authenticate(
      slug,
      password,
      type as ProtectedType,
      isHttpsRequest(request),
    );
    if (!setCookie) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const next = type === 'site' ? await pageAfterUnlock() : undefined;
    return NextResponse.json(
      { success: true, ...(next ? { next } : {}) },
      { headers: { 'Set-Cookie': setCookie } },
    );
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
