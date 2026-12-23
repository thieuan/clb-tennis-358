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

  const quartersDesc = useMemo(() => [...quarters].reverse(), [quarters]);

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

  let courtCost = 0;
  let waterCost = 0;
  let ballAndOtherCost = 0;
  for (const item of summary.expenses) {
    const cat = item.category.toLowerCase();
    if (cat.includes('sân')) {
      courtCost += item.amountVnd;
    } else if (cat.includes('nước')) {
      waterCost += item.amountVnd;
    } else {
      ballAndOtherCost += item.amountVnd;
    }
  }
  const maxExpense = Math.max(1, ...summary.expenses.map((x) => x.amountVnd));

  return (
    <div className="space-y-6">
      {/* Header & Quarter Picker */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
            Chi Phí &amp; Quyết Toán Quý
          </h2>
          <p className="mt-1 text-sm text-[#474f50]">
            Tổng thu, chi phí hoạt động (tiền sân HVCT, nước uống, bóng), quyết toán tồn quỹ và hóa
            đơn gốc từng quý.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quartersDesc.map((q) => {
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

      {/* Quarterly Settlement Summary (Opening, Total Income, Total Expenses, Closing) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#172122]/12 bg-white p-4">
          <div className="text-xs font-semibold text-[#474f50]">Tồn đầu {summary.quarter}</div>
          <div
            className={`tabular-nums mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.openingBalanceVnd >= 0 ? 'text-[#0f1e0f]' : 'text-rose-700'
            }`}
          >
            {formatVnd(summary.openingBalanceVnd)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#474f50]/75">Kết chuyển từ quý trước</div>
        </div>

        <div className="rounded-2xl border border-[#172122]/12 bg-white p-4">
          <div className="text-xs font-semibold text-[#474f50]">Tổng thu {summary.quarter}</div>
          <div className="tabular-nums mt-1.5 text-lg font-extrabold text-emerald-700 sm:text-xl">
            +{formatVnd(summary.totalCollectedVnd)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px] text-[#474f50]/75">
            {summary.activeMembersCount} TV IN • Khả dụng {formatVnd(summary.totalAvailableVnd)}
          </div>
        </div>

        <div className="rounded-2xl border border-[#172122]/12 bg-white p-4">
          <div className="text-xs font-semibold text-[#474f50]">Tổng chi {summary.quarter}</div>
          <div className="tabular-nums mt-1.5 text-lg font-extrabold text-[#0f1e0f] sm:text-xl">
            -{formatVnd(summary.totalExpensesVnd)}
          </div>
          <div className="tabular-nums mt-0.5 text-[11px] text-[#474f50]/75">
            Sân {formatVnd(courtCost)} • Nước {formatVnd(waterCost)}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            summary.closingBalanceVnd >= 0
              ? 'border-emerald-200 bg-emerald-50/80'
              : 'border-rose-200 bg-rose-50/80'
          }`}
        >
          <div className="text-xs font-semibold text-[#474f50]">
            Quyết toán cuối {summary.quarter}
          </div>
          <div
            className={`tabular-nums mt-1.5 text-lg font-extrabold sm:text-xl ${
              summary.closingBalanceVnd >= 0 ? 'text-emerald-800' : 'text-rose-700'
            }`}
          >
            {formatVnd(summary.closingBalanceVnd)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#474f50]">
            {summary.closingBalanceVnd >= 0 ? 'Dư chuyển sang quý sau' : 'Âm chuyển sang quý sau'}
          </div>
        </div>
      </div>

      {/* Expense Category Breakdown Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-[#172122]/10 bg-white px-4 py-3">
          <span className="text-xs font-semibold text-[#474f50]">Tiền sân HVCT</span>
          <span className="tabular-nums text-sm font-extrabold text-[#2b5bd7]">
            {formatVnd(courtCost)}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#172122]/10 bg-white px-4 py-3">
          <span className="text-xs font-semibold text-[#474f50]">Tiền nước (3 tháng)</span>
          <span className="tabular-nums text-sm font-extrabold text-[#0f1e0f]">
            {formatVnd(waterCost)}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#172122]/10 bg-white px-4 py-3">
          <span className="text-xs font-semibold text-[#474f50]">Bóng &amp; chi khác</span>
          <span className="tabular-nums text-sm font-extrabold text-[#0f1e0f]">
            {formatVnd(ballAndOtherCost)}
          </span>
        </div>
      </div>

      {/* Expense Breakdown + Cross-Quarter Settlement Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#172122]/12 bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#2b5bd7]" />
            <h3 className="font-bold text-[#0f1e0f]">Chi tiết khoản chi ({summary.quarter})</h3>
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
                    <span className="font-semibold text-[#172122]">{item.category}</span>
                    <div className="tabular-nums text-right">
                      <span className="font-bold text-[#0f1e0f]">{formatVnd(item.amountVnd)}</span>
                      <span className="ml-2 text-xs text-slate-400">({share}%)</span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#2b5bd7] transition-all"
                      style={{ width: `${Math.max(item.amountVnd > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  {item.note && <p className="text-xs text-[#474f50]">{item.note}</p>}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-extrabold text-[#0f1e0f]">
            <span>Tổng chi phí hoạt động</span>
            <span className="tabular-nums">{formatVnd(summary.totalExpensesVnd)}</span>
          </div>
        </div>

        {/* Full Settlement Table Across Quarters */}
        <div className="rounded-2xl border border-[#172122]/12 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-bold text-[#0f1e0f]">Quyết toán thu – chi từng quý</h3>
            <span className="text-xs text-[#474f50]">Bấm vào quý để xem chi tiết</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold text-[#474f50]">
                <tr>
                  <th className="pb-2.5 pr-2">Quý</th>
                  <th className="pb-2.5 px-2 text-right">Tồn đầu</th>
                  <th className="pb-2.5 px-2 text-right">Tổng thu</th>
                  <th className="pb-2.5 px-2 text-right">Tổng chi</th>
                  <th className="pb-2.5 pl-2 text-right">Quyết toán</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {quartersDesc.map((q) => {
                  const isCurrent = q.quarter === summary.quarter;
                  return (
                    <tr
                      key={q.quarter}
                      className={isCurrent ? 'bg-[#f4fbfc] font-bold text-[#0f1e0f]' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3 pr-2">
                        <button
                          type="button"
                          onClick={() => onSelectQuarter(q.quarter)}
                          className="text-left font-bold text-[#0f1e0f] hover:text-[#2b5bd7] hover:underline"
                        >
                          {q.quarter}
                        </button>
                      </td>
                      <td
                        className={`py-3 px-2 text-right ${
                          q.openingBalanceVnd < 0 ? 'text-rose-700' : 'text-slate-700'
                        }`}
                      >
                        {formatVnd(q.openingBalanceVnd)}
                      </td>
                      <td className="py-3 px-2 text-right text-emerald-700">
                        {formatVnd(q.totalCollectedVnd)}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-800">
                        {formatVnd(q.totalExpensesVnd)}
                      </td>
                      <td
                        className={`py-3 pl-2 text-right font-extrabold ${
                          q.closingBalanceVnd >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatVnd(q.closingBalanceVnd)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Quarterly Invoices / Receipts */}
      <section className="rounded-2xl border border-[#172122]/12 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2b5bd7]" />
            <div>
              <h3 className="font-bold text-[#0f1e0f]">
                Hóa đơn &amp; Chứng từ ({summary.quarter})
              </h3>
              <p className="text-xs text-[#474f50]">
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
                className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left transition hover:border-[#2b5bd7]"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-white">
                  <img
                    src={inv.src}
                    alt={inv.title}
                    loading="lazy"
                    className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#0f1e0f]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Phóng to
                  </span>
                </div>
                <div className="border-t border-slate-200 bg-white p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-bold text-[#0f1e0f]">{inv.title}</div>
                    <div className="tabular-nums shrink-0 text-sm font-extrabold text-[#2b5bd7]">
                      {formatVnd(inv.amountVnd)}
                    </div>
                  </div>
                  {inv.note && <p className="mt-1 text-xs text-[#474f50]">{inv.note}</p>}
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
