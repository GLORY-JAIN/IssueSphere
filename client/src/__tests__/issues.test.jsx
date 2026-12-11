import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AppRoutes } from '../App';
import { authApi } from '../api/auth.api';
import { projectApi } from '../api/project.api';
import { issueApi } from '../api/issue.api';

vi.mock('../api/auth.api', () => ({
  authApi: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../api/project.api', () => ({
  projectApi: {
    getProjects: vi.fn(),
    getProjectById: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    deleteProject: vi.fn(),
    addMember: vi.fn(),
    removeMember: vi.fn(),
  },
}));

vi.mock('../api/issue.api', () => ({
  issueApi: {
    getProjectIssues: vi.fn(),
    createIssue: vi.fn(),
    getMyIssues: vi.fn(),
    getIssueById: vi.fn(),
    updateIssue: vi.fn(),
    deleteIssue: vi.fn(),
  },
}));

const renderAt = (route) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Frontend Issue Management Workflows', () => {
  const ownerUser = { id: 'u1', name: 'Alice Owner', email: 'alice@example.com', role: 'member' };
  const devUser = { id: 'u2', name: 'Bob Dev', email: 'bob@example.com', role: 'member' };

  const sampleProject = {
    id: 'p1',
    name: 'IssueSphere App',
    key: 'ISS',
    description: 'Issue tracker',
    status: 'active',
    owner: ownerUser,
    members: [
      { user: ownerUser, role: 'owner' },
      { user: devUser, role: 'member' },
    ],
    currentUserRole: 'owner',
    createdAt: '2026-12-11T00:00:00.000Z',
  };

  const sampleIssue = {
    id: 'i1',
    issueKey: 'ISS-1',
    project: { id: 'p1', name: 'IssueSphere App', key: 'ISS', status: 'active' },
    title: 'Fix login bug',
    description: 'Cookie missing on dev',
    type: 'bug',
    status: 'todo',
    priority: 'high',
    reporter: ownerUser,
    assignee: devUser,
    dueDate: null,
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    authApi.getMe.mockResolvedValue({ user: ownerUser });
  });

  it('creates an issue, switches between List and Board views, and updates status inline', async () => {
    const user = userEvent.setup();
    projectApi.getProjectById.mockResolvedValueOnce(sampleProject);
    issueApi.getProjectIssues.mockResolvedValueOnce({
      issues: [sampleIssue],
      meta: { page: 1, totalPages: 1, total: 1 },
    });

    const createdIssue = {
      ...sampleIssue,
      id: 'i2',
      issueKey: 'ISS-2',
      title: 'Add priority filter',
      type: 'feature',
      priority: 'medium',
    };
    issueApi.createIssue.mockResolvedValueOnce(createdIssue);
    issueApi.updateIssue.mockResolvedValueOnce({ ...sampleIssue, status: 'in_progress' });

    renderAt('/projects/p1');

    expect(await screen.findByText('ISS-1')).toBeInTheDocument();
    expect(screen.getByText('Fix login bug')).toBeInTheDocument();

    // Create new issue via modal
    await user.click(screen.getByRole('button', { name: /new issue/i }));
    await user.type(screen.getByLabelText(/^title$/i), 'Add priority filter');
    await user.click(screen.getByRole('button', { name: /create issue/i }));

    expect(await screen.findByText('ISS-2')).toBeInTheDocument();
    expect(issueApi.createIssue).toHaveBeenCalledWith('p1', {
      title: 'Add priority filter',
      description: '',
      type: 'task',
      status: 'todo',
      priority: 'medium',
      assignee: null,
      dueDate: null,
    });

    // Update status inline
    await user.selectOptions(screen.getByLabelText('Status for ISS-1'), 'in_progress');
    expect(issueApi.updateIssue).toHaveBeenCalledWith('i1', { status: 'in_progress' });

    // Switch to Board view
    await user.click(screen.getByRole('button', { name: /board/i }));
    expect(screen.getByRole('heading', { name: /in progress/i })).toBeInTheDocument();
  });

  it('displays IssueDetailPage and allows quick status and priority updates', async () => {
    const user = userEvent.setup();
    issueApi.getIssueById.mockResolvedValueOnce(sampleIssue);
    projectApi.getProjectById.mockResolvedValueOnce(sampleProject);
    issueApi.updateIssue.mockResolvedValueOnce({
      ...sampleIssue,
      priority: 'critical',
    });

    renderAt('/issues/i1');

    expect(await screen.findByRole('heading', { name: 'Fix login bug' })).toBeInTheDocument();
    expect(screen.getByText('ISS-1')).toBeInTheDocument();
    expect(screen.getByText('Cookie missing on dev')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^priority$/i), 'critical');
    expect(issueApi.updateIssue).toHaveBeenCalledWith('i1', { priority: 'critical' });
  });

  it('renders MyIssuesPage, filters by status, and updates issue status inline', async () => {
    const user = userEvent.setup();
    issueApi.getMyIssues
      .mockResolvedValueOnce({
        issues: [sampleIssue],
        meta: { page: 1, totalPages: 1, total: 1 },
      })
      .mockResolvedValueOnce({
        issues: [],
        meta: { page: 1, totalPages: 1, total: 0 },
      });
    issueApi.updateIssue.mockResolvedValueOnce({ ...sampleIssue, status: 'done' });

    renderAt('/issues');

    expect(await screen.findByRole('heading', { name: 'My Issues' })).toBeInTheDocument();
    expect(await screen.findByText('ISS-1')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Status for ISS-1'), 'done');
    expect(issueApi.updateIssue).toHaveBeenCalledWith('i1', { status: 'done' });
    expect(await screen.findByText('Updated ISS-1 status.')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'in_progress');
    expect(issueApi.getMyIssues).toHaveBeenLastCalledWith({
      page: 1,
      limit: 20,
      sort: 'newest',
      status: 'in_progress',
    });
  });
});
