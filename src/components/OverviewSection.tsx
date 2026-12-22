import {
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { formatVnd, formatVndCompact } from '../domain/finance';
import { CLUB_INFO, CLUB_SCHEDULE } from '../domain/schedule';
import type { AttendanceRecord, DataSourceState, QuarterSummary, UpcomingSession } from '../domain/types';

interface OverviewSectionProps {
  latestQuarter: QuarterSummary | null;
  upcomingSessions: UpcomingSession[];
  attendance: AttendanceRecord[];
  source: DataSourceState;
  onNavigate: (tab: 'fund' | 'members' | 'attendance' | 'gallery') => void;
}

export function OverviewSection({
  latestQuarter,
  upcomingSessions,
  attendance,
  source,
  onNavigate,
}: OverviewSectionProps) {
  const nextSession = upcomingSessions[0] ?? null;
  const nextSessionInCount = nextSession
    ? attendance.filter(
        (a) =>
          a.sessionDate === nextSession.date &&
          a.sessionSlot === nextSession.slot &&
          a.status === 'IN',
      ).length
    : 0;

  const balance = latestQuarter?.closingBalanceVnd ?? 0;
  const isPositive = balance >= 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="court-hero relative overflow-hidden rounded-3xl p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-lime-300 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-lime-400" />
              Sân HVCT Hà Đông • Sinh hoạt 3 buổi / tuần
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {CLUB_INFO.name}
            </h1>
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              Cổng thông tin minh bạch quỹ CLB theo quý, danh sách thành viên In/Out và điểm danh
              nhanh các buổi đánh Thứ 3, Thứ 5 và Chủ Nhật.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-lime-300"
              >
                <Calendar className="h-4 w-4" />
                Điểm danh tuần này
              </button>
              <a
                href={CLUB_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-lime-300" />
                Chỉ đường sân HVCT
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
              {source.sheetUrl && (
                <a
                  href={source.sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/15"
                >
                  Mở Google Sheets quản trị
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
              )}
            </div>
          </div>

          {/* Weekly schedule card inside hero */}
          <div className="w-full rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur lg:w-80">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-lime-300">
                Lịch đánh cố định
              </span>
              <Clock className="h-4 w-4 text-lime-300" />
            </div>
            <div className="space-y-2.5">
              {CLUB_SCHEDULE.map((item) => (
                <div
                  key={item.slot}
                  className="flex items-center justify-between rounded-xl bg-slate-950/30 px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-bold text-white">{item.label}</span>
                    <span className="ml-2 text-xs text-slate-300">{item.timeRange}</span>
                  </div>
                  <span className="rounded-md bg-lime-400/20 px-2 py-0.5 text-xs font-bold text-lime-300">
                    ×{item.weight}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-300">
              {CLUB_INFO.courtAddress}
            </p>
          </div>
        </div>
      </section>

      {/* KPI Quick Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('fund')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tồn quỹ {latestQuarter?.quarter ?? 'hiện tại'}
            </span>
            <Wallet className="h-5 w-5 text-blue-700" />
          </div>
          <div
            className={`mt-2 flex items-center gap-2 text-2xl font-extrabold ${
              isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-5 w-5 shrink-0" />
            ) : (
              <TrendingDown className="h-5 w-5 shrink-0" />
            )}
            <span>{formatVnd(balance)}</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            Thu {formatVndCompact(latestQuarter?.totalCollectedVnd ?? 0)} • Chi{' '}
            {formatVndCompact(latestQuarter?.totalExpensesVnd ?? 0)} → Xem sổ quỹ
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Thành viên IN ({latestQuarter?.quarter ?? ''})
            </span>
            <Users className="h-5 w-5 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {latestQuarter?.activeMembersCount ?? 0}
            <span className="ml-1.5 text-sm font-medium text-slate-500">
              / {(latestQuarter?.activeMembersCount ?? 0) + (latestQuarter?.outMembersCount ?? 0)} thành viên
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            Tổng hệ số: {latestQuarter?.totalWeight ?? 0} buổi • Xem danh sách In/Out →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Buổi đánh sắp tới
            </span>
            <Calendar className="h-5 w-5 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {nextSession ? `${nextSession.label} (${nextSession.displayDate})` : 'Tuần này'}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            {nextSession?.timeRange} • {nextSessionInCount} người đã báo đi → Điểm danh
          </p>
        </button>
      </section>
    </div>
  );
}
