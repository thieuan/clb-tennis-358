import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('CLB Tennis 358 App', () => {
  it('renders club overview and navigates across tabs', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /CLB Tennis 358/i })).toBeInTheDocument();
    expect(screen.getAllByText(/20:00 – 22:00/).length).toBeGreaterThanOrEqual(2);

    // Navigate to Quỹ CLB tab
    fireEvent.click(screen.getAllByRole('button', { name: /Quỹ CLB/i })[0]);
    expect(screen.getByText(/Sổ Quỹ CLB Theo Quý/i)).toBeInTheDocument();
    expect(screen.getByText('2026 Q4')).toBeInTheDocument();

    // Switch to 2026 Q2 and verify exact Excel balance +965.000 ₫
    fireEvent.click(screen.getByRole('button', { name: '2026 Q2' }));
    expect(screen.getByText(/965\.000 ₫/)).toBeInTheDocument();

    // Navigate to Điểm danh tab and submit attendance locally
    fireEvent.click(screen.getAllByRole('button', { name: /Điểm danh/i })[0]);
    const select = screen.getByLabelText(/Chọn tên của bạn/i);
    fireEvent.change(select, { target: { value: 'An' } });
    const goingButtons = screen.getAllByRole('button', { name: /Đi đánh/i });
    fireEvent.click(goingButtons[0]);

    expect(await screen.findByText(/Đã cập nhật: An — Đi đánh/i)).toBeInTheDocument();

    // Navigate to Thư viện tab and verify 6 images
    fireEvent.click(screen.getAllByRole('button', { name: /Thư viện/i })[0]);
    expect(screen.getAllByRole('img')).toHaveLength(6);
  });
});
