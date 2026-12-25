import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('CLB Tennis 358 App', () => {
  it('renders editorial landing page and dedicated Expenses, Fund, and Attendance tabs', async () => {
    render(<App />);

    // Landing page hero & schedule (no gallery tab, no fund KPI clutter)
    expect(screen.getByRole('heading', { level: 1, name: /CLB Tennis 358/i })).toBeInTheDocument();
    expect(screen.getAllByText(/20:00 – 22:00/).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: /Thư viện/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Khoảnh khắc trên sân/i)).toBeInTheDocument();
    expect(screen.getAllByRole('img').length).toBeGreaterThanOrEqual(4);

    // Navigate to dedicated Chi phí tab: 2026 Q4 shows total income, settlement & court invoice
    fireEvent.click(screen.getAllByRole('link', { name: /^Chi phí$/i })[0]);
    expect(screen.getByText(/Chi Phí & Quyết Toán Quý/i)).toBeInTheDocument();
    expect(screen.getByText(/Quyết toán thu – chi từng quý/i)).toBeInTheDocument();
    expect(screen.getByText(/Hóa đơn tiền sân HVCT — Quý 4\/2026/i)).toBeInTheDocument();

    // Switch to 2026 Q3 in Expenses tab: shows Q3 court invoice
    fireEvent.click(screen.getAllByRole('button', { name: '2026 Q3' })[0]);
    expect(screen.getByText(/Hóa đơn tiền sân HVCT — Quý 3\/2026/i)).toBeInTheDocument();

    // Switch to 2026 Q2 in Expenses tab: empty invoice state
    fireEvent.click(screen.getAllByRole('button', { name: '2026 Q2' })[0]);
    expect(screen.getByText(/Chưa có ảnh hóa đơn đính kèm cho 2026 Q2/i)).toBeInTheDocument();

    // Navigate to Quỹ CLB tab: verifies exact 2026 Q2 Excel balance +965.000 ₫ and IN-only members
    fireEvent.click(screen.getAllByRole('link', { name: /Quỹ CLB/i })[0]);
    expect(screen.getByText(/Sổ Quỹ CLB Theo Quý/i)).toBeInTheDocument();
    expect(screen.getByText(/965\.000 ₫/)).toBeInTheDocument();
    expect(screen.getByText(/Hiển thị 9 thành viên tham gia \(IN\)/i)).toBeInTheDocument();
    expect(screen.queryByText('Hoành')).not.toBeInTheDocument();

    // Navigate to Thành viên tab: shows only active members (16) for current quarter (2026 Q4)
    fireEvent.click(screen.getAllByRole('link', { name: /Thành viên/i })[0]);
    expect(screen.getByText(/Thành Viên CLB \(2026 Q4\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Hiển thị 16 thành viên đang hoạt động/i)).toBeInTheDocument();
    expect(screen.getByText('Tạ Minh Hà')).toBeInTheDocument();
    expect(screen.queryByText('Đức')).not.toBeInTheDocument();
    expect(screen.queryByText('Hoành')).not.toBeInTheDocument();

    // Navigate to Điểm danh tab and submit attendance locally
    fireEvent.click(screen.getAllByRole('link', { name: /Điểm danh/i })[0]);
    expect(screen.getByRole('heading', { name: /Điểm Danh Buổi Sắp Tới/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Đi đánh/i })).toHaveLength(1);
    const select = screen.getByLabelText(/Chọn tên của bạn/i);
    fireEvent.change(select, { target: { value: 'An' } });
    const goingButtons = screen.getAllByRole('button', { name: /Đi đánh/i });
    fireEvent.click(goingButtons[0]);

    expect(await screen.findByText(/Đã cập nhật: An — Đi đánh/i)).toBeInTheDocument();
  });

  it('supports direct links to individual tabs and browser history navigation', async () => {
    window.history.replaceState(null, '', '/#members');
    const { unmount } = render(<App />);

    expect(screen.getByText(/Thành Viên CLB \(2026 Q4\)/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^Thành viên$/i })[0]).toHaveAttribute(
      'href',
      '#members',
    );

    fireEvent.click(screen.getAllByRole('link', { name: /^Quỹ CLB$/i })[0]);
    expect(window.location.hash).toBe('#fund');
    expect(screen.getByText(/Sổ Quỹ CLB Theo Quý/i)).toBeInTheDocument();

    window.history.back();
    await waitFor(() =>
      expect(screen.getByText(/Thành Viên CLB \(2026 Q4\)/i)).toBeInTheDocument(),
    );
    unmount();
  });
});
