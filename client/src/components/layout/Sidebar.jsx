import { NavLink } from 'react-router-dom';
import { CheckSquare, FolderKanban, LayoutDashboard, Layers } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/issues', label: 'My Issues', icon: CheckSquare },
];

export const Sidebar = () => {
  const { user } = useAuth();

  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Layers className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold tracking-tight text-slate-900">IssueSphere</span>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      {user && (
        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
          Signed in as <span className="font-medium capitalize text-slate-700">{user.role}</span>
        </div>
      )}
    </aside>
  );
};
