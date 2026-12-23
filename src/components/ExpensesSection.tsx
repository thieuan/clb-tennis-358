import { useMemo, useState } from 'react';
import { FileText, Receipt, ZoomIn } from 'lucide-react';
import { formatVnd } from '../domain/finance';
import type { QuarterInvoice, QuarterSummary } from '../domain/types';
import { ImageLightbox } from './ImageLightbox';

interface ExpensesSectionProps {
  quarters: QuarterSummary[];
  invoices: QuarterInvoice[];
  selectedQuarter: string;
  onSelectQuarter: (quarter: string) => void;
}

export function ExpensesSection({
  quarters,
  invoices,
  selectedQuarter,
  onSelectQuarter,
}: ExpensesSectionProps) {
  const [invoiceLightboxIdx, setInvoiceLightboxIdx] = useState<number | null>(null);

  const summary = useMemo(
    () => quarters.find((q) => q.quarter === selectedQuarter) ?? quarters[quarters.length - 1],
    [quarters, selectedQuarter],
  );

  const quarterInvoices = useMemo(
    () => (summary ? invoices.filter((inv) => inv.quarter === summary.quarter) : []),
    [invoices, summary],
  );

  if (!summary) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        Chưa có dữ liệu chi phí hoạt động.
      </div>
    );
  }

  const courtCost = summary.expenses
    .filter((e) => e.category.toLowerCase().includes('sân'))
    .reduce((sum, e) => sum + e.amountVnd, 0);

  const waterCost = summary.expenses
    .filter((e) => e.category.toLowerCase().includes('nước'))
    .reduce((sum, e) => sum + e.amountVnd, 0);

  const ballAndOtherCost = summary.totalExpensesVnd - courtCost - waterCost;
  const maxExpense = Math.max(1, ...summary.expenses.map((x) => x.amountVnd));

  return (
    <div className="space-y-6">
      {/* Header & Quarter Picker */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
            Chi Phí Hoạt Động CLB
          </h2>
          <p className="mt-1 text-sm text-[#474f50]">
            Theo dõi chi tiết tiền sân HVCT, nước uống từng tháng, bóng và hóa đơn chủ sân theo quý.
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

      {/* Expense Summary Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">Tổng chi {summary.quarter}</div>
          <div className="mt-1.5 text-lg font-extrabold text-[#0d223b] sm:text-xl">
            {formatVnd(summary.totalExpensesVnd)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">Tiền sân HVCT</div>
          <div className="mt-1.5 text-lg font-extrabold text-[#1a4b84] sm:text-xl">
            {formatVnd(courtCost)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {summary.totalExpensesVnd > 0
              ? `${Math.round((courtCost / summary.totalExpensesVnd) * 100)}% tổng chi`
              : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">Tiền nước (3 tháng)</div>
          <div className="mt-1.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            {formatVnd(waterCost)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {summary.totalExpensesVnd > 0
              ? `${Math.round((waterCost / summary.totalExpensesVnd) * 100)}% tổng chi`
              : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">Bóng &amp; chi khác</div>
          <div className="mt-1.5 text-lg font-extrabold text-[#c65d3b] sm:text-xl">
            {formatVnd(ballAndOtherCost)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {summary.totalExpensesVnd > 0
              ? `${Math.round((ballAndOtherCost / summary.totalExpensesVnd) * 100)}% tổng chi`
              : '—'}
          </div>
        </div>
      </div>

      {/* Expense Breakdown + Cross-Quarter Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#1a4b84]" />
            <h3 className="font-bold text-[#0d223b]">Chi tiết khoản chi ({summary.quarter})</h3>
          </div>
          <div className="space-y-4">
            {summary.expenses.map((item, idx) => {
              const pct = Math.round((item.amountVnd / maxExpense) * 100);
              const share =
                summary.totalExpensesVnd > 0
                  ? ((item.amountVnd / summary.totalExpensesVnd) * 100).toFixed(1)
                  : '0.0';
              return (
                <div key={`${item.quarter}-${item.category}-${idx}`} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-800">{item.category}</span>
                    <div className="text-right">
                      <span className="font-bold text-[#0d223b]">{formatVnd(item.amountVnd)}</span>
                      <span className="ml-2 text-xs text-slate-400">({share}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#2b5bd7] transition-all"
                      style={{ width: `${Math.max(item.amountVnd > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  {item.note && <p className="text-xs text-slate-500">{item.note}</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-extrabold text-[#0d223b]">
            <span>Tổng chi phí hoạt động</span>
            <span>{formatVnd(summary.totalExpensesVnd)}</span>
          </div>
        </div>

        {/* Comparison Across Quarters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="mb-4 font-bold text-[#0d223b]">So sánh chi phí qua các quý</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="pb-2.5">Quý</th>
                  <th className="pb-2.5 text-right">Tổng chi</th>
                  <th className="pb-2.5 text-right">Số TV IN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quarters.map((q) => {
                  const isCurrent = q.quarter === summary.quarter;
                  return (
                    <tr
                      key={q.quarter}
                      className={isCurrent ? 'bg-slate-50 font-bold text-[#0d223b]' : ''}
                    >
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => onSelectQuarter(q.quarter)}
                          className="text-left hover:underline"
                        >
                          {q.quarter}
                        </button>
                      </td>
                      <td className="py-3 text-right">{formatVnd(q.totalExpensesVnd)}</td>
                      <td className="py-3 text-right text-slate-600">{q.activeMembersCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quarterly Invoices / Receipts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#1a4b84]" />
            <div>
              <h3 className="font-bold text-[#0d223b]">
                Hóa đơn &amp; Chứng từ ({summary.quarter})
              </h3>
              <p className="text-xs text-slate-500">
                Bấm vào ảnh hóa đơn để phóng to xem chi tiết số buổi sân và khoản giảm trừ.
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
                className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left transition hover:border-[#1a4b84]"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-white">
                  <img
                    src={inv.src}
                    alt={inv.title}
                    loading="lazy"
                    className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#0d223b]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Phóng to
                  </span>
                </div>
                <div className="border-t border-slate-200 bg-white p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-bold text-[#0d223b]">{inv.title}</div>
                    <div className="shrink-0 text-sm font-extrabold text-[#1a4b84]">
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
