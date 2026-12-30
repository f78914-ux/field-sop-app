import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareReportImage } from '../reportCanvas';

describe('shareReportImage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses navigator.share with PNG File when supported (one-tap mobile LINE share)', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);

    Object.defineProperty(navigator, 'share', {
      value: shareMock,
      configurable: true,
    });
    Object.defineProperty(navigator, 'canShare', {
      value: canShareMock,
      configurable: true,
    });

    const blob = new Blob(['fake-png'], { type: 'image/png' });
    const res = await shareReportImage({
      blob,
      fileName: 'report.png',
      title: '出勤彙整',
      text: '測試內容',
    });

    expect(res.method).toBe('native-share');
    expect(shareMock).toHaveBeenCalledTimes(1);
    const arg = shareMock.mock.calls[0][0];
    expect(arg.files).toHaveLength(1);
    expect(arg.files[0].name).toBe('report.png');
    expect(arg.files[0].type).toBe('image/png');
  });

  it('falls back cleanly to PNG download when file sharing is unavailable', async () => {
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      configurable: true,
    });

    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const blob = new Blob(['fake-png'], { type: 'image/png' });
    const res = await shareReportImage({
      blob,
      fileName: 'fallback.png',
      title: '出勤彙整',
      text: '測試內容',
    });

    expect(res.method).toBe('download');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    revokeSpy.mockRestore();
  });
});
