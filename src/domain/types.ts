export type SessionSlot = 'T3' | 'T5' | 'CN';

export type MemberQuarterStatus = 'IN' | 'OUT';

export type AttendanceStatus = 'IN' | 'OUT';

export interface Member {
  id: string;
  name: string;
  active: boolean;
  defaultT3: number;
  defaultT5: number;
  defaultCn: number;
  note: string;
}

export interface QuarterFundEntry {
  quarter: string;
  memberName: string;
  status: MemberQuarterStatus;
  t3: number;
  t5: number;
  cn: number;
  weight: number;
  expectedVnd: number;
  paidVnd: number;
  debtVnd: number;
  note: string;
}

export interface ExpenseItem {
  quarter: string;
  category: string;
  amountVnd: number;
  note: string;
}

export interface QuarterSummary {
  quarter: string;
  openingBalanceVnd: number;
  totalCollectedVnd: number;
  totalAvailableVnd: number;
  totalExpensesVnd: number;
  closingBalanceVnd: number;
  activeMembersCount: number;
  outMembersCount: number;
  totalWeight: number;
  totalExpectedVnd: number;
  unitRateVnd: number;
  entries: QuarterFundEntry[];
  expenses: ExpenseItem[];
}

export interface AttendanceRecord {
  sessionDate: string; // YYYY-MM-DD (Asia/Ho_Chi_Minh)
  sessionSlot: SessionSlot;
  memberName: string;
  status: AttendanceStatus;
  updatedAt: string;
}

export interface UpcomingSession {
  date: string; // YYYY-MM-DD
  slot: SessionSlot;
  label: string;
  timeRange: string;
  weight: number;
  displayDate: string;
  isToday: boolean;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
}

export interface QuarterInvoice {
  id: string;
  quarter: string;
  title: string;
  amountVnd: number;
  src: string;
  note: string;
}

export interface ClubDataset {
  members: Member[];
  fundEntries: QuarterFundEntry[];
  expenses: ExpenseItem[];
  attendance: AttendanceRecord[];
}

export type DataSourceMode = 'live' | 'cached' | 'local';

export interface DataSourceState {
  mode: DataSourceMode;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  sheetUrl: string | null;
  attendanceLive: boolean;
}
