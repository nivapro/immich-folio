import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/immich', () => ({ immich: { getAssetInfo: vi.fn() } }));
vi.mock('@/lib/urls', () => ({
  imageUrl: (asset: string | { id: string }) =>
    `/api/image/${typeof asset === 'string' ? asset : asset.id}`,
  assetPlaceholder: () => ({ blurDataURL: 'data:blur' }),
}));

import { gatePhotoIds, loadGateImages } from '@/lib/gate';
import { resolveGate, type GateYaml } from '@/lib/config/schema';
import { validateSettings } from '@/lib/config/settingsSchema';
import { immich } from '@/lib/immich';

const getAssetInfo = vi.mocked(immich.getAssetInfo);
const config = (gate: GateYaml) => ({ gate: resolveGate(gate), heroImages: ['a', 'b'] });

beforeEach(() => {
  vi.clearAllMocks();
  getAssetInfo.mockImplementation((async (id: string) => ({ id })) as never);
});

describe('resolveGate', () => {
  it('keeps the page as it was when nothing is set', () => {
    expect(resolveGate(undefined)).toEqual({ layout: 'card', image: 'stock' });
  });

  it('falls back on values it does not know', () => {
    expect(resolveGate({ layout: 'wide', image: 'cat' })).toEqual({
      layout: 'card',
      image: 'stock',
    });
  });

  it('trims texts and drops blank ones, so the default wording returns', () => {
    expect(resolveGate({ title: ' Album ', button: '  ' })).toEqual({
      layout: 'card',
      image: 'stock',
      title: 'Album',
    });
  });
});

describe('gatePhotoIds', () => {
  it('opens nothing with the stock picture, even with a photo left over', () => {
    expect(gatePhotoIds(config({}))).toEqual([]);
    expect(gatePhotoIds(config({ image: 'stock', photo: 'c' }))).toEqual([]);
  });

  it('opens the hero photos, or the one photo picked, never both', () => {
    expect(gatePhotoIds(config({ image: 'hero', photo: 'c' }))).toEqual(['a', 'b']);
    expect(gatePhotoIds(config({ image: 'photo', photo: 'c' }))).toEqual(['c']);
    expect(gatePhotoIds(config({ image: 'photo' }))).toEqual([]);
  });
});

describe('loadGateImages', () => {
  it('returns every photo in order, without a camera line', async () => {
    expect(await loadGateImages(config({ image: 'hero' }))).toEqual([
      { src: '/api/image/a', blurDataURL: 'data:blur' },
      { src: '/api/image/b', blurDataURL: 'data:blur' },
    ]);
  });

  it('asks Immich nothing with the stock picture', async () => {
    expect(await loadGateImages(config({}))).toEqual([]);
    expect(getAssetInfo).not.toHaveBeenCalled();
  });

  it('falls back to the stock picture when Immich fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    getAssetInfo.mockRejectedValue(new Error('down'));
    expect(await loadGateImages(config({ image: 'hero' }))).toEqual([]);
  });
});

describe('the gate setting', () => {
  it('accepts texts and rejects other types on save', () => {
    expect(validateSettings({ gate: { layout: 'split', title: 'Hi' } })).toEqual({ ok: true });
    expect(validateSettings({ gate: { title: 3 } })).toMatchObject({
      ok: false,
      errors: [{ field: 'gate.title' }],
    });
    expect(validateSettings({ gate: true })).toMatchObject({ ok: false });
  });
});
