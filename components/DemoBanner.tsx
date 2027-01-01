import { getServerDictionary } from '@/lib/i18n/server';

/**
 * Subtle, theme-aware banner rendered when DEMO_MODE=true (#494).
 * Server Component — no client JavaScript needed.
 */
export async function DemoBanner() {
  const t = await getServerDictionary();
  return (
    <aside className="demo-banner" aria-label={t.common.demoBannerLabel}>
      <span className="demo-banner__dot" aria-hidden="true" />
      <span>{t.common.demoBanner}</span>
    </aside>
  );
}
