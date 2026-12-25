import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEED_DATASET } from '../data/seedData';
import { summarizeQuarters } from '../domain/finance';
import { FundSection } from './FundSection';

describe('FundSection image export', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('downloads the currently displayed fund list as a PNG', async () => {
    const context = {
      fillRect: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn((text: string) => ({ width: text.length * 8 })),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(new Blob(['png'], { type: 'image/png' }));
    });

    const createObjectUrl = vi.fn((_blob: Blob | MediaSource) => 'blob:fund-list');
    const revokeObjectUrl = vi.fn();
    class TestURL extends URL {
      static createObjectURL = createObjectUrl;
      static revokeObjectURL = revokeObjectUrl;
    }
    vi.stubGlobal('URL', TestURL);

    let downloadedFile = '';
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedFile = this.download;
      });
    const quarters = summarizeQuarters(SEED_DATASET.fundEntries, SEED_DATASET.expenses);

    render(
      <FundSection
        quarters={quarters}
        selectedQuarter="2026 Q4"
        onSelectQuarter={vi.fn()}
        onOpenExpenses={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Xuất ảnh/i }));

    await waitFor(() => expect(clickSpy).toHaveBeenCalledOnce());
    expect(downloadedFile).toBe('chi-tiet-dong-quy-2026-q4.png');
    expect(createObjectUrl).toHaveBeenCalledWith(expect.objectContaining({ type: 'image/png' }));
    expect(context.fillText).toHaveBeenCalledWith(
      expect.stringContaining('CHI TIẾT ĐÓNG QUỸ'),
      expect.any(Number),
      expect.any(Number),
    );
  });
});
