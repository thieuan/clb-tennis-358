import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AttendanceSection } from './AttendanceSection';

describe('AttendanceSection', () => {
  it('shows only the next session and its attending members', () => {
    render(
      <AttendanceSection
        members={[]}
        sessions={[
          {
            date: '2026-12-27',
            slot: 'CN',
            label: 'Chủ Nhật',
            timeRange: '19:00 – 22:00',
            weight: 1.5,
            displayDate: '27/12',
            isToday: false,
          },
          {
            date: '2026-12-29',
            slot: 'T3',
            label: 'Thứ 3',
            timeRange: '20:00 – 22:00',
            weight: 1,
            displayDate: '29/12',
            isToday: false,
          },
        ]}
        attendance={[
          {
            sessionDate: '2026-12-27',
            sessionSlot: 'CN',
            memberName: 'An',
            status: 'IN',
            updatedAt: '',
          },
          {
            sessionDate: '2026-12-27',
            sessionSlot: 'CN',
            memberName: 'Bình',
            status: 'OUT',
            updatedAt: '',
          },
          {
            sessionDate: '2026-12-29',
            sessionSlot: 'T3',
            memberName: 'Chi',
            status: 'IN',
            updatedAt: '',
          },
        ]}
        attendanceLive
        onSubmitAttendance={async () => {}}
      />,
    );

    expect(screen.getByText('Chủ Nhật • 27/12')).toBeInTheDocument();
    expect(screen.queryByText('Thứ 3 • 29/12')).not.toBeInTheDocument();
    expect(screen.getByText('An', { selector: 'span' })).toBeInTheDocument();
    expect(screen.queryByText('Bình', { selector: 'span' })).not.toBeInTheDocument();
    expect(screen.queryByText('Chi', { selector: 'span' })).not.toBeInTheDocument();
  });
});
