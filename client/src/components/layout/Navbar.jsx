import { Link } from 'react-router-dom';
import { Layers, LogOut, Menu, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../common/Button';
import { Avatar } from '../common/Avatar';
import { ThemeToggle } from '../common/ThemeToggle';

export const Navbar = ({ onOpenSearch, onOpenMobileMenu }) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2.5 md:hidden">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Menu className="h-4 w-4" />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 text-white">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-bold text-[var(--text-primary)]">IssueSphere</span>
        </Link>
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Open command search"
        className="hidden max-w-md flex-1 items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm text-[var(--text-muted)] transition hover:border-violet-500/40 hover:text-[var(--text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 sm:flex"
      >
        <span className="flex items-center gap-2">
          <Search className="h-4 w-4" />
          <span>Search projects or issues...</span>
        </span>
        <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
          Ctrl K
        </kbd>
      </button>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search workspace"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] sm:hidden"
        >
          <Search className="h-4 w-4" />
        </button>

        <ThemeToggle />

        <div className="hidden items-center gap-2.5 lg:flex">
          <Avatar name={user?.name} size="sm" />
          <div className="text-right">
            <p className="text-sm font-medium leading-tight text-[var(--text-primary)]">
              {user?.name}
            </p>
            <p className="text-xs text-[var(--text-muted)]">{user?.email}</p>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={logout}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
};
