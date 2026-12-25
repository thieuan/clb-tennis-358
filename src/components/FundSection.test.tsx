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

  it('shows quarter tabs from newest to oldest', () => {
    const quarters = summarizeQuarters(SEED_DATASET.fundEntries, SEED_DATASET.expenses);

    render(
      <FundSection
        quarters={quarters}
        selectedQuarter="2027 Q1"
        onSelectQuarter={vi.fn()}
        onOpenExpenses={vi.fn()}
      />,
    );

    const quarterButtons = screen
      .getAllByRole('button')
      .map((button) => button.textContent?.trim())
      .filter((text): text is string => /^202\d Q[1-4]$/.test(text ?? ''));

    expect(quarterButtons).toEqual(['2027 Q1', '2026 Q4', '2026 Q3', '2026 Q2']);
  });

  it('downloads the currently displayed fund list as a PNG', async () => {
    const fillText = vi.fn();
    const context = {
      fillRect: vi.fn(),
      fillText,
      measureText: vi.fn((text: string) => ({ width: text.length * 8 })),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    let imageWidth = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback,
    ) {
      imageWidth = this.width;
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
    expect(imageWidth).toBe(720);
    expect(createObjectUrl).toHaveBeenCalledWith(expect.objectContaining({ type: 'image/png' }));
    const exportedText = fillText.mock.calls.map(([text]) => String(text));
    expect(exportedText).toContain('CHI TIẾT ĐÓNG QUỸ · 2026 Q4');
    expect(exportedText).toContain('Hệ số');
    expect(exportedText).toContain('Mức đóng');
    expect(exportedText).toContain('Còn thiếu');
    expect(exportedText).not.toContain('Đã đóng');
  });
});
