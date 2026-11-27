import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearPendingAvatar, readPendingAvatar, savePendingAvatar } from '@/lib/pending-avatar';

afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

describe('Pending signup picture', () => {
  it('keeps the picture available until saving succeeds', async () => {
    const picture = new Blob(['picture'], { type: 'image/webp' });
    const fetchPicture = vi.fn().mockResolvedValue({ blob: async () => picture });
    vi.stubGlobal('fetch', fetchPicture);
    await savePendingAvatar(' Person@Example.com ', picture);
    expect(await readPendingAvatar('person@example.com')).toBe(picture);
    expect(await readPendingAvatar('person@example.com')).toBe(picture);
    clearPendingAvatar('person@example.com');
    expect(await readPendingAvatar('person@example.com')).toBeNull();
  });
});