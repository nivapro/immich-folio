import { describe, it, expect } from 'vitest';
import type { ImmichAsset } from '@/lib/immich';
import { toPhotoItems } from '../photoItems';

const asset = (extra: Record<string, unknown>) =>
  ({
    id: '20000000-0000-4000-8000-000000000001',
    type: 'IMAGE',
    originalFileName: 'a.jpg',
    originalMimeType: 'image/jpeg',
    thumbhash: null,
    fileCreatedAt: '2026-01-01T00:00:00.000Z',
    isTrashed: false,
    ...extra,
  }) as unknown as ImmichAsset;

const size = (extra: Record<string, unknown>) => {
  const [item] = toPhotoItems([asset(extra)], false, false);
  return [item.originalWidth, item.originalHeight];
};

describe('toPhotoItems original size', () => {
  it('turns the stored size of a rotated portrait upright', () => {
    const exifInfo = { exifImageWidth: 6000, exifImageHeight: 4000, orientation: '6' };
    expect(size({ exifInfo })).toEqual([4000, 6000]);
    expect(size({ exifInfo: { ...exifInfo, orientation: '1' } })).toEqual([6000, 4000]);
  });

  it('uses the edited size for a photo edited in Immich', () => {
    const exifInfo = { exifImageWidth: 6000, exifImageHeight: 4000, orientation: '1' };
    expect(size({ isEdited: true, width: 3000, height: 3000, exifInfo })).toEqual([3000, 3000]);
    expect(size({ isEdited: true, exifInfo })).toEqual([undefined, undefined]);
  });

  it('leaves the size out for videos and when it is unknown', () => {
    expect(size({})).toEqual([undefined, undefined]);
    expect(size({ type: 'VIDEO', width: 1920, height: 1080 })).toEqual([undefined, undefined]);
  });
});
