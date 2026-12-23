import { describe, expect, it } from 'vitest';
import { SEED_EXPENSES, SEED_FUND_ENTRIES, SEED_MEMBERS } from '../data/seedData';
import {
  calcSessionWeight,
  calcSuggestedFee,
  compareQuarters,
  deriveMembersFromFundEntries,
  formatVnd,
  parseVnd,
  summarizeQuarters,
} from './finance';

describe('finance domain engine', () => {
  it('parses VND values across Excel/Vietnamese formats', () => {
    expect(parseVnd('$5,200,000')).toBe(5_200_000);
    expect(parseVnd('-$4,614,000')).toBe(-4_614_000);
    expect(parseVnd('($3,993,000)')).toBe(-3_993_000);
    expect(parseVnd('1.700.000 ₫')).toBe(1_700_000);
    expect(parseVnd('')).toBe(0);
    expect(parseVnd(2_200_000)).toBe(2_200_000);
  });

  it('computes weighted sessions with Sunday x1.5', () => {
    expect(calcSessionWeight(1, 1, 1)).toBe(3.5);
    expect(calcSessionWeight(0, 1, 1)).toBe(2.5);
    expect(calcSessionWeight(0, 0, 1)).toBe(1.5);
    expect(calcSessionWeight(1, 0, 0)).toBe(1);
    expect(calcSessionWeight(0, 0, 0)).toBe(0);
  });

  it('computes suggested fee rounded to 100k VND', () => {
    expect(calcSuggestedFee(3.5, 40_600_000, 24.5)).toBe(5_800_000);
    expect(calcSuggestedFee(1, 40_600_000, 24.5)).toBe(1_700_000);
    expect(calcSuggestedFee(0, 40_600_000, 24.5)).toBe(0);
  });

  it('sorts quarters chronologically across years', () => {
    const list = ['2027 Q1', '2026 Q4', '2026 Q2', '2026 Q3'];
    expect(list.sort(compareQuarters)).toEqual(['2026 Q2', '2026 Q3', '2026 Q4', '2027 Q1']);
  });

  it('matches exact Excel balances for 2026 Q2, Q3, Q4 and 2027 Q1 projection', () => {
    const summaries = summarizeQuarters(SEED_FUND_ENTRIES, SEED_EXPENSES);
    expect(summaries).toHaveLength(4);

    const [q2, q3, q4, q1Next] = summaries;

    // 2026 Q2
    expect(q2.quarter).toBe('2026 Q2');
    expect(q2.openingBalanceVnd).toBe(-3_993_000);
    expect(q2.totalAvailableVnd).toBe(30_007_000);
    expect(q2.totalExpensesVnd).toBe(29_042_000);
    expect(q2.closingBalanceVnd).toBe(965_000);

    // 2026 Q3 (auto carry-over from Q2 = +965,000)
    expect(q3.quarter).toBe('2026 Q3');
    expect(q3.openingBalanceVnd).toBe(965_000);
    expect(q3.totalAvailableVnd).toBe(32_465_000);
    expect(q3.totalExpensesVnd).toBe(37_079_000);
    expect(q3.closingBalanceVnd).toBe(-4_614_000);

    // 2026 Q4 (auto carry-over from Q3 = -4,614,000)
    expect(q4.quarter).toBe('2026 Q4');
    expect(q4.openingBalanceVnd).toBe(-4_614_000);
    expect(q4.totalAvailableVnd).toBe(35_286_000);
    expect(q4.totalExpensesVnd).toBe(37_936_000);
    expect(q4.closingBalanceVnd).toBe(-2_650_000);
    expect(q4.totalWeight).toBe(24.5);

    // 2027 Q1 projected expenses (28.1M court + 3*1.741M water + 3.45M balls = 36,773,000)
    expect(q1Next.quarter).toBe('2027 Q1');
    expect(q1Next.totalExpensesVnd).toBe(36_773_000);
  });

  it('merges Hà em into Tạ Minh Hà (18 members total) with accurate Q4 payment & schedule', () => {
    expect(SEED_MEMBERS).toHaveLength(18);
    const names = SEED_MEMBERS.map((m) => m.name);
    expect(names).toContain('Tạ Minh Hà');
    expect(names).not.toContain('Hà em');
    expect(names).toContain('Trần Dũng');

    const summaries = summarizeQuarters(SEED_FUND_ENTRIES, SEED_EXPENSES);
    const q4Ha = summaries[2].entries.find((e) => e.memberName === 'Tạ Minh Hà');
    expect(q4Ha).toBeDefined();
    expect(q4Ha?.t5).toBe(1);
    expect(q4Ha?.weight).toBe(1);
    expect(q4Ha?.paidVnd).toBe(3_000_000);
    expect(q4Ha?.debtVnd).toBe(0);
    expect(formatVnd(-2_650_000)).toContain('2.650.000');
  });

  it('derives active members and schedules directly from Quarterly_Fund without a Members sheet', () => {
    const derived = deriveMembersFromFundEntries(SEED_FUND_ENTRIES);
    expect(derived).toHaveLength(18);
    expect(derived.filter((m) => m.active)).toHaveLength(16);
    const duc = derived.find((m) => m.name === 'Đức');
    const ha = derived.find((m) => m.name === 'Tạ Minh Hà');
    expect(duc?.active).toBe(false);
    expect(ha?.active).toBe(true);
    expect(ha?.defaultT5).toBe(1);
  });
});
