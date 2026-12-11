import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../App';
import { authApi } from '../api/auth.api';
import { dashboardApi } from '../api/dashboard.api';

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

const renderAtDashboard = () =>
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Frontend Dashboard Workflows', () => {
  const user = { id: 'u1', name: 'Alice Owner', email: 'alice@example.com', role: 'member' };

  beforeEach(() => {
    vi.clearAllMocks();
    authApi.getMe.mockResolvedValue({ user });
  });

  it('renders aggregated dashboard metrics, distributions, feeds, and project overview', async () => {
    dashboardApi.getSummary.mockResolvedValueOnce({
      overview: {
        totalProjects: 2,
        activeProjects: 2,
        archivedProjects: 0,
        totalIssues: 5,
        assignedIssues: 4,
        unassignedIssues: 1,
        overdueIssues: 1,
        myAssignedIssues: 2,
      },
      byStatus: { todo: 1, in_progress: 2, in_review: 1, done: 1 },
      byPriority: { low: 1, medium: 2, high: 1, critical: 1 },
      recentIssues: [
        {
          id: 'i1',
          issueKey: 'ISS-1',
          title: 'Recent setup issue',
          status: 'todo',
          priority: 'medium',
          project: { id: 'p1', name: 'IssueSphere', key: 'ISS' },
          assignee: { id: 'u1', name: 'Alice Owner' },
        },
      ],
      myTasks: [
        {
          id: 'i2',
          issueKey: 'ISS-2',
          title: 'My active task',
          status: 'in_progress',
          priority: 'high',
          project: { id: 'p1', name: 'IssueSphere', key: 'ISS' },
          assignee: { id: 'u1', name: 'Alice Owner' },
        },
      ],
      overdueIssues: [
        {
          id: 'i3',
          issueKey: 'ISS-3',
          title: 'Overdue security patch',
          status: 'in_progress',
          priority: 'critical',
          dueDate: '2026-12-01T00:00:00.000Z',
          project: { id: 'p1', name: 'IssueSphere', key: 'ISS' },
          assignee: { id: 'u1', name: 'Alice Owner' },
        },
      ],
      projectStats: [
        {
          id: 'p1',
          name: 'IssueSphere',
          key: 'ISS',
          status: 'active',
          currentUserRole: 'owner',
          totalIssues: 5,
          doneIssues: 1,
          openIssues: 4,
          overdueIssues: 1,
          completionRate: 20,
        },
      ],
    });

    renderAtDashboard();

    expect(await screen.findByRole('heading', { name: /welcome, alice owner/i })).toBeInTheDocument();
    expect(await screen.findByText('Total Projects')).toBeInTheDocument();
    expect(screen.getByText('Issue Status Distribution')).toBeInTheDocument();
    expect(screen.getByText('Issue Priority Distribution')).toBeInTheDocument();
    expect(screen.getByText('My active task')).toBeInTheDocument();
    expect(screen.getByText('Overdue security patch')).toBeInTheDocument();
    expect(screen.getByText('Recent setup issue')).toBeInTheDocument();
    expect(screen.getByText('20%')).toBeInTheDocument();
  });

  it('handles error state and retries loading dashboard summary', async () => {
    const userActor = userEvent.setup();
    dashboardApi.getSummary
      .mockRejectedValueOnce({ response: { data: { message: 'Database unavailable' } } })
      .mockResolvedValueOnce({
        overview: {
          totalProjects: 0,
          activeProjects: 0,
          archivedProjects: 0,
          totalIssues: 0,
          assignedIssues: 0,
          unassignedIssues: 0,
          overdueIssues: 0,
          myAssignedIssues: 0,
        },
        byStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 },
        byPriority: { low: 0, medium: 0, high: 0, critical: 0 },
        recentIssues: [],
        myTasks: [],
        overdueIssues: [],
        projectStats: [],
      });

    renderAtDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    await userActor.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('You have no open tasks assigned right now.')).toBeInTheDocument();
    expect(dashboardApi.getSummary).toHaveBeenCalledTimes(2);
  });
});
