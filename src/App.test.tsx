import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('CLB Tennis 358 App', () => {
  it('renders landing page with club photos, no gallery tab, and quarterly invoices in Fund tab', async () => {
    render(<App />);

    // Landing page hero & schedule
    expect(screen.getByRole('heading', { level: 1, name: /CLB Tennis 358/i })).toBeInTheDocument();
    expect(screen.getAllByText(/20:00 – 22:00/).length).toBeGreaterThanOrEqual(2);

    // No separate Thư viện tab
    expect(screen.queryByRole('button', { name: /Thư viện/i })).not.toBeInTheDocument();

    // Landing page showcases club photos
    expect(screen.getByText(/Khoảnh Khắc CLB Tennis 358/i)).toBeInTheDocument();
    expect(screen.getAllByRole('img').length).toBeGreaterThanOrEqual(4);

    // Navigate to Quỹ CLB tab: 2026 Q4 shows Q4 court invoice
    fireEvent.click(screen.getAllByRole('button', { name: /Quỹ CLB/i })[0]);
    expect(screen.getByText(/Sổ Quỹ CLB Theo Quý/i)).toBeInTheDocument();
    expect(screen.getByText(/Hóa đơn tiền sân HVCT — Quý 4\/2026/i)).toBeInTheDocument();

    // Switch to 2026 Q3: shows Q3 court invoice
    fireEvent.click(screen.getByRole('button', { name: '2026 Q3' }));
    expect(screen.getByText(/Hóa đơn tiền sân HVCT — Quý 3\/2026/i)).toBeInTheDocument();

    // Switch to 2026 Q2: verifies exact Excel balance +965.000 ₫ and empty invoice notice
    fireEvent.click(screen.getByRole('button', { name: '2026 Q2' }));
    expect(screen.getByText(/965\.000 ₫/)).toBeInTheDocument();
    expect(screen.getByText(/Chưa có ảnh hóa đơn đính kèm cho 2026 Q2/i)).toBeInTheDocument();

    // Navigate to Điểm danh tab and submit attendance locally
    fireEvent.click(screen.getAllByRole('button', { name: /Điểm danh/i })[0]);
    const select = screen.getByLabelText(/Chọn tên của bạn/i);
    fireEvent.change(select, { target: { value: 'An' } });
    const goingButtons = screen.getAllByRole('button', { name: /Đi đánh/i });
    fireEvent.click(goingButtons[0]);

    expect(await screen.findByText(/Đã cập nhật: An — Đi đánh/i)).toBeInTheDocument();
  });
});
