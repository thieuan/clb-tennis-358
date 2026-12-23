import type { ExpenseItem, Member, QuarterFundEntry, QuarterSummary } from './types';

const OPENING_BALANCE_CATEGORY = 'tồn từ quý trước';

/**
 * Parse Vietnamese / Excel currency strings into integer VND.
 * Handles "$5,200,000", "-$4,614,000", "5.200.000 đ", "-3993000", or numbers.
 */
export function parseVnd(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value) : 0;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const trimmed = value.trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith('-') || (trimmed.startsWith('(') && trimmed.endsWith(')'));
  const digitsOnly = trimmed.replace(/[^0-9]/g, '');
  if (!digitsOnly) return 0;

  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isFinite(parsed)) return 0;
  return isNegative ? -parsed : parsed;
}

export function formatVnd(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('vi-VN').format(abs);
  return `${rounded < 0 ? '-' : ''}${formatted} ₫`;
}

export function formatVndCompact(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const sign = rounded < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    const text = Number.isInteger(m) ? String(m) : m.toFixed(2).replace(/\.?0+$/, '');
    return `${sign}${text}tr`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  return `${sign}${abs}₫`;
}

export function calcSessionWeight(t3: number, t5: number, cn: number): number {
  const safeT3 = Math.max(0, Number.isFinite(t3) ? t3 : 0);
  const safeT5 = Math.max(0, Number.isFinite(t5) ? t5 : 0);
  const safeCn = Math.max(0, Number.isFinite(cn) ? cn : 0);
  return Math.round((safeT3 + safeT5 + safeCn * 1.5) * 100) / 100;
}

export function calcSuggestedFee(weight: number, totalPoolVnd: number, totalWeight: number): number {
  if (weight <= 0 || totalWeight <= 0 || totalPoolVnd <= 0) return 0;
  const raw = (totalPoolVnd / totalWeight) * weight;
  // Round to nearest 100,000 VND for practical club collection
  return Math.round(raw / 100_000) * 100_000;
}

/**
 * Chronological comparator for quarter strings like "2026 Q2", "2026 Q4", "2027 Q1".
 */
export function compareQuarters(a: string, b: string): number {
  const parse = (q: string): [number, number] => {
    const match = q.match(/(\d{4})\s*Q([1-4])/i);
    if (!match) return [0, 0];
    return [Number.parseInt(match[1], 10), Number.parseInt(match[2], 10)];
  };
  const [ya, qa] = parse(a);
  const [yb, qb] = parse(b);
  if (ya !== yb) return ya - yb;
  if (qa !== qb) return qa - qb;
  return a.localeCompare(b);
}

export function isOpeningBalanceRow(category: string): boolean {
  return category.trim().toLowerCase() === OPENING_BALANCE_CATEGORY;
}

/**
 * Compute deterministic quarterly summaries with automatic carry-over balance.
 * Explicit "Tồn từ quý trước" row in Expenses overrides carry-over for that quarter
 * (used for the earliest historical quarter 2026 Q2 = -3,993,000 VND).
 */
export function summarizeQuarters(
  fundEntries: QuarterFundEntry[],
  expenses: ExpenseItem[],
): QuarterSummary[] {
  const quarterSet = new Set<string>();
  for (const e of fundEntries) quarterSet.add(e.quarter);
  for (const x of expenses) quarterSet.add(x.quarter);

  const quarters = Array.from(quarterSet).sort(compareQuarters);
  const summaries: QuarterSummary[] = [];

  let previousClosing: number | null = null;

  for (const quarter of quarters) {
    const qEntries = fundEntries.filter((e) => e.quarter === quarter);
    const qAllExpenses = expenses.filter((x) => x.quarter === quarter);

    const explicitOpening = qAllExpenses.find((x) => isOpeningBalanceRow(x.category));
    const operationalExpenses = qAllExpenses.filter((x) => !isOpeningBalanceRow(x.category));

    const openingBalanceVnd: number =
      explicitOpening !== undefined
        ? explicitOpening.amountVnd
        : (previousClosing ?? 0);

    const totalCollectedVnd: number = qEntries.reduce((sum, e) => sum + e.paidVnd, 0);
    const totalAvailableVnd: number = openingBalanceVnd + totalCollectedVnd;
    const totalExpensesVnd: number = operationalExpenses.reduce((sum, x) => sum + x.amountVnd, 0);
    const closingBalanceVnd: number = totalAvailableVnd - totalExpensesVnd;

    const activeMembersCount = qEntries.filter((e) => e.status === 'IN').length;
    const outMembersCount = qEntries.filter((e) => e.status === 'OUT').length;
    const totalWeight =
      Math.round(qEntries.reduce((sum, e) => sum + e.weight, 0) * 100) / 100;
    const totalExpectedVnd = qEntries.reduce((sum, e) => sum + e.expectedVnd, 0);
    const unitRateVnd =
      totalWeight > 0 ? Math.round(totalExpectedVnd / totalWeight) : 0;

    summaries.push({
      quarter,
      openingBalanceVnd,
      totalCollectedVnd,
      totalAvailableVnd,
      totalExpensesVnd,
      closingBalanceVnd,
      activeMembersCount,
      outMembersCount,
      totalWeight,
      totalExpectedVnd,
      unitRateVnd,
      entries: qEntries,
      expenses: operationalExpenses,
    });

    previousClosing = closingBalanceVnd;
  }

  return summaries;
}

/**
 * Derive club member roster and active status directly from Quarterly_Fund entries.
 * Active status and default T3/T5/CN schedule come from the latest quarter that has IN entries.
 */
export function deriveMembersFromFundEntries(fundEntries: QuarterFundEntry[]): Member[] {
  if (fundEntries.length === 0) return [];

  const quarters = Array.from(new Set(fundEntries.map((e) => e.quarter))).sort(compareQuarters);
  let latestActiveQuarter = quarters[quarters.length - 1];
  for (let i = quarters.length - 1; i >= 0; i--) {
    const q = quarters[i];
    if (fundEntries.some((e) => e.quarter === q && e.status === 'IN')) {
      latestActiveQuarter = q;
      break;
    }
  }

  const latestEntries = fundEntries.filter((e) => e.quarter === latestActiveQuarter);
  const latestMap = new Map<string, QuarterFundEntry>();
  for (const entry of latestEntries) {
    latestMap.set(entry.memberName, entry);
  }

  const seen = new Set<string>();
  const orderedNames: string[] = [];

  for (const entry of latestEntries) {
    if (!seen.has(entry.memberName)) {
      seen.add(entry.memberName);
      orderedNames.push(entry.memberName);
    }
  }

  return orderedNames.map((name, idx) => {
    const latest = latestMap.get(name)!;
    return {
      id: `M${String(idx + 1).padStart(2, '0')}`,
      name,
      active: latest.status === 'IN',
      defaultT3: latest.t3,
      defaultT5: latest.t5,
      defaultCn: latest.cn,
      note: latest.note,
    };
  });
}
