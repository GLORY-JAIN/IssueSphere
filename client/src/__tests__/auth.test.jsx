import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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

const renderAppAt = (initialRoute = '/login') =>
  render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Frontend Authentication Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dashboardApi.getSummary.mockResolvedValue({
      overview: {
        totalProjects: 0,
        activeProjects: 0,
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
    analyticsApi.getOverview.mockResolvedValue({
      health: { overallScore: null, overallStatus: 'insufficient_data', projects: [] },
      workload: { threshold: 5, averageOpen: 0, overloadedCount: 0, unassigned: { openCount: 0 }, members: [] },
      weeklyProductivity: { days: [], totalCreated: 0, totalResolved: 0, netChange: 0, hasActivity: false },
      insights: { mode: 'rule_based', label: 'Rule-based Insights', items: [] },
    });
    activityApi.getRecentActivity.mockResolvedValue([]);
  });

  it('redirects unauthenticated users from protected /dashboard to /login', async () => {
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));

    renderAppAt('/dashboard');

    expect(await screen.findByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
  });

  it('validates empty login fields and handles invalid credentials', async () => {
    const user = userEvent.setup();
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authApi.login.mockRejectedValueOnce({
      response: { data: { message: 'Invalid email or password' } },
    });

    renderAppAt('/login');

    const submitBtn = await screen.findByRole('button', { name: /sign in/i });
    await user.click(submitBtn);

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass1');
    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('logs in successfully and navigates to protected dashboard', async () => {
    const user = userEvent.setup();
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authApi.login.mockResolvedValueOnce({
      user: { id: 'u1', name: 'Jane Doe', email: 'jane@example.com', role: 'member' },
    });

    renderAppAt('/login');

    await user.type(await screen.findByLabelText(/email address/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /welcome, jane doe/i })).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'Password123',
    });
  });

  it('registers a new user and logs out back to login screen', async () => {
    const user = userEvent.setup();
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authApi.register.mockResolvedValueOnce({
      user: { id: 'u2', name: 'John Dev', email: 'john@example.com', role: 'member' },
    });
    authApi.logout.mockResolvedValueOnce({ success: true });

    renderAppAt('/register');

    await user.type(await screen.findByLabelText(/full name/i), 'John Dev');
    await user.type(screen.getByLabelText(/email address/i), 'john@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /welcome, john dev/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
    });
    expect(authApi.logout).toHaveBeenCalledTimes(1);
  });

  it('toggles password visibility on LoginPage without submitting the form', async () => {
    const user = userEvent.setup();
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authApi.login.mockResolvedValueOnce({
      user: { id: 'u1', name: 'Jane Doe', email: 'jane@example.com', role: 'member' },
    });

    renderAppAt('/login');

    const passwordInput = await screen.findByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const showButton = screen.getByRole('button', { name: /show password/i });
    expect(showButton).toHaveAttribute('type', 'button');
    expect(showButton).toHaveAttribute('aria-pressed', 'false');

    await user.type(screen.getByLabelText(/email address/i), 'jane@example.com');
    await user.type(passwordInput, 'SecretPass1');
    await user.click(showButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(passwordInput).toHaveValue('SecretPass1');
    expect(authApi.login).not.toHaveBeenCalled();

    const hideButton = screen.getByRole('button', { name: /hide password/i });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(hideButton);
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /show password/i })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('heading', { name: /welcome, jane doe/i })).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'SecretPass1',
    });
  });

  it('toggles password visibility on RegisterPage and submits successfully', async () => {
    const user = userEvent.setup();
    authApi.getMe.mockRejectedValueOnce(new Error('Unauthorized'));
    authApi.register.mockResolvedValueOnce({
      user: { id: 'u3', name: 'Sam Dev', email: 'sam@example.com', role: 'member' },
    });

    renderAppAt('/register');

    const passwordInput = await screen.findByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.type(screen.getByLabelText(/full name/i), 'Sam Dev');
    await user.type(screen.getByLabelText(/email address/i), 'sam@example.com');
    await user.type(passwordInput, 'SecretPass1');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('heading', { name: /welcome, sam dev/i })).toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith({
      name: 'Sam Dev',
      email: 'sam@example.com',
      password: 'SecretPass1',
    });
  });
});
