import { render, screen } from '@testing-library/react';
import DashboardPage from '@/app/dashboard/page';
import { describe, it, expect, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe('dashboard page', () => {
  it('renders TrippyGo heading', () => {
    render(<DashboardPage />);
    expect(screen.getByText('TrippyGo')).toBeInTheDocument();
  });
});
