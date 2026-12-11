import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../App';
import { authApi } from '../api/auth.api';
import { dashboardApi } from '../api/dashboard.api';
import { analyticsApi } from '../api/analytics.api';
import { activityApi } from '../api/activity.api';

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

vi.mock('../api/analytics.api', () => ({
  analyticsApi: {
    getOverview: vi.fn(),
  },
}));

vi.mock('../api/activity.api', () => ({
  activityApi: {
    getRecentActivity: vi.fn(),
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

const EMPTY_ANALYTICS = {
  health: {
    overallScore: null,
    overallStatus: 'insufficient_data',
    scoredProjectCount: 0,
    totalProjectCount: 0,
    projects: [],
  },
  workload: {
    threshold: 5,
    averageOpen: 0,
    overloadedCount: 0,
    unassigned: { openCount: 0, highCount: 0, criticalCount: 0 },
    members: [],
  },
  weeklyProductivity: {
    days: [
      { date: '2026-12-05', label: 'Sat', created: 0, resolved: 0 },
      { date: '2026-12-06', label: 'Sun', created: 0, resolved: 0 },
      { date: '2026-12-07', label: 'Mon', created: 0, resolved: 0 },
      { date: '2026-12-08', label: 'Tue', created: 0, resolved: 0 },
      { date: '2026-12-09', label: 'Wed', created: 0, resolved: 0 },
      { date: '2026-12-10', label: 'Thu', created: 0, resolved: 0 },
      { date: '2026-12-11', label: 'Today', created: 0, resolved: 0 },
    ],
    totalCreated: 0,
    totalResolved: 0,
    netChange: 0,
    hasActivity: false,
    windowStart: '2026-12-05',
    windowEnd: '2026-12-11',
  },
  insights: {
    mode: 'rule_based',
    label: 'Rule-based Insights',
    items: [],
  },
};

describe('Frontend Dashboard & Analytics Workflows', () => {
  const user = { id: 'u1', name: 'Alice Owner', email: 'alice@example.com', role: 'member' };

  beforeEach(() => {
    vi.clearAllMocks();
    authApi.getMe.mockResolvedValue({ user });
    analyticsApi.getOverview.mockResolvedValue(EMPTY_ANALYTICS);
    activityApi.getRecentActivity.mockResolvedValue([]);
  });

  it('renders aggregated dashboard metrics, Phase C analytics widgets, insights, and activity timeline', async () => {
    const userActor = userEvent.setup();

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

    analyticsApi.getOverview.mockResolvedValueOnce({
      health: {
        overallScore: 72,
        overallStatus: 'at_risk',
        scoredProjectCount: 1,
        totalProjectCount: 1,
        projects: [
          {
            projectId: 'p1',
            projectKey: 'ISS',
            projectName: 'IssueSphere',
            totalIssues: 5,
            openIssues: 4,
            score: 72,
            status: 'at_risk',
            summary: '2/3 dated issues on time',
            breakdown: {
              completionRate: { label: 'Completion rate', score: 20, weight: 35, baseWeight: 35, detail: '1 of 5 issues done' },
              onTimeRate: { label: 'On-time delivery', score: 67, weight: 30, baseWeight: 30, detail: '2 of 3 dated issues on time' },
              criticalHealth: { label: 'Critical issue health', score: 65, weight: 20, baseWeight: 20, detail: '1 open critical (1 overdue)' },
              assignmentCoverage: { label: 'Assignment coverage', score: 75, weight: 15, baseWeight: 15, detail: '3 of 4 open issues assigned' },
            },
          },
        ],
      },
      workload: {
        threshold: 5,
        averageOpen: 4,
        overloadedCount: 1,
        unassigned: { openCount: 1, highCount: 1, criticalCount: 0 },
        members: [
          {
            userId: 'u1',
            name: 'Alice Owner',
            openCount: 5,
            highCount: 1,
            criticalCount: 1,
            overdueCount: 1,
            isOverloaded: true,
            loadLevel: 'overloaded',
          },
        ],
      },
      weeklyProductivity: {
        days: [
          { date: '2026-12-05', label: 'Sat', created: 0, resolved: 0 },
          { date: '2026-12-06', label: 'Sun', created: 1, resolved: 0 },
          { date: '2026-12-07', label: 'Mon', created: 1, resolved: 1 },
          { date: '2026-12-08', label: 'Tue', created: 0, resolved: 0 },
          { date: '2026-12-09', label: 'Wed', created: 2, resolved: 0 },
          { date: '2026-12-10', label: 'Thu', created: 1, resolved: 0 },
          { date: '2026-12-11', label: 'Today', created: 0, resolved: 1 },
        ],
        totalCreated: 5,
        totalResolved: 2,
        netChange: 3,
        hasActivity: true,
        windowStart: '2026-12-05',
        windowEnd: '2026-12-11',
      },
      insights: {
        mode: 'rule_based',
        label: 'Rule-based Insights',
        items: [
          {
            id: 'overdue-critical',
            rule: 'overdue_critical_issues',
            severity: 'critical',
            title: '1 overdue critical issue',
            reason: 'ISS-3 passed due date while still open.',
            link: '/issues/i3',
            actionLabel: 'Inspect issue',
          },
        ],
      },
    });

    activityApi.getRecentActivity.mockResolvedValueOnce([
      {
        id: 'act1',
        action: 'issue.created',
        summary: 'Created ISS-3: Overdue security patch',
        createdAt: new Date().toISOString(),
        actor: { id: 'u1', name: 'Alice Owner' },
        project: { id: 'p1', name: 'IssueSphere', key: 'ISS' },
        issue: { id: 'i3', issueKey: 'ISS-3', title: 'Overdue security patch' },
      },
    ]);

    renderAtDashboard();

    expect(await screen.findByRole('heading', { name: /welcome, alice owner/i })).toBeInTheDocument();
    expect(await screen.findByText('Project Health Score')).toBeInTheDocument();
    expect(screen.getByText('72')).toBeInTheDocument();
    expect(screen.getByText('Weekly Productivity')).toBeInTheDocument();
    expect(screen.getByText('Rule-based Insights')).toBeInTheDocument();
    expect(screen.getByText('1 overdue critical issue')).toBeInTheDocument();
    expect(screen.getByText('Team Workload Balancer')).toBeInTheDocument();
    expect(screen.getByText('Overloaded')).toBeInTheDocument();
    expect(screen.getByText('Recent Activity Timeline')).toBeInTheDocument();
    expect(screen.getByText(/Created ISS-3: Overdue security patch/i)).toBeInTheDocument();

    // Verify per-project dropdown interaction works
    const selector = screen.getByLabelText(/select project for health score/i);
    await userActor.selectOptions(selector, 'p1');
    expect(screen.getByText('1 of 5 issues done')).toBeInTheDocument();
  });

  it('handles error state and retries loading dashboard analytics', async () => {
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
    expect(screen.getByText('No workflow risks detected')).toBeInTheDocument();
    expect(screen.getByText('No activity recorded yet')).toBeInTheDocument();
    expect(dashboardApi.getSummary).toHaveBeenCalledTimes(2);
  });
});
