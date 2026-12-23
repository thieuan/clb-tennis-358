import { useCallback, useEffect, useMemo, useState } from 'react';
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

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [dataset, setDataset] = useState<ClubDataset>(SEED_DATASET);
  const [source, setSource] = useState<DataSourceState>({
    mode: 'local',
    lastSyncedAt: null,
    errorMessage: null,
    sheetUrl: null,
    attendanceLive: false,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const upcomingSessions = useMemo(() => getUpcomingSessions(), []);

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

  const handleSubmitAttendance = useCallback(
    async (
      sessionDate: string,
      sessionSlot: SessionSlot,
      memberName: string,
      status: AttendanceStatus,
    ) => {
      const { record } = await submitAttendance(
        { sessionDate, sessionSlot, memberName, status },
        [],
      );
      setDataset((prev) => ({
        ...prev,
        attendance: upsertAttendanceList(prev.attendance, record),
      }));
    },
    [],
  );

  const sourceBadge =
    source.mode === 'live'
      ? { text: 'Google Sheets trực tiếp', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
      : source.mode === 'cached'
        ? { text: 'Bản đệm offline', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
        : { text: 'Dữ liệu khởi tạo', cls: 'bg-slate-100 text-slate-700 border-slate-200' };

  return (
    <div className="min-h-screen bg-[#f8f7f4] pb-20 sm:pb-12">
      {/* Editorial Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#f8f7f4]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0d223b] text-sm font-extrabold text-white">
              358
            </div>
            <div>
              <div className="text-sm font-extrabold leading-tight text-[#0d223b] sm:text-base">
                {CLUB_INFO.name}
              </div>
              <div className="text-[11px] text-slate-500">{CLUB_INFO.courtName}</div>
            </div>
          </button>

          {/* Desktop Tabs */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#0d223b] text-white'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-[#0d223b]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Sync Status & Refresh */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${sourceBadge.cls}`}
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
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {source.errorMessage && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            Đang dùng dữ liệu dự phòng ({source.errorMessage})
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
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'fund' && (
          <FundSection
            quarters={quarters}
            selectedQuarter={selectedQuarter}
            onSelectQuarter={handleSelectQuarter}
            onOpenExpenses={() => setActiveTab('expenses')}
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

      {/* Mobile Bottom Navigation (Zalo / Phone Friendly) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-[#f8f7f4]/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-bold transition ${
                  active ? 'text-[#0d223b]' : 'text-slate-400'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#1a4b84]' : 'text-slate-400'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
