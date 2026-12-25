import { SEED_DATASET } from '../data/seedData';
import { calcSessionWeight, deriveMembersFromFundEntries, parseVnd } from '../domain/finance';
import { getUpcomingSessions } from '../domain/schedule';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClubDataset,
  DataSourceState,
  ExpenseItem,
  Member,
  QuarterFundEntry,
  SessionSlot,
} from '../domain/types';

const FETCH_TIMEOUT_MS = 8000;
const CACHE_KEY = 'clb358_dataset_cache_v1';
const LOCAL_ATTENDANCE_KEY = 'clb358_local_attendance_v1';
export const DEFAULT_GOOGLE_SHEET_ID = '1agwpudnd74dhNXQPLkue2VOWBCaimOCoLy6v0b-69kI';

const VALID_SLOTS = new Set<SessionSlot>(['T3', 'T5', 'CN']);
const VALID_STATUS = new Set<AttendanceStatus>(['IN', 'OUT']);

export function getEnvConfig() {
  const envSheetId = (import.meta.env.VITE_GOOGLE_SHEET_ID as string | undefined)?.trim() || '';
  const sheetId =
    envSheetId || (import.meta.env.MODE === 'test' ? '' : DEFAULT_GOOGLE_SHEET_ID);
  const appsScriptUrl =
    (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() || '';
  return {
    sheetId,
    appsScriptUrl,
    sheetUrl: sheetId
      ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/edit`
      : null,
  };
}

/**
 * RFC 4180 compliant CSV parser (handles quoted commas, escaped quotes, CRLF/LF, BOM).
 */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function rowsToObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSheetCsv(sheetId: string, sheetName: string): Promise<Record<string, string>[]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Không thể tải sheet "${sheetName}" (HTTP ${res.status})`);
  }
  const text = await res.text();
  if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
    throw new Error(`Sheet "${sheetName}" chưa được chia sẻ công khai (Anyone with the link can view).`);
  }
  return rowsToObjects(parseCsv(text));
}

export function parseMembersRows(rows: Record<string, string>[]): Member[] {
  return rows
    .filter((r) => (r.name || '').trim().length > 0)
    .map((r, idx) => ({
      id: r.member_id || `M${String(idx + 1).padStart(2, '0')}`,
      name: r.name.trim(),
      active: (r.active || 'TRUE').toUpperCase() !== 'FALSE',
      defaultT3: Number.parseFloat(r.default_t3 || '0') || 0,
      defaultT5: Number.parseFloat(r.default_t5 || '0') || 0,
      defaultCn: Number.parseFloat(r.default_cn || '0') || 0,
      note: (r.note || '').trim(),
    }));
}

export function parseFundRows(rows: Record<string, string>[]): QuarterFundEntry[] {
  return rows
    .filter((r) => (r.quarter || '').trim() && (r.member_name || '').trim())
    .map((r) => {
      const t3 = Number.parseFloat(r.t3 || '0') || 0;
      const t5 = Number.parseFloat(r.t5 || '0') || 0;
      const cn = Number.parseFloat(r.cn || '0') || 0;
      const weight = Number.parseFloat(r.weight || '') || calcSessionWeight(t3, t5, cn);
      const expectedVnd = parseVnd(r.expected_vnd);
      const paidVnd = parseVnd(r.paid_vnd);
      const debtVnd =
        r.debt_vnd !== undefined && r.debt_vnd !== ''
          ? parseVnd(r.debt_vnd)
          : Math.max(0, expectedVnd - paidVnd);
      const rawStatus = (r.status || '').toUpperCase();
      const status = rawStatus === 'OUT' ? 'OUT' : 'IN';

      return {
        quarter: r.quarter.trim(),
        memberName: r.member_name.trim(),
        status,
        t3,
        t5,
        cn,
        weight,
        expectedVnd,
        paidVnd,
        debtVnd,
        note: (r.note || '').trim(),
      };
    });
}

export function parseExpenseRows(rows: Record<string, string>[]): ExpenseItem[] {
  return rows
    .filter((r) => (r.quarter || '').trim() && (r.category || '').trim())
    .map((r) => ({
      quarter: r.quarter.trim(),
      category: r.category.trim(),
      amountVnd: parseVnd(r.amount_vnd),
      note: (r.note || '').trim(),
    }));
}

export function parseAttendanceRows(rows: Record<string, string>[]): AttendanceRecord[] {
  return rows
    .filter((r) => (r.session_date || '').trim() && (r.member_name || '').trim())
    .map((r) => {
      const slot = (r.session_slot || '').toUpperCase() as SessionSlot;
      const status = (r.status || '').toUpperCase() as AttendanceStatus;
      if (!VALID_SLOTS.has(slot) || !VALID_STATUS.has(status)) return null;
      return {
        sessionDate: r.session_date.trim(),
        sessionSlot: slot,
        memberName: r.member_name.trim(),
        status,
        updatedAt: (r.updated_at || '').trim(),
      };
    })
    .filter((x): x is AttendanceRecord => x !== null);
}

function loadLocalAttendance(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ATTENDANCE_KEY);
    if (!raw) return [];
    const nextSession = getUpcomingSessions()[0];
    if (!nextSession) {
      localStorage.removeItem(LOCAL_ATTENDANCE_KEY);
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    const snapshot =
      Array.isArray(parsed) || !parsed || typeof parsed !== 'object'
        ? null
        : (parsed as { sessionDate?: unknown; sessionSlot?: unknown; records?: unknown });
    if (
      snapshot &&
      (snapshot.sessionDate !== nextSession.date || snapshot.sessionSlot !== nextSession.slot)
    ) {
      localStorage.removeItem(LOCAL_ATTENDANCE_KEY);
      return [];
    }

    const records = Array.isArray(parsed) ? parsed : snapshot?.records;
    if (!Array.isArray(records)) {
      localStorage.removeItem(LOCAL_ATTENDANCE_KEY);
      return [];
    }

    const currentSessionRecords = records.filter(
      (record): record is AttendanceRecord =>
        isAttendanceRecord(record) &&
        record.sessionDate === nextSession.date &&
        record.sessionSlot === nextSession.slot,
    );
    if (currentSessionRecords.length === 0) {
      localStorage.removeItem(LOCAL_ATTENDANCE_KEY);
      return [];
    }
    saveLocalAttendance(currentSessionRecords);
    return currentSessionRecords;
  } catch {
    return [];
  }
}

function saveLocalAttendance(records: AttendanceRecord[]): void {
  try {
    const nextSession = getUpcomingSessions()[0];
    const currentSessionRecords = nextSession
      ? records.filter(
          (record) =>
            record.sessionDate === nextSession.date && record.sessionSlot === nextSession.slot,
        )
      : [];
    if (!nextSession || currentSessionRecords.length === 0) {
      localStorage.removeItem(LOCAL_ATTENDANCE_KEY);
      return;
    }
    localStorage.setItem(
      LOCAL_ATTENDANCE_KEY,
      JSON.stringify({
        sessionDate: nextSession.date,
        sessionSlot: nextSession.slot,
        records: currentSessionRecords,
      }),
    );
  } catch {
    // Ignore storage quota errors in restricted WebViews
  }
}

function isAttendanceRecord(value: unknown): value is AttendanceRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.sessionDate === 'string' &&
    (record.sessionSlot === 'T3' || record.sessionSlot === 'T5' || record.sessionSlot === 'CN') &&
    typeof record.memberName === 'string' &&
    (record.status === 'IN' || record.status === 'OUT') &&
    typeof record.updatedAt === 'string'
  );
}

function mergeLocalAttendance(
  records: AttendanceRecord[],
  attendanceLive: boolean,
): AttendanceRecord[] {
  if (attendanceLive) return records;
  return loadLocalAttendance().reduce(upsertAttendanceList, records);
}

export function upsertAttendanceList(
  list: AttendanceRecord[],
  record: AttendanceRecord,
): AttendanceRecord[] {
  const idx = list.findIndex(
    (item) =>
      item.sessionDate === record.sessionDate &&
      item.sessionSlot === record.sessionSlot &&
      item.memberName === record.memberName,
  );
  if (idx === -1) return [...list, record];
  const copy = [...list];
  copy[idx] = record;
  return copy;
}

export async function loadClubData(): Promise<{
  dataset: ClubDataset;
  source: DataSourceState;
}> {
  const { sheetId, appsScriptUrl, sheetUrl } = getEnvConfig();

  if (!sheetId) {
    return {
      dataset: {
        ...SEED_DATASET,
        attendance: mergeLocalAttendance(SEED_DATASET.attendance, false),
      },
      source: {
        mode: 'local',
        lastSyncedAt: null,
        errorMessage: null,
        sheetUrl: null,
        attendanceLive: Boolean(appsScriptUrl),
      },
    };
  }

  try {
    const [fundRows, expenseRows, attendanceRows] = await Promise.all([
      fetchSheetCsv(sheetId, 'Quarterly_Fund'),
      fetchSheetCsv(sheetId, 'Expenses'),
      fetchSheetCsv(sheetId, 'Attendance').catch(() => []),
    ]);

    const fundEntries = parseFundRows(fundRows);
    const dataset: ClubDataset = {
      members: deriveMembersFromFundEntries(fundEntries),
      fundEntries,
      expenses: parseExpenseRows(expenseRows),
      attendance: parseAttendanceRows(attendanceRows),
    };

    if (dataset.fundEntries.length === 0) {
      throw new Error('Google Sheet chưa có dữ liệu ở tab Quarterly_Fund.');
    }

    const syncedAt = new Date().toISOString();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ dataset, syncedAt }));
    } catch {
      // ignore
    }

    return {
      dataset: {
        ...dataset,
        attendance: mergeLocalAttendance(dataset.attendance, Boolean(appsScriptUrl)),
      },
      source: {
        mode: 'live',
        lastSyncedAt: syncedAt,
        errorMessage: null,
        sheetUrl,
        attendanceLive: Boolean(appsScriptUrl),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi kết nối Google Sheets';

    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as { dataset?: ClubDataset; syncedAt?: string };
        if (
          cached?.dataset &&
          Array.isArray(cached.dataset.members) &&
          Array.isArray(cached.dataset.fundEntries) &&
          Array.isArray(cached.dataset.expenses) &&
          Array.isArray(cached.dataset.attendance)
        ) {
          return {
            dataset: {
              ...cached.dataset,
              attendance: mergeLocalAttendance(
                cached.dataset.attendance,
                Boolean(appsScriptUrl),
              ),
            },
            source: {
              mode: 'cached',
              lastSyncedAt: typeof cached.syncedAt === 'string' ? cached.syncedAt : null,
              errorMessage: message,
              sheetUrl,
              attendanceLive: Boolean(appsScriptUrl),
            },
          };
        }
      }
    } catch {
      // ignore corrupted cache
    }

    return {
      dataset: {
        ...SEED_DATASET,
        attendance: mergeLocalAttendance(SEED_DATASET.attendance, false),
      },
      source: {
        mode: 'local',
        lastSyncedAt: null,
        errorMessage: message,
        sheetUrl,
        attendanceLive: Boolean(appsScriptUrl),
      },
    };
  }
}

export async function submitAttendance(
  record: Omit<AttendanceRecord, 'updatedAt'>,
  currentList: AttendanceRecord[],
  appsScriptUrlOverride?: string,
): Promise<{ record: AttendanceRecord; updated: AttendanceRecord[]; syncedToCloud: boolean }> {
  if (!VALID_SLOTS.has(record.sessionSlot)) {
    throw new Error('Buổi chơi không hợp lệ.');
  }
  if (!VALID_STATUS.has(record.status)) {
    throw new Error('Trạng thái điểm danh không hợp lệ.');
  }
  const cleanName = record.memberName.trim();
  if (!cleanName || cleanName.length > 60) {
    throw new Error('Tên thành viên không hợp lệ.');
  }

  const fullRecord: AttendanceRecord = {
    ...record,
    memberName: cleanName,
    updatedAt: new Date().toISOString(),
  };

  const appsScriptUrl =
    appsScriptUrlOverride !== undefined ? appsScriptUrlOverride : getEnvConfig().appsScriptUrl;
  if (!appsScriptUrl) {
    const baseList = currentList.length > 0 ? currentList : loadLocalAttendance();
    const nextList = upsertAttendanceList(baseList, fullRecord);
    saveLocalAttendance(nextList);
    return { record: fullRecord, updated: nextList, syncedToCloud: false };
  }

  // Google Apps Script Web App accepts text/plain JSON to avoid CORS preflight failures
  const res = await fetchWithTimeout(appsScriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      session_date: fullRecord.sessionDate,
      session_slot: fullRecord.sessionSlot,
      member_name: fullRecord.memberName,
      status: fullRecord.status,
    }),
  });

  if (!res.ok) {
    throw new Error(`Ghi điểm danh thất bại (HTTP ${res.status})`);
  }

  let payload: { ok?: boolean; error?: string } | null = null;
  try {
    payload = (await res.json()) as { ok?: boolean; error?: string };
  } catch {
    throw new Error('Phản hồi từ Google Apps Script không hợp lệ.');
  }

  if (!payload || payload.ok !== true) {
    throw new Error(payload?.error || 'Google Apps Script từ chối lưu điểm danh.');
  }

  const nextList = upsertAttendanceList(currentList, fullRecord);
  return { record: fullRecord, updated: nextList, syncedToCloud: true };
}
