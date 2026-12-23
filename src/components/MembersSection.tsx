import { useMemo, useState } from 'react';
import { AlertCircle, Users } from 'lucide-react';
import { calcSessionWeight, formatVnd } from '../domain/finance';
import type { Member, QuarterSummary } from '../domain/types';

interface MembersSectionProps {
  members: Member[];
  currentQuarter: QuarterSummary | null;
}

type RosterFilter = 'ALL' | 'T3' | 'T5' | 'CN';

export function MembersSection({ members, currentQuarter }: MembersSectionProps) {
  const [filter, setFilter] = useState<RosterFilter>('ALL');

  const activeMembers = useMemo(() => {
    const entryMap = new Map(
      (currentQuarter?.entries ?? []).map((entry) => [entry.memberName, entry]),
    );

    return members
      .filter((m) => m.active)
      .map((member) => {
        const entry = entryMap.get(member.name);
        const t3 = entry ? entry.t3 : member.defaultT3;
        const t5 = entry ? entry.t5 : member.defaultT5;
        const cn = entry ? entry.cn : member.defaultCn;
        const weight = entry ? entry.weight : calcSessionWeight(t3, t5, cn);
        return {
          id: member.id,
          name: member.name,
          t3,
          t5,
          cn,
          weight,
          paidVnd: entry?.paidVnd ?? 0,
          debtVnd: entry?.debtVnd ?? 0,
          note: entry?.note || member.note,
        };
      });
  }, [members, currentQuarter]);

  const filtered = useMemo(() => {
    return activeMembers.filter((m) => {
      if (filter === 'T3') return m.t3 > 0;
      if (filter === 'T5') return m.t5 > 0;
      if (filter === 'CN') return m.cn > 0;
      return true;
    });
  }, [activeMembers, filter]);

  const t3Count = activeMembers.filter((m) => m.t3 > 0).length;
  const t5Count = activeMembers.filter((m) => m.t5 > 0).length;
  const cnCount = activeMembers.filter((m) => m.cn > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
            Thành Viên CLB {currentQuarter ? `(${currentQuarter.quarter})` : ''}
          </h2>
          <p className="mt-1 text-sm text-[#474f50]">
            Hiển thị {activeMembers.length} thành viên đang hoạt động (active) trong quý hiện tại
            theo lịch đăng ký T3, T5, CN (×1,5).
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['ALL', `Tất cả (${activeMembers.length})`],
            ['T3', `Thứ 3 (${t3Count})`],
            ['T5', `Thứ 5 (${t5Count})`],
            ['CN', `Chủ Nhật (${cnCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === key
                ? 'bg-[#0f1e0f] text-[#ecf5f6]'
                : 'border border-[#172122]/15 bg-white text-[#474f50] hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Member Cards Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((member) => (
          <div
            key={member.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0f1e0f] text-sm font-extrabold text-[#ecf5f6]">
                  {member.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-[#0d223b]">{member.name}</h3>
                  <div className="text-xs text-slate-500">
                    Hệ số buổi:{' '}
                    <span className="font-semibold text-slate-700">{member.weight}</span>
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Active
              </span>
            </div>

            {/* Session Badges */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  member.t3 > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-400'
                }`}
              >
                T3 (20-22h)
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  member.t5 > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-400'
                }`}
              >
                T5 (20-22h)
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  member.cn > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-400'
                }`}
              >
                CN (19-22h)
              </span>
            </div>

            {currentQuarter && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-slate-500">Đã đóng {currentQuarter.quarter}</span>
                <span className="font-bold text-slate-900">{formatVnd(member.paidVnd)}</span>
              </div>
            )}

            {member.debtVnd > 0 ? (
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Còn thiếu {formatVnd(member.debtVnd)}</span>
              </div>
            ) : (
              member.note && (
                <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                  {member.note}
                </div>
              )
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
