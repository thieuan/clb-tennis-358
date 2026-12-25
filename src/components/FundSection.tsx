import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, Download, Receipt, Search, Wallet } from 'lucide-react';
import { formatVnd } from '../domain/finance';
import type { QuarterFundEntry, QuarterSummary } from '../domain/types';

interface FundSectionProps {
  quarters: QuarterSummary[];
  selectedQuarter: string;
  onSelectQuarter: (quarter: string) => void;
  onOpenExpenses: () => void;
}

type FundFilter = 'ALL' | 'PAID' | 'DEBT';

const IMAGE_WIDTH = 1400;
const IMAGE_MARGIN = 48;
const IMAGE_COLUMNS = [
  { title: 'Thành viên', width: 520, align: 'left' as const },
  { title: 'Hệ số', width: 130, align: 'right' as const },
  { title: 'Mức đóng', width: 230, align: 'right' as const },
  { title: 'Đã đóng', width: 240, align: 'right' as const },
  { title: 'Còn thiếu', width: 184, align: 'right' as const },
];

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.…]+$/, '')}…`;
  }
  return lines;
}

function createFundImage(quarter: string, entries: QuarterFundEntry[]): HTMLCanvasElement {
  const headerHeight = 176;
  const tableHeaderHeight = 62;
  const rowHeight = 88;
  const footerHeight = 56;
  const contentWidth = IMAGE_COLUMNS.reduce((total, column) => total + column.width, 0);
  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_WIDTH;
  canvas.height =
    headerHeight + tableHeaderHeight + Math.max(entries.length, 1) * rowHeight + footerHeight;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Trình duyệt không hỗ trợ tạo ảnh.');

  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#0f1e0f';
  context.fillRect(0, 0, canvas.width, headerHeight);
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillStyle = '#f8fafc';
  context.font = '700 34px Arial, sans-serif';
  context.fillText(`CHI TIẾT ĐÓNG QUỸ · ${quarter}`, IMAGE_MARGIN, 64);
  context.font = '18px Arial, sans-serif';
  context.fillStyle = '#dce8dc';
  context.fillText(
    `${entries.length} thành viên · Xuất ngày ${new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'short',
    }).format(new Date())}`,
    IMAGE_MARGIN,
    112,
  );

  let x = IMAGE_MARGIN;
  const tableTop = headerHeight;
  context.fillStyle = '#e9eef5';
  context.fillRect(IMAGE_MARGIN, tableTop, contentWidth, tableHeaderHeight);
  context.font = '700 17px Arial, sans-serif';
  context.fillStyle = '#475569';
  for (const column of IMAGE_COLUMNS) {
    context.textAlign = column.align;
    const textX =
      column.align === 'left' ? x + 16 : x + column.width - 18;
    context.fillText(column.title.toUpperCase(), textX, tableTop + tableHeaderHeight / 2);
    x += column.width;
  }

  if (entries.length === 0) {
    context.textAlign = 'center';
    context.font = '18px Arial, sans-serif';
    context.fillStyle = '#64748b';
    context.fillText('Không có thành viên phù hợp.', IMAGE_WIDTH / 2, tableTop + tableHeaderHeight + 44);
  }

  entries.forEach((entry, index) => {
    const rowTop = tableTop + tableHeaderHeight + index * rowHeight;
    context.fillStyle = index % 2 === 0 ? '#ffffff' : '#f8fafc';
    context.fillRect(IMAGE_MARGIN, rowTop, contentWidth, rowHeight);
    context.fillStyle = '#e2e8f0';
    context.fillRect(IMAGE_MARGIN, rowTop + rowHeight - 1, contentWidth, 1);

    const noteLines = entry.note
      ? wrapCanvasText(context, entry.note, IMAGE_COLUMNS[0].width - 32, 2)
      : [];
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.font = '700 19px Arial, sans-serif';
    context.fillStyle = '#0f172a';
    context.fillText(entry.memberName, IMAGE_MARGIN + 16, rowTop + (noteLines.length ? 26 : 44));
    if (noteLines.length) {
      context.font = '14px Arial, sans-serif';
      context.fillStyle = '#be123c';
      noteLines.forEach((line, lineIndex) => {
        context.fillText(line, IMAGE_MARGIN + 16, rowTop + 52 + lineIndex * 17, IMAGE_COLUMNS[0].width - 32);
      });
    }

    const values = [
      entry.weight > 0 ? String(entry.weight) : '—',
      entry.expectedVnd > 0 ? formatVnd(entry.expectedVnd) : '—',
      entry.paidVnd > 0 ? formatVnd(entry.paidVnd) : '0 ₫',
      entry.debtVnd > 0 ? formatVnd(entry.debtVnd) : '—',
    ];
    let columnX = IMAGE_MARGIN + IMAGE_COLUMNS[0].width;
    context.font = '18px Arial, sans-serif';
    context.fillStyle = '#334155';
    context.textAlign = 'right';
    values.forEach((value, valueIndex) => {
      const column = IMAGE_COLUMNS[valueIndex + 1];
      context.fillText(
        value,
        columnX + column.width - 18,
        rowTop + rowHeight / 2,
        column.width - 30,
      );
      columnX += column.width;
    });
  });

  context.textAlign = 'left';
  context.font = '14px Arial, sans-serif';
  context.fillStyle = '#64748b';
  context.fillText('CLB Tennis 358 · Sổ quỹ theo quý', IMAGE_MARGIN, canvas.height - 28);
  return canvas;
}

export function FundSection({
  quarters,
  selectedQuarter,
  onSelectQuarter,
  onOpenExpenses,
}: FundSectionProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FundFilter>('ALL');
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const summary = useMemo(
    () => quarters.find((q) => q.quarter === selectedQuarter) ?? quarters[quarters.length - 1],
    [quarters, selectedQuarter],
  );

  const activeEntries = useMemo(
    () => (summary ? summary.entries.filter((e) => e.status === 'IN') : []),
    [summary],
  );

  const filteredEntries = useMemo(() => {
    const term = search.trim().toLowerCase();
    return activeEntries.filter((e) => {
      if (
        term &&
        !e.memberName.toLowerCase().includes(term) &&
        !e.note.toLowerCase().includes(term)
      ) {
        return false;
      }
      if (filter === 'PAID') return e.paidVnd > 0;
      if (filter === 'DEBT') return e.debtVnd > 0 || e.note.toLowerCase().includes('nợ');
      return true;
    });
  }, [activeEntries, search, filter]);

  const handleExportImage = async () => {
    if (!summary) return;
    setIsExporting(true);
    setExportFeedback(null);
    try {
      const canvas = createFundImage(summary.quarter, filteredEntries);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((image) => {
          if (image) resolve(image);
          else reject(new Error('Không thể tạo ảnh PNG.'));
        }, 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `chi-tiet-dong-quy-${summary.quarter.toLowerCase().replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportFeedback({ type: 'ok', text: 'Đã tải ảnh danh sách đóng quỹ.' });
    } catch (err) {
      setExportFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể xuất ảnh danh sách đóng quỹ.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!summary) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        Chưa có dữ liệu quỹ theo quý.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quarter Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
            Sổ Quỹ CLB Theo Quý
          </h2>
          <p className="mt-1 text-sm text-[#474f50]">
            Theo dõi đóng quỹ từng thành viên và tự động kết chuyển tồn quỹ giữa các quý.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quarters.map((q) => {
            const active = q.quarter === summary.quarter;
            return (
              <button
                key={q.quarter}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectQuarter(q.quarter)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  active
                    ? 'bg-[#0f1e0f] text-[#ecf5f6]'
                    : 'border border-[#172122]/15 bg-white text-[#172122] hover:bg-slate-100'
                }`}
              >
                {q.quarter}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#172122]/12 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#474f50]">
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Tồn quý trước
          </div>
          <div
            className={`tabular-nums mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.openingBalanceVnd >= 0 ? 'text-[#0f1e0f]' : 'text-rose-700'
            }`}
          >
            {formatVnd(summary.openingBalanceVnd)}
          </div>
        </div>

        <div className="rounded-2xl border border-[#172122]/12 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#474f50]">
            <Wallet className="h-3.5 w-3.5 text-emerald-700" />
            Thu thành viên
          </div>
          <div className="tabular-nums mt-1.5 text-lg font-extrabold text-emerald-700 sm:text-xl">
            +{formatVnd(summary.totalCollectedVnd)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px] text-[#474f50]/75">
            Tổng khả dụng: {formatVnd(summary.totalAvailableVnd)}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExpenses}
          className="rounded-2xl border border-[#172122]/12 bg-white p-4 text-left transition hover:border-[#2b5bd7]"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#474f50]">
            <Receipt className="h-3.5 w-3.5 text-[#2b5bd7]" />
            Tổng chi trong quý
          </div>
          <div className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0f1e0f] sm:text-xl">
            -{formatVnd(summary.totalExpensesVnd)}
          </div>
          <div className="mt-0.5 text-[11px] font-semibold text-[#2b5bd7]">
            Xem chi tiết &amp; hóa đơn
          </div>
        </button>

        <div
          className={`rounded-2xl border p-4 ${
            summary.closingBalanceVnd >= 0
              ? 'border-emerald-200 bg-emerald-50/80'
              : 'border-rose-200 bg-rose-50/80'
          }`}
        >
          <div className="text-xs font-semibold text-[#474f50]">Còn cuối quý</div>
          <div
            className={`tabular-nums mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.closingBalanceVnd >= 0 ? 'text-emerald-800' : 'text-rose-700'
            }`}
          >
            {formatVnd(summary.closingBalanceVnd)}
          </div>
          {summary.unitRateVnd > 0 && (
            <div className="tabular-nums mt-0.5 text-[11px] text-[#474f50]">
              Đơn giá gợi ý: {formatVnd(summary.unitRateVnd)}/buổi
            </div>
          )}
        </div>
      </div>

      {/* Member Contributions Table */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-bold text-[#0d223b]">
              Chi tiết đóng quỹ ({summary.quarter})
            </h3>
            <p className="text-xs text-slate-500">
              Hiển thị {activeEntries.length} thành viên tham gia (IN) trong quý này.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-48 sm:flex-none">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Tìm thành viên đóng quỹ"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên..."
                className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-8 text-sm focus:border-[#1a4b84] focus:outline-none"
              />
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              {(
                [
                  ['ALL', 'Tất cả'],
                  ['PAID', 'Đã đóng'],
                  ['DEBT', 'Còn thiếu'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    filter === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleExportImage()}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e0f] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1a351a] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? 'Đang tạo ảnh…' : 'Xuất ảnh'}
            </button>
          </div>
        </div>

        {exportFeedback && (
          <p
            role={exportFeedback.type === 'err' ? 'alert' : 'status'}
            className={`px-4 pt-3 text-xs font-medium ${
              exportFeedback.type === 'err' ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {exportFeedback.text}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Thành viên</th>
                <th className="px-3 py-3 text-right">Hệ số</th>
                <th className="px-3 py-3 text-right">Mức đóng</th>
                <th className="px-4 py-3 text-right">Đã đóng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.map((entry, idx) => {
                const hasDebt = entry.debtVnd > 0 || entry.note.toLowerCase().includes('nợ');
                return (
                  <tr
                    key={`${entry.quarter}-${entry.memberName}-${idx}`}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{entry.memberName}</div>
                      {entry.note && (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                          <AlertCircle className="h-3 w-3" />
                          {entry.note}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-slate-600">
                      {entry.weight > 0 ? entry.weight : '—'}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-600">
                      {entry.expectedVnd > 0 ? formatVnd(entry.expectedVnd) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div
                        className={`font-bold ${
                          entry.paidVnd > 0 ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {entry.paidVnd > 0 ? formatVnd(entry.paidVnd) : '0 ₫'}
                      </div>
                      {hasDebt && entry.debtVnd > 0 && (
                        <div className="text-[11px] font-semibold text-rose-600">
                          Thiếu {formatVnd(entry.debtVnd)}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    Không tìm thấy thành viên phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
