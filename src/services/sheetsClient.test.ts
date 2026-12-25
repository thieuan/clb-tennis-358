import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadClubData,
  parseAttendanceRows,
  parseCsv,
  parseFundRows,
  submitAttendance,
  upsertAttendanceList,
} from './sheetsClient';

function createLocalStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  } as Storage;
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createLocalStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('sheetsClient CSV parsing and attendance upsert', () => {
  it('parses RFC 4180 CSV with quoted commas and BOM', () => {
    const csv = '\uFEFFname,amount,note\r\n"An","$5,200,000","Đóng đủ, đúng hạn"\r\n"Đức","$0","* Nợ 2800K"';
    const rows = parseCsv(csv);
    expect(rows).toEqual([
      ['name', 'amount', 'note'],
      ['An', '$5,200,000', 'Đóng đủ, đúng hạn'],
      ['Đức', '$0', '* Nợ 2800K'],
    ]);
  });

  it('parses Quarterly_Fund rows with fallback weight & debt calculation', () => {
    const entries = parseFundRows([
      {
        quarter: '2026 Q4',
        member_name: 'An',
        status: 'IN',
        t3: '1',
        t5: '1',
        cn: '1',
        weight: '',
        expected_vnd: '5200000',
        paid_vnd: '5200000',
        debt_vnd: '',
        note: '',
      },
      {
        quarter: '2026 Q4',
        member_name: 'Đức',
        status: 'OUT',
        t3: '0',
        t5: '0',
        cn: '0',
        weight: '0',
        expected_vnd: '2800000',
        paid_vnd: '0',
        debt_vnd: '',
        note: '* Nợ 2800K',
      },
    ]);

    expect(entries[0].weight).toBe(3.5);
    expect(entries[0].debtVnd).toBe(0);
    expect(entries[1].status).toBe('OUT');
    expect(entries[1].debtVnd).toBe(2_800_000);
  });

  it('filters invalid attendance slots/statuses and deduplicates upserts', () => {
    const parsed = parseAttendanceRows([
      { session_date: '2026-12-22', session_slot: 'T3', member_name: 'An', status: 'IN', updated_at: '' },
      { session_date: '2026-12-22', session_slot: 'INVALID', member_name: 'An', status: 'IN', updated_at: '' },
    ]);
    expect(parsed).toHaveLength(1);

    const updated = upsertAttendanceList(parsed, {
      sessionDate: '2026-12-22',
      sessionSlot: 'T3',
      memberName: 'An',
      status: 'OUT',
      updatedAt: '2026-12-22T12:00:00Z',
    });
    expect(updated).toHaveLength(1);
    expect(updated[0].status).toBe('OUT');
  });

  it('throws when Apps Script returns HTTP 200 with ok: false', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: false, error: 'Member not found in club roster.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(
      submitAttendance(
        { sessionDate: '2026-12-22', sessionSlot: 'T3', memberName: 'Unknown', status: 'IN' },
        [],
        'https://script.google.com/macros/s/fake/exec',
      ),
    ).rejects.toThrow('Member not found in club roster.');

    fetchSpy.mockRestore();
  });

  it('stores only the next session locally and clears it when the Vietnam date changes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T10:00:00.000Z'));

    const first = await submitAttendance(
      { sessionDate: '2026-12-22', sessionSlot: 'T3', memberName: 'An', status: 'IN' },
      [],
      '',
    );
    const second = await submitAttendance(
      { sessionDate: '2026-12-22', sessionSlot: 'T3', memberName: 'Bình', status: 'OUT' },
      first.updated,
      '',
    );
    await submitAttendance(
      { sessionDate: '2026-12-24', sessionSlot: 'T5', memberName: 'Chi', status: 'IN' },
      second.updated,
      '',
    );

    const snapshot = JSON.parse(
      localStorage.getItem('clb358_local_attendance_v1') || 'null',
    ) as { sessionDate: string; sessionSlot: string; records: unknown[] };
    expect(snapshot.sessionDate).toBe('2026-12-22');
    expect(snapshot.sessionSlot).toBe('T3');
    expect(snapshot.records).toHaveLength(2);
    expect((await loadClubData()).dataset.attendance.map((record) => record.memberName)).toEqual([
      'An',
      'Bình',
    ]);

    vi.setSystemTime(new Date('2026-12-22T17:00:00.000Z'));
    expect((await loadClubData()).dataset.attendance).toEqual([]);
    expect(localStorage.getItem('clb358_local_attendance_v1')).toBeNull();
  });

  it('merges local next-session attendance with read-only Google Sheets data', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T10:00:00.000Z'));
    vi.stubEnv('VITE_GOOGLE_SHEET_ID', 'test-sheet-id');

    await submitAttendance(
      { sessionDate: '2026-12-22', sessionSlot: 'T3', memberName: 'An', status: 'IN' },
      [],
      '',
    );
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('Quarterly_Fund')) {
        return new Response(
          'quarter,member_name,status,t3,t5,cn,weight,expected_vnd,paid_vnd,debt_vnd,note\n2026 Q4,An,IN,1,0,0,1,0,0,0,',
        );
      }
      if (url.includes('Expenses')) {
        return new Response('quarter,category,amount_vnd,note');
      }
      return new Response('session_date,session_slot,member_name,status,updated_at');
    });

    const result = await loadClubData();
    expect(result.source.mode).toBe('live');
    expect(result.source.attendanceLive).toBe(false);
    expect(result.dataset.attendance).toHaveLength(1);
    expect(result.dataset.attendance[0].memberName).toBe('An');
  });
});
