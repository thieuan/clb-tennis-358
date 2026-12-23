import { calcSessionWeight } from '../domain/finance';
import type {
  ClubDataset,
  ExpenseItem,
  GalleryPhoto,
  Member,
  QuarterFundEntry,
  QuarterInvoice,
} from '../domain/types';

export const SEED_MEMBERS: Member[] = [
  { id: 'M01', name: 'An', active: true, defaultT3: 1, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M02', name: 'Tùng', active: true, defaultT3: 1, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M03', name: 'Tâm', active: true, defaultT3: 0, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M04', name: 'Quốc', active: true, defaultT3: 1, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M05', name: 'Minh', active: true, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M06', name: 'Tân', active: true, defaultT3: 0, defaultT5: 0, defaultCn: 1, note: '' },
  { id: 'M07', name: 'Tạ Minh Hà', active: true, defaultT3: 0, defaultT5: 1, defaultCn: 0, note: 'Hà em' },
  { id: 'M08', name: 'Đức', active: false, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '* Nợ 2800K' },
  { id: 'M09', name: 'B.sĩ Hiếu', active: true, defaultT3: 0, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M10', name: 'A Hà', active: true, defaultT3: 0, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M11', name: 'Chiến', active: true, defaultT3: 1, defaultT5: 1, defaultCn: 1, note: '' },
  { id: 'M12', name: 'Khánh', active: true, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M13', name: 'Hoành', active: false, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M14', name: 'A Hoàn', active: true, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M15', name: 'Dương Quý', active: true, defaultT3: 1, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M16', name: 'Hoàng', active: true, defaultT3: 0, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M17', name: 'Hoàng Anh', active: true, defaultT3: 1, defaultT5: 0, defaultCn: 0, note: '' },
  { id: 'M18', name: 'Trần Dũng', active: true, defaultT3: 1, defaultT5: 0, defaultCn: 0, note: '' },
];

const q2Paid: Record<string, number> = {
  An: 5_200_000,
  Tùng: 5_200_000,
  Tâm: 3_500_000,
  Quốc: 1_500_000,
  Minh: 1_200_000,
  Tân: 3_500_000,
  'Tạ Minh Hà': 0,
  Đức: 0,
  'B.sĩ Hiếu': 2_000_000,
  'A Hà': 3_200_000,
  Chiến: 5_200_000,
  Khánh: 0,
  Hoành: 0,
};

const q3Paid: Record<string, number> = {
  An: 3_800_000,
  Tùng: 3_800_000,
  Tâm: 3_800_000,
  Quốc: 1_200_000,
  Minh: 2_400_000,
  Tân: 2_800_000,
  'Tạ Minh Hà': 2_400_000,
  'B.sĩ Hiếu': 1_700_000,
  'A Hà': 1_700_000,
  Chiến: 3_800_000,
  Khánh: 2_400_000,
  Hoành: 1_700_000,
};

const q4Paid: Record<string, number> = {
  An: 5_200_000,
  Tùng: 5_200_000,
  Tâm: 3_800_000,
  Quốc: 1_500_000,
  Minh: 3_000_000,
  Tân: 3_800_000,
  'Tạ Minh Hà': 3_000_000,
  Đức: 0,
  'B.sĩ Hiếu': 2_200_000,
  'A Hà': 2_200_000,
  Chiến: 3_800_000,
  Khánh: 1_500_000,
  Hoành: 0,
  'A Hoàn': 2_200_000,
  'Dương Quý': 1_500_000,
  Hoàng: 0,
  'Hoàng Anh': 1_000_000,
};

const q4Expected: Record<string, number> = {
  An: 5_200_000,
  Tùng: 5_200_000,
  Tâm: 3_800_000,
  Quốc: 1_500_000,
  Minh: 3_000_000,
  Tân: 3_800_000,
  'Tạ Minh Hà': 3_000_000,
  Đức: 2_800_000,
  'B.sĩ Hiếu': 2_200_000,
  'A Hà': 2_200_000,
  Chiến: 3_800_000,
  Khánh: 1_500_000,
  Hoành: 0,
  'A Hoàn': 2_200_000,
  'Dương Quý': 1_500_000,
  Hoàng: 1_700_000,
  'Hoàng Anh': 1_000_000,
  'Trần Dũng': 0,
};

const q4Schedule: Record<string, [number, number, number]> = {
  An: [1, 1, 1],
  Tùng: [1, 1, 1],
  Tâm: [0, 1, 1],
  Quốc: [1, 0, 0],
  Minh: [0, 0, 0],
  Tân: [0, 0, 1],
  'Tạ Minh Hà': [0, 1, 0],
  Đức: [0, 0, 0],
  'B.sĩ Hiếu': [0, 1, 1],
  'A Hà': [0, 1, 1],
  Chiến: [1, 1, 1],
  Khánh: [0, 0, 0],
  Hoành: [0, 0, 0],
  'A Hoàn': [0, 0, 0],
  'Dương Quý': [1, 0, 0],
  Hoàng: [0, 0, 0],
  'Hoàng Anh': [1, 0, 0],
  'Trần Dũng': [1, 0, 0],
};

function buildQuarterEntries(
  quarter: string,
  paidMap: Record<string, number>,
  isQ4: boolean,
): QuarterFundEntry[] {
  return SEED_MEMBERS.map((member) => {
    const paidVnd = paidMap[member.name] ?? 0;
    if (isQ4) {
      const [t3, t5, cn] = q4Schedule[member.name] ?? [0, 0, 0];
      const expectedVnd = q4Expected[member.name] ?? 0;
      const isOut = member.name === 'Đức' || member.name === 'Hoành';
      const status = !isOut && (paidVnd > 0 || t3 + t5 + cn > 0 || expectedVnd > 0) ? 'IN' : 'OUT';
      const debtVnd = Math.max(0, expectedVnd - paidVnd);
      return {
        quarter,
        memberName: member.name,
        status,
        t3,
        t5,
        cn,
        weight: calcSessionWeight(t3, t5, cn),
        expectedVnd,
        paidVnd,
        debtVnd,
        note: member.name === 'Đức' ? '* Nợ 2800K' : '',
      };
    }

    return {
      quarter,
      memberName: member.name,
      status: paidVnd > 0 ? 'IN' : 'OUT',
      t3: 0,
      t5: 0,
      cn: 0,
      weight: 0,
      expectedVnd: paidVnd,
      paidVnd,
      debtVnd: 0,
      note: '',
    };
  });
}

export const SEED_FUND_ENTRIES: QuarterFundEntry[] = [
  ...buildQuarterEntries('2026 Q2', q2Paid, false),
  {
    quarter: '2026 Q2',
    memberName: 'Thu khác / Điều chỉnh Q2',
    status: 'OUT',
    t3: 0,
    t5: 0,
    cn: 0,
    weight: 0,
    expectedVnd: 3_500_000,
    paidVnd: 3_500_000,
    debtVnd: 0,
    note: 'Khớp tổng C21 file Excel gốc (30.007.000 ₫)',
  },
  ...buildQuarterEntries('2026 Q3', q3Paid, false),
  ...buildQuarterEntries('2026 Q4', q4Paid, true),
];

export const SEED_EXPENSES: ExpenseItem[] = [
  { quarter: '2026 Q2', category: 'Tồn từ quý trước', amountVnd: -3_993_000, note: 'Số dư chuyển từ 2026 Q1' },
  { quarter: '2026 Q2', category: 'Chi Tiền Sân HVCT', amountVnd: 20_950_000, note: '' },
  { quarter: '2026 Q2', category: 'Chi Tiền Nước T0', amountVnd: 1_418_000, note: 'Tháng đầu quý' },
  { quarter: '2026 Q2', category: 'Chi Tiền Nước T1', amountVnd: 1_545_000, note: 'Tháng giữa quý' },
  { quarter: '2026 Q2', category: 'Chi Tiền Nước T2', amountVnd: 1_629_000, note: 'Tháng cuối quý' },
  { quarter: '2026 Q2', category: 'Bóng', amountVnd: 3_500_000, note: '' },
  { quarter: '2026 Q2', category: 'Chi khác', amountVnd: 0, note: '' },

  { quarter: '2026 Q3', category: 'Chi Tiền Sân HVCT', amountVnd: 27_800_000, note: '' },
  { quarter: '2026 Q3', category: 'Chi Tiền Nước T0', amountVnd: 1_943_000, note: 'Tháng đầu quý' },
  { quarter: '2026 Q3', category: 'Chi Tiền Nước T1', amountVnd: 1_785_000, note: 'Tháng giữa quý' },
  { quarter: '2026 Q3', category: 'Chi Tiền Nước T2', amountVnd: 2_101_000, note: 'Tháng cuối quý' },
  { quarter: '2026 Q3', category: 'Bóng', amountVnd: 3_450_000, note: '' },

  { quarter: '2026 Q4', category: 'Chi Tiền Sân HVCT', amountVnd: 30_900_000, note: '' },
  { quarter: '2026 Q4', category: 'Chi Tiền Nước T0', amountVnd: 1_845_000, note: 'Tháng đầu quý' },
  { quarter: '2026 Q4', category: 'Chi Tiền Nước T1', amountVnd: 1_741_000, note: 'Tháng giữa quý' },
  { quarter: '2026 Q4', category: 'Chi Tiền Nước T2', amountVnd: 0, note: 'Chưa chi (dự chi 1.741.000 ₫ theo T1)' },
  { quarter: '2026 Q4', category: 'Bóng', amountVnd: 3_450_000, note: '' },

  { quarter: '2027 Q1', category: 'Chi Tiền Sân HVCT', amountVnd: 28_100_000, note: 'Dự chi theo HĐ Q1/2027 (30,5tr - 2,4tr nghỉ Tết)' },
  { quarter: '2027 Q1', category: 'Chi Tiền Nước T0', amountVnd: 1_741_000, note: 'Dự chi theo tháng gần nhất (Q4 T1)' },
  { quarter: '2027 Q1', category: 'Chi Tiền Nước T1', amountVnd: 1_741_000, note: 'Dự chi theo tháng gần nhất (Q4 T1)' },
  { quarter: '2027 Q1', category: 'Chi Tiền Nước T2', amountVnd: 1_741_000, note: 'Dự chi theo tháng gần nhất (Q4 T1)' },
  { quarter: '2027 Q1', category: 'Bóng', amountVnd: 3_450_000, note: 'Dự chi theo Q3/Q4' },
];

export const SEED_DATASET: ClubDataset = {
  members: SEED_MEMBERS,
  fundEntries: SEED_FUND_ENTRIES,
  expenses: SEED_EXPENSES,
  attendance: [],
};

export const CLUB_PHOTOS: GalleryPhoto[] = [
  {
    id: 'club-04',
    src: '/gallery/club-04.jpg',
    title: 'Đội hình CLB Tennis 358 tại sân HVCT Hà Đông',
    caption: 'Không khí tràn đầy năng lượng trước giờ bóng lăn',
  },
  {
    id: 'court-hvct-indoor',
    src: '/gallery/court-hvct-indoor.jpg',
    title: 'Sân trong nhà có mái che HVCT Hà Đông',
    caption: 'Sân trong nhà mái che cao, đèn sáng chuẩn — bất kể nắng mưa, gió rét đều hoạt động',
  },
  {
    id: 'club-01',
    src: '/gallery/club-01.jpg',
    title: 'Giao lưu sau giờ bóng',
    caption: 'Gắn kết anh em CLB sau những set đấu căng thẳng',
  },
  {
    id: 'club-02',
    src: '/gallery/club-02.jpg',
    title: 'Liên hoan cuối tuần cùng anh em 358',
    caption: 'Vui hết mình trong và ngoài sân đấu',
  },
  {
    id: 'club-03',
    src: '/gallery/club-03.jpg',
    title: 'Họp mặt giao lưu CLB Tennis 358',
    caption: 'Tinh thần thể thao & tình anh em bền chặt',
  },
];

export const QUARTER_INVOICES: QuarterInvoice[] = [
  {
    id: 'inv-2026-q3-court',
    quarter: '2026 Q3',
    title: 'Hóa đơn tiền sân HVCT — Quý 3/2026',
    amountVnd: 27_800_000,
    src: '/gallery/club-06.jpg',
    note: 'Tháng 7, 8, 9/2026 • Đã trừ lễ 01/09 (700k) & giảm trừ quý trước (2.700k)',
  },
  {
    id: 'inv-2026-q4-court',
    quarter: '2026 Q4',
    title: 'Hóa đơn tiền sân HVCT — Quý 4/2026',
    amountVnd: 30_900_000,
    src: '/gallery/club-05.jpg',
    note: 'Tháng 10, 11, 12/2026 • Đã trừ hỗ trợ buổi mưa quý trước (1.000k)',
  },
  {
    id: 'inv-2027-q1-court',
    quarter: '2027 Q1',
    title: 'Hóa đơn dự kiến tiền sân HVCT — Quý 1/2027',
    amountVnd: 28_100_000,
    src: '/gallery/invoice-2027-q1.jpg',
    note: 'Tháng 1, 2, 3/2027 • 30,5tr trừ 2,4tr nghỉ Tết (28 Tết, M2 Tết, M4 Tết)',
  },
];
