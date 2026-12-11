import { Link } from 'react-router-dom';
import { Layers, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';
import { Avatar } from '../common/Avatar';

export const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-4 md:hidden">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-bold text-slate-900">IssueSphere</span>
        </Link>
        <nav className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Link to="/dashboard" className="hover:text-indigo-600">
            Dashboard
          </Link>
          <Link to="/projects" className="hover:text-indigo-600">
            Projects
          </Link>
          <Link to="/issues" className="hover:text-indigo-600">
            My Issues
          </Link>
        </nav>
      </div>

      <div className="hidden md:block" />

      <div className="flex items-center gap-3">
        <Avatar name={user?.name} size="sm" />
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium leading-tight text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={logout}>
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </header>
  );
};
