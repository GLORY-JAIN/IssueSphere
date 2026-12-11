import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../App';
import { authApi } from '../api/auth.api';
import { dashboardApi } from '../api/dashboard.api';
import { searchApi } from '../api/search.api';

vi.mock('../api/auth.api', () => ({
  authApi: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../api/dashboard.api', () => ({
  dashboardApi: {
    getSummary: vi.fn(),
  },
}));

vi.mock('../api/search.api', () => ({
  searchApi: {
    globalSearch: vi.fn(),
  },
}));

const renderAt = (route = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Phase A: Theme System & Global Command Search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');

    authApi.getMe.mockResolvedValue({
      user: { id: 'u1', name: 'Alice Lead', email: 'alice@example.com', role: 'member' },
    });
    dashboardApi.getSummary.mockResolvedValue({
      overview: {
        totalProjects: 1,
        activeProjects: 1,
        archivedProjects: 0,
        totalIssues: 1,
        assignedIssues: 1,
        unassignedIssues: 0,
        overdueIssues: 0,
        myAssignedIssues: 1,
      },
      byStatus: { todo: 1, in_progress: 0, in_review: 0, done: 0 },
      byPriority: { low: 0, medium: 1, high: 0, critical: 0 },
      recentIssues: [],
      myTasks: [],
      overdueIssues: [],
      projectStats: [],
    });
  });

  it('defaults to dark theme, toggles to light and back, and persists preference', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard');

    await screen.findByRole('heading', { name: /welcome, alice lead/i });
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('issuesphere-theme')).toBe('dark');

    const toLightBtn = screen.getByRole('button', { name: /switch to light mode/i });
    await user.click(toLightBtn);

    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('issuesphere-theme')).toBe('light');

    const toDarkBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    await user.click(toDarkBtn);
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('issuesphere-theme')).toBe('dark');
  });

  it('opens global command search via Ctrl+K, queries API, supports keyboard navigation, and closes on Escape', async () => {
    const user = userEvent.setup();
    searchApi.globalSearch.mockResolvedValue({
      projects: [
        { id: 'p1', name: 'IssueSphere Core', key: 'ISS', status: 'active' },
      ],
      issues: [
        {
          id: 'i1',
          issueKey: 'ISS-1',
          title: 'Fix dark mode contrast',
          status: 'in_progress',
          priority: 'high',
          project: { id: 'p1', name: 'IssueSphere Core', key: 'ISS' },
        },
      ],
    });

    renderAt('/dashboard');
    await screen.findByRole('heading', { name: /welcome, alice lead/i });

    // Open with Ctrl+K shortcut
    await user.keyboard('{Control>}k{/Control}');
    const searchDialog = await screen.findByRole('dialog', { name: /global workspace search/i });
    expect(searchDialog).toBeInTheDocument();

    const searchInput = screen.getByRole('textbox', { name: /search workspace/i });
    await user.type(searchInput, 'dark');

    expect(await screen.findByText('Fix dark mode contrast')).toBeInTheDocument();
    expect(searchApi.globalSearch).toHaveBeenCalledWith('dark', 6);

    // Escape closes command search modal
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /global workspace search/i })).not.toBeInTheDocument();
    });

    // Clicking Navbar trigger opens modal again
    await user.click(screen.getByRole('button', { name: /open command search/i }));
    expect(await screen.findByRole('dialog', { name: /global workspace search/i })).toBeInTheDocument();
  });
});
