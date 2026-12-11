import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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

describe('Frontend Projects & Role Workflows', () => {
  const ownerUser = {
    id: 'u1',
    name: 'Alice Owner',
    email: 'alice@example.com',
    role: 'member',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    authApi.getMe.mockResolvedValue({ user: ownerUser });
    issueApi.getProjectIssues.mockResolvedValue({
      issues: [],
      meta: { page: 1, totalPages: 1, total: 0 },
    });
  });

  it('lists projects and creates a new project via modal', async () => {
    const user = userEvent.setup();
    const existingProject = {
      id: 'p1',
      name: 'Existing Project',
      key: 'EXS',
      description: 'Already here',
      status: 'active',
      issueStats: { total: 4, todo: 1, inProgress: 1, inReview: 0, done: 2, open: 2 },
      members: [{ user: ownerUser, role: 'owner' }],
      currentUserRole: 'owner',
      updatedAt: '2026-12-11T00:00:00.000Z',
    };

    projectApi.getProjects.mockResolvedValueOnce([existingProject]);
    projectApi.getProjects.mockResolvedValueOnce([existingProject]);

    projectApi.createProject.mockResolvedValueOnce({
      id: 'p2',
      name: 'IssueSphere API',
      key: 'ISA',
      description: 'Backend API project',
      status: 'active',
      members: [{ user: ownerUser, role: 'owner' }],
      currentUserRole: 'owner',
      updatedAt: '2026-12-11T00:00:00.000Z',
    });

    renderAt('/projects');

    expect(await screen.findByText('Existing Project')).toBeInTheDocument();
    expect(screen.getByText('2/4')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/sort projects/i), 'name_asc');
    expect(projectApi.getProjects).toHaveBeenLastCalledWith({ sort: 'name_asc' });

    await user.click(screen.getByRole('button', { name: /new project/i }));
    await user.type(screen.getByLabelText(/project name/i), 'IssueSphere API');
    await user.type(screen.getByLabelText(/project key/i), 'isa');
    await user.type(screen.getByLabelText(/description/i), 'Backend API project');
    await user.click(screen.getByRole('button', { name: /create project/i }));

    expect(await screen.findByText('IssueSphere API')).toBeInTheDocument();
    expect(projectApi.createProject).toHaveBeenCalledWith({
      name: 'IssueSphere API',
      key: 'ISA',
      description: 'Backend API project',
    });
  });

  it('enforces role-specific UI controls on ProjectDetailPage and supports adding members', async () => {
    const user = userEvent.setup();
    const teammate = {
      id: 'u2',
      name: 'Bob Member',
      email: 'bob@example.com',
      role: 'member',
    };

    const baseProject = {
      id: 'p1',
      name: 'Core Platform',
      key: 'CORE',
      description: 'Main workspace',
      status: 'active',
      owner: ownerUser,
      members: [{ user: ownerUser, role: 'owner' }],
      currentUserRole: 'owner',
      createdAt: '2026-12-11T00:00:00.000Z',
    };

    projectApi.getProjectById.mockResolvedValueOnce(baseProject);
    projectApi.addMember.mockResolvedValueOnce({
      ...baseProject,
      members: [
        { user: ownerUser, role: 'owner' },
        { user: teammate, role: 'member' },
      ],
    });

    renderAt('/projects/p1');

    expect(await screen.findByRole('heading', { name: 'Core Platform' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/add member by email/i), 'bob@example.com');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    expect(await screen.findByText('bob@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Bob Member' })).toBeInTheDocument();
    expect(projectApi.addMember).toHaveBeenCalledWith('p1', {
      email: 'bob@example.com',
      role: 'member',
    });
  });

  it('hides management controls when user has member project role', async () => {
    authApi.getMe.mockResolvedValue({
      user: { id: 'u2', name: 'Bob Member', email: 'bob@example.com', role: 'member' },
    });

    projectApi.getProjectById.mockResolvedValueOnce({
      id: 'p1',
      name: 'Restricted Project',
      key: 'RES',
      description: 'Read only for members',
      status: 'active',
      owner: ownerUser,
      members: [
        { user: ownerUser, role: 'owner' },
        {
          user: { id: 'u2', name: 'Bob Member', email: 'bob@example.com', role: 'member' },
          role: 'member',
        },
      ],
      currentUserRole: 'member',
      createdAt: '2026-12-11T00:00:00.000Z',
    });

    renderAt('/projects/p1');

    expect(await screen.findByRole('heading', { name: 'Restricted Project' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/add member by email/i)).not.toBeInTheDocument();
    });
  });
});
