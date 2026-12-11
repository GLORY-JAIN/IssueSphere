import { Layers } from 'lucide-react';
import { ThemeToggle } from '../common/ThemeToggle';

export const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-12 sm:px-6 lg:px-8">
      {/* Subtle SaaS ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-violet-600/20 via-purple-600/15 to-cyan-500/10 blur-3xl"
      />

      <div className="absolute top-5 right-5 z-10">
        <ThemeToggle />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-600/30">
            <Layers className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            IssueSphere
          </h1>
          <h2 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/40 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
};
