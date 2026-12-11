import { Link } from 'react-router-dom';

export const NotFoundPage = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <h1 className="bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-6xl font-extrabold text-transparent">
        404
      </h1>
      <p className="mt-3 text-lg font-semibold text-[var(--text-primary)]">Page not found</p>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-violet-600/25 hover:from-violet-500 hover:to-purple-500"
      >
        Go to Dashboard
      </Link>
    </div>
  );
};
