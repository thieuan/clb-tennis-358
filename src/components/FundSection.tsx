import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, Receipt, Search, Wallet } from 'lucide-react';
import { formatVnd } from '../domain/finance';
import type { QuarterSummary } from '../domain/types';

interface FundSectionProps {
  quarters: QuarterSummary[];
  selectedQuarter: string;
  onSelectQuarter: (quarter: string) => void;
  onOpenExpenses: () => void;
}

type FundFilter = 'ALL' | 'PAID' | 'DEBT';

export function FundSection({
  quarters,
  selectedQuarter,
  onSelectQuarter,
  onOpenExpenses,
}: FundSectionProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FundFilter>('ALL');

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
    </div>
  );
}
