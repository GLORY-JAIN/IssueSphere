import { Link } from 'react-router-dom';
import { FolderKanban, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const DashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Welcome, {user?.name}
              </h1>
              <p className="text-sm text-slate-500">
                Authenticated via HttpOnly JWT session · Role:{' '}
                <span className="font-medium capitalize text-slate-700">{user?.role}</span>
              </p>
            </div>
          </div>

          <Link
            to="/projects"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <FolderKanban className="h-4 w-4" />
            View Projects
          </Link>
        </div>
      </div>
    </div>
  );
};
