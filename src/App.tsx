import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import {
  CalendarCheck,
  Database,
  Home,
  Receipt,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { AttendanceSection } from './components/AttendanceSection';
import { ExpensesSection } from './components/ExpensesSection';
import { FundSection } from './components/FundSection';
import { MembersSection } from './components/MembersSection';
import { OverviewSection } from './components/OverviewSection';
import { CLUB_PHOTOS, QUARTER_INVOICES, SEED_DATASET } from './data/seedData';
import { summarizeQuarters } from './domain/finance';
import { CLUB_INFO, getUpcomingSessions } from './domain/schedule';
import type { AttendanceStatus, ClubDataset, DataSourceState, SessionSlot } from './domain/types';
import { loadClubData, submitAttendance, upsertAttendanceList } from './services/sheetsClient';

type TabKey = 'overview' | 'fund' | 'expenses' | 'members' | 'attendance';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof Home }> = [
  { key: 'overview', label: 'Trang chủ', icon: Home },
  { key: 'fund', label: 'Quỹ CLB', icon: Wallet },
  { key: 'expenses', label: 'Chi phí', icon: Receipt },
  { key: 'members', label: 'Thành viên', icon: Users },
  { key: 'attendance', label: 'Điểm danh', icon: CalendarCheck },
];

function getVietnamDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    const hash = window.location.hash.slice(1);
    return NAV_ITEMS.find(({ key }) => key === hash)?.key ?? 'overview';
  });
  const [dataset, setDataset] = useState<ClubDataset>(SEED_DATASET);
  const [source, setSource] = useState<DataSourceState>({
    mode: 'local',
    lastSyncedAt: null,
    errorMessage: null,
    sheetUrl: null,
    attendanceLive: false,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [vietnamDate, setVietnamDate] = useState(getVietnamDateKey);

  const navigateToTab = useCallback((tab: TabKey) => {
    const nextHash = `#${tab}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${nextHash}`,
      );
    }
    setActiveTab(tab);
  }, []);

  const handleTabLinkClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, tab: TabKey) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      navigateToTab(tab);
    },
    [navigateToTab],
  );

  useEffect(() => {
    const syncTabFromUrl = () => {
      const hash = window.location.hash.slice(1);
      setActiveTab(NAV_ITEMS.find(({ key }) => key === hash)?.key ?? 'overview');
    };
    window.addEventListener('popstate', syncTabFromUrl);
    window.addEventListener('hashchange', syncTabFromUrl);
    return () => {
      window.removeEventListener('popstate', syncTabFromUrl);
      window.removeEventListener('hashchange', syncTabFromUrl);
    };
  }, []);

  const quarters = useMemo(
    () => summarizeQuarters(dataset.fundEntries, dataset.expenses),
    [dataset.fundEntries, dataset.expenses],
  );

  const [selectedQuarter, setSelectedQuarter] = useState<string>('2026 Q4');
  const [hasPickedQuarter, setHasPickedQuarter] = useState(false);

  const handleSelectQuarter = useCallback((quarter: string) => {
    setHasPickedQuarter(true);
    setSelectedQuarter(quarter);
  }, []);

  const latestQuarter = useMemo(() => {
    const withMembers = quarters.filter((q) => q.activeMembersCount > 0);
    return withMembers[withMembers.length - 1] ?? quarters[quarters.length - 1] ?? null;
  }, [quarters]);

  useEffect(() => {
    if (!hasPickedQuarter && latestQuarter) {
      setSelectedQuarter(latestQuarter.quarter);
    } else if (quarters.length > 0 && !quarters.some((q) => q.quarter === selectedQuarter)) {
      setSelectedQuarter(quarters[quarters.length - 1].quarter);
    }
  }, [quarters, latestQuarter, selectedQuarter, hasPickedQuarter]);

  const upcomingSessions = useMemo(() => getUpcomingSessions(), [vietnamDate]);

  const refreshData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const result = await loadClubData();
      setDataset(result.dataset);
      setSource(result.source);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextVietnamDate = getVietnamDateKey();
      if (nextVietnamDate !== vietnamDate) {
        setVietnamDate(nextVietnamDate);
        void refreshData();
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [refreshData, vietnamDate]);

  const handleSubmitAttendance = useCallback(
    async (
      sessionDate: string,
      sessionSlot: SessionSlot,
      memberName: string,
      status: AttendanceStatus,
    ) => {
      const { record } = await submitAttendance(
        { sessionDate, sessionSlot, memberName, status },
        dataset.attendance,
      );
      setDataset((prev) => ({
        ...prev,
        attendance: upsertAttendanceList(prev.attendance, record),
      }));
    },
    [dataset.attendance],
  );

  const isLanding = activeTab === 'overview';

  const sourceBadge =
    source.mode === 'live'
      ? { text: 'Google Sheets trực tiếp', cls: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10' }
      : source.mode === 'cached'
        ? { text: 'Bản đệm offline', cls: 'text-amber-200 border-amber-300/30 bg-amber-400/10' }
        : { text: 'Dữ liệu khởi tạo', cls: 'text-[#ecf5f6]/80 border-white/15 bg-white/5' };

  return (
    <div className="min-h-screen bg-[#f4fbfc] pb-20 text-[#172122] sm:pb-12">
      {/* Championship Evergreen Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f1e0f]/95 text-[#ecf5f6] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#overview"
            onClick={(event) => handleTabLinkClick(event, 'overview')}
            className="flex items-baseline gap-2.5 text-left"
          >
            <span className="font-display text-2xl tracking-wide text-[#ecf5f6]">
              TENNIS <span className="text-[#5988f3]">358</span>
            </span>
            <span className="hidden text-xs font-medium text-[#ecf5f6]/65 sm:inline">
              {CLUB_INFO.courtName}
            </span>
          </a>

          {/* Desktop Navigation — clean 16px links */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ key, label }) => {
              const active = activeTab === key;
              return (
                <a
                  key={key}
                  href={`#${key}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => handleTabLinkClick(event, key)}
                  className={`rounded-lg px-3.5 py-2 text-[15px] font-medium transition ${
                    active
                      ? 'bg-[#5988f3] text-[#0f1e0f] font-semibold'
                      : 'text-[#ecf5f6]/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>

          {/* Sync Status & Refresh */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium lg:inline-flex ${sourceBadge.cls}`}
            >
              <Database className="h-3 w-3" />
              {sourceBadge.text}
            </span>
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={isRefreshing}
              title="Làm mới dữ liệu"
              aria-label="Làm mới dữ liệu"
              className="rounded-lg border border-white/15 bg-white/5 p-2 text-[#ecf5f6]/85 transition hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={isLanding ? '' : 'mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8'}>
        {source.errorMessage && (
          <div
            className={`${
              isLanding ? 'mx-auto max-w-6xl px-4 pt-4 sm:px-6' : 'mb-4'
            }`}
          >
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
              Đang dùng dữ liệu dự phòng ({source.errorMessage})
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewSection
            members={dataset.members}
            latestQuarter={latestQuarter}
            upcomingSessions={upcomingSessions}
            attendance={dataset.attendance}
            photos={CLUB_PHOTOS}
            source={source}
            onNavigate={navigateToTab}
          />
        )}

        {activeTab === 'fund' && (
          <FundSection
            quarters={quarters}
            selectedQuarter={selectedQuarter}
            onSelectQuarter={handleSelectQuarter}
            onOpenExpenses={() => navigateToTab('expenses')}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesSection
            quarters={quarters}
            invoices={QUARTER_INVOICES}
            selectedQuarter={selectedQuarter}
            onSelectQuarter={handleSelectQuarter}
          />
        )}

        {activeTab === 'members' && (
          <MembersSection members={dataset.members} currentQuarter={latestQuarter} />
        )}

        {activeTab === 'attendance' && (
          <AttendanceSection
            members={dataset.members}
            sessions={upcomingSessions}
            attendance={dataset.attendance}
            attendanceLive={source.attendanceLive}
            onSubmitAttendance={handleSubmitAttendance}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-[#f4fbfc]/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <a
                key={key}
                href={`#${key}`}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => handleTabLinkClick(event, key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
                  active ? 'text-[#0f1e0f]' : 'text-[#474f50]/65'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#2b5bd7]' : 'text-[#474f50]/60'}`} />
                <span>{label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
