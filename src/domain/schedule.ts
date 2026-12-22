import type { SessionSlot, UpcomingSession } from './types';

export interface ClubSessionDef {
  slot: SessionSlot;
  dayOfWeek: number; // 0 = Sun, 2 = Tue, 4 = Thu
  label: string;
  shortLabel: string;
  court: string;
  timeRange: string;
  weight: number;
}

export const CLUB_SCHEDULE: ClubSessionDef[] = [
  {
    slot: 'T3',
    dayOfWeek: 2,
    label: 'Thứ 3',
    shortLabel: 'T3',
    court: 'Sân 4',
    timeRange: '20:00 – 22:00',
    weight: 1,
  },
  {
    slot: 'T5',
    dayOfWeek: 4,
    label: 'Thứ 5',
    shortLabel: 'T5',
    court: 'Sân 3',
    timeRange: '20:00 – 22:00',
    weight: 1,
  },
  {
    slot: 'CN',
    dayOfWeek: 0,
    label: 'Chủ Nhật',
    shortLabel: 'CN',
    court: 'Sân 3',
    timeRange: '19:00 – 22:00',
    weight: 1.5,
  },
];

export const CLUB_INFO = {
  name: 'CLB Tennis 358',
  courtName: 'Sân HVCT Hà Đông',
  courtAddress: 'Học viện Chính trị, 124 Ngô Quyền, Quang Trung, Hà Đông, Hà Nội',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Hoc+vien+Chinh+tri+124+Ngo+Quyen+Ha+Dong+Ha+Noi',
};

function toVietnamDateParts(date: Date): { year: number; month: number; day: number; weekday: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number.parseInt(get('year'), 10),
    month: Number.parseInt(get('month'), 10),
    day: Number.parseInt(get('day'), 10),
    weekday: weekdayMap[get('weekday')] ?? date.getDay(),
  };
}

function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Return the next 3 scheduled tennis sessions (T3, T5, CN) starting from today (Vietnam time).
 */
export function getUpcomingSessions(now: Date = new Date()): UpcomingSession[] {
  const vnNow = toVietnamDateParts(now);
  const todayUtc = new Date(Date.UTC(vnNow.year, vnNow.month - 1, vnNow.day));
  const todayStr = formatYmd(vnNow.year, vnNow.month, vnNow.day);

  const sessions: UpcomingSession[] = [];

  for (let offset = 0; offset < 7 && sessions.length < 3; offset++) {
    const candidate = new Date(todayUtc.getTime() + offset * 86_400_000);
    const dow = candidate.getUTCDay();
    const def = CLUB_SCHEDULE.find((s) => s.dayOfWeek === dow);
    if (!def) continue;

    const y = candidate.getUTCFullYear();
    const m = candidate.getUTCMonth() + 1;
    const d = candidate.getUTCDate();
    const dateStr = formatYmd(y, m, d);

    sessions.push({
      date: dateStr,
      slot: def.slot,
      label: def.label,
      timeRange: def.timeRange,
      weight: def.weight,
      displayDate: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`,
      isToday: dateStr === todayStr,
    });
  }

  return sessions;
}
