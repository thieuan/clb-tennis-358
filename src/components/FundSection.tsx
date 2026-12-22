import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, FileText, Receipt, Search, Wallet, ZoomIn } from 'lucide-react';
import { formatVnd } from '../domain/finance';
import type { QuarterInvoice, QuarterSummary } from '../domain/types';
import { ImageLightbox } from './ImageLightbox';

interface FundSectionProps {
  quarters: QuarterSummary[];
  invoices: QuarterInvoice[];
  selectedQuarter: string;
  onSelectQuarter: (quarter: string) => void;
}

type FundFilter = 'ALL' | 'PAID' | 'DEBT' | 'OUT';

export function FundSection({
  quarters,
  invoices,
  selectedQuarter,
  onSelectQuarter,
}: FundSectionProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FundFilter>('ALL');
  const [invoiceLightboxIdx, setInvoiceLightboxIdx] = useState<number | null>(null);

  const summary = useMemo(
    () => quarters.find((q) => q.quarter === selectedQuarter) ?? quarters[quarters.length - 1],
    [quarters, selectedQuarter],
  );

  const quarterInvoices = useMemo(
    () => (summary ? invoices.filter((inv) => inv.quarter === summary.quarter) : []),
    [invoices, summary],
  );

  const filteredEntries = useMemo(() => {
    if (!summary) return [];
    const term = search.trim().toLowerCase();
    return summary.entries.filter((e) => {
      if (term && !e.memberName.toLowerCase().includes(term) && !e.note.toLowerCase().includes(term)) {
        return false;
      }
      if (filter === 'PAID') return e.paidVnd > 0;
      if (filter === 'DEBT') return e.debtVnd > 0 || e.note.toLowerCase().includes('nợ');
      if (filter === 'OUT') return e.status === 'OUT';
      return true;
    });
  }, [summary, search, filter]);

  if (!summary) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        Chưa có dữ liệu quỹ theo quý.
      </div>
    );
  }

  const maxExpense = Math.max(1, ...summary.expenses.map((x) => x.amountVnd));

  return (
    <div className="space-y-6">
      {/* Quarter Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Sổ Quỹ CLB Theo Quý</h2>
          <p className="text-sm text-slate-500">
            Tự động kết chuyển số dư tồn từ quý trước sang quý tiếp theo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quarters.map((q) => {
            const active = q.quarter === summary.quarter;
            return (
              <button
                key={q.quarter}
                type="button"
                onClick={() => onSelectQuarter(q.quarter)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  active
                    ? 'bg-[#0b1f3a] text-lime-300 shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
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
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Tồn quý trước
          </div>
          <div
            className={`mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.openingBalanceVnd >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatVnd(summary.openingBalanceVnd)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Wallet className="h-3.5 w-3.5 text-emerald-600" />
            Thu thành viên
          </div>
          <div className="mt-1.5 text-lg font-extrabold text-emerald-700 sm:text-xl">
            +{formatVnd(summary.totalCollectedVnd)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Tổng khả dụng: {formatVnd(summary.totalAvailableVnd)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Receipt className="h-3.5 w-3.5 text-amber-600" />
            Tổng chi trong quý
          </div>
          <div className="mt-1.5 text-lg font-extrabold text-amber-700 sm:text-xl">
            -{formatVnd(summary.totalExpensesVnd)}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            summary.closingBalanceVnd >= 0
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-rose-200 bg-rose-50/70'
          }`}
        >
          <div className="text-xs font-semibold text-slate-600">Còn cuối quý</div>
          <div
            className={`mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.closingBalanceVnd >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatVnd(summary.closingBalanceVnd)}
          </div>
          {summary.unitRateVnd > 0 && (
            <div className="mt-0.5 text-[11px] text-slate-500">
              Đơn giá gợi ý: {formatVnd(summary.unitRateVnd)}/buổi
            </div>
          )}
        </div>
      </div>

      {/* Main Content Grid: Contributions + Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Member Contributions Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-bold text-slate-900">
              Chi tiết đóng quỹ ({summary.quarter})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-44 sm:flex-none">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên..."
                  className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-8 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                {(
                  [
                    ['ALL', 'Tất cả'],
                    ['PAID', 'Đã đóng'],
                    ['DEBT', 'Còn nợ'],
                    ['OUT', 'OUT'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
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
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Thành viên</th>
                  <th className="px-3 py-3 text-center">Trạng thái</th>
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
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            entry.status === 'IN'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {entry.status}
                        </span>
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
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Không tìm thấy thành viên phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Expenses Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 font-bold text-slate-900">
            Khoản chi {summary.quarter}
          </h3>
          <div className="space-y-3.5">
            {summary.expenses.map((item) => {
              const pct = Math.round((item.amountVnd / maxExpense) * 100);
              return (
                <div key={`${item.quarter}-${item.category}`} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-700">{item.category}</span>
                    <span className="font-bold text-slate-900">{formatVnd(item.amountVnd)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${Math.max(item.amountVnd > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  {item.note && <p className="text-[11px] text-slate-400">{item.note}</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-extrabold text-slate-900">
            <span>Tổng chi</span>
            <span>{formatVnd(summary.totalExpensesVnd)}</span>
          </div>
        </div>
      </div>

      {/* Quarterly Invoices / Receipts Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-700" />
            <div>
              <h3 className="font-bold text-slate-900">
                Hóa đơn &amp; Chứng từ ({summary.quarter})
              </h3>
              <p className="text-xs text-slate-500">
                Bấm vào ảnh hóa đơn để xem rõ chi tiết từng buổi sân và khoản giảm trừ.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
            {quarterInvoices.length} hóa đơn
          </span>
        </div>

        {quarterInvoices.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {quarterInvoices.map((inv, idx) => (
              <button
                key={inv.id}
                type="button"
                onClick={() => setInvoiceLightboxIdx(idx)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-white">
                  <img
                    src={inv.src}
                    alt={inv.title}
                    loading="lazy"
                    className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Phóng to
                  </span>
                </div>
                <div className="border-t border-slate-200 bg-white p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-bold text-slate-900">{inv.title}</div>
                    <div className="shrink-0 text-sm font-extrabold text-blue-700">
                      {formatVnd(inv.amountVnd)}
                    </div>
                  </div>
                  {inv.note && <p className="mt-1 text-xs text-slate-500">{inv.note}</p>}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
            Chưa có ảnh hóa đơn đính kèm cho {summary.quarter}.
          </div>
        )}
      </section>

      <ImageLightbox
        images={quarterInvoices.map((inv) => ({
          src: inv.src,
          title: `${inv.title} (${formatVnd(inv.amountVnd)})`,
          caption: inv.note,
        }))}
        activeIndex={invoiceLightboxIdx}
        onClose={() => setInvoiceLightboxIdx(null)}
        onChangeIndex={setInvoiceLightboxIdx}
      />
    </div>
  );
}
