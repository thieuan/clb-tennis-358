import { useMemo, useState } from 'react';
import { AlertCircle, Users } from 'lucide-react';
import { formatVnd } from '../domain/finance';
import type { Member, QuarterSummary } from '../domain/types';

interface MembersSectionProps {
  members: Member[];
  quarters: QuarterSummary[];
  selectedQuarter: string;
  onSelectQuarter: (quarter: string) => void;
}

type RosterFilter = 'ALL' | 'IN' | 'OUT' | 'T3' | 'T5' | 'CN';

export function MembersSection({
  members,
  quarters,
  selectedQuarter,
  onSelectQuarter,
}: MembersSectionProps) {
  const [filter, setFilter] = useState<RosterFilter>('ALL');

  const summary = useMemo(
    () => quarters.find((q) => q.quarter === selectedQuarter) ?? quarters[quarters.length - 1],
    [quarters, selectedQuarter],
  );

  const memberNameSet = useMemo(() => new Set(members.map((m) => m.name)), [members]);

  const rosterEntries = useMemo(() => {
    if (!summary) return [];
    if (memberNameSet.size === 0) return summary.entries;
    return summary.entries.filter((e) => memberNameSet.has(e.memberName));
  }, [summary, memberNameSet]);

  const filtered = useMemo(() => {
    return rosterEntries.filter((e) => {
      if (filter === 'IN') return e.status === 'IN';
      if (filter === 'OUT') return e.status === 'OUT';
      if (filter === 'T3') return e.t3 > 0;
      if (filter === 'T5') return e.t5 > 0;
      if (filter === 'CN') return e.cn > 0;
      return true;
    });
  }, [rosterEntries, filter]);

  if (!summary) return null;

  const inCount = rosterEntries.filter((e) => e.status === 'IN').length;
  const outCount = rosterEntries.filter((e) => e.status === 'OUT').length;
  const t3Count = rosterEntries.filter((e) => e.t3 > 0).length;
  const t5Count = rosterEntries.filter((e) => e.t5 > 0).length;
  const cnCount = rosterEntries.filter((e) => e.cn > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Thành Viên & In/Out Theo Quý</h2>
          <p className="text-sm text-slate-500">
            Theo dõi trạng thái tham gia theo quý và các buổi đăng ký cố định (T3, T5, CN ×1.5).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quarters.map((q) => (
            <button
              key={q.quarter}
              type="button"
              onClick={() => onSelectQuarter(q.quarter)}
              className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                q.quarter === summary.quarter
                  ? 'bg-[#0b1f3a] text-lime-300 shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {q.quarter}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['ALL', `Tất cả (${rosterEntries.length})`],
            ['IN', `Đang IN (${inCount})`],
            ['OUT', `Đang OUT (${outCount})`],
            ['T3', `Thứ 3 (${t3Count})`],
            ['T5', `Thứ 5 (${t5Count})`],
            ['CN', `Chủ Nhật (${cnCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === key
                ? 'bg-blue-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((entry, idx) => (
          <div
            key={`${entry.quarter}-${entry.memberName}-${idx}`}
            className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
              entry.status === 'IN' ? 'border-slate-200' : 'border-slate-200/80 opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold ${
                    entry.status === 'IN'
                      ? 'bg-[#0b1f3a] text-lime-300'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {entry.memberName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{entry.memberName}</h3>
                  <div className="text-xs text-slate-500">
                    Hệ số buổi: <span className="font-semibold text-slate-700">{entry.weight}</span>
                  </div>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  entry.status === 'IN'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {entry.status}
              </span>
            </div>

            {/* Session Badges */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  entry.t3 > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-400'
                }`}
              >
                T3 (20-22h)
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  entry.t5 > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-400'
                }`}
              >
                T5 (20-22h)
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  entry.cn > 0 ? 'bg-lime-200 text-slate-900' : 'bg-slate-100 text-slate-400'
                }`}
              >
                CN (19-22h)
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
              <span className="text-slate-500">Đã đóng {summary.quarter}</span>
              <span className="font-bold text-slate-900">{formatVnd(entry.paidVnd)}</span>
            </div>

            {(entry.debtVnd > 0 || entry.note) && (
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {entry.note || `Còn thiếu ${formatVnd(entry.debtVnd)}`}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-400">
          <Users className="mb-2 h-8 w-8" />
          <p className="text-sm">Không có thành viên nào khớp bộ lọc này.</p>
        </div>
      )}
    </div>
  );
}
