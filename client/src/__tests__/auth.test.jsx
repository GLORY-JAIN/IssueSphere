import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
    await user.type(screen.getByLabelText(/password/i), 'WrongPass1');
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
    await user.type(screen.getByLabelText(/password/i), 'Password123');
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
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /welcome, john dev/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
    });
    expect(authApi.logout).toHaveBeenCalledTimes(1);
  });
});
