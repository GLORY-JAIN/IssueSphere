export const Spinner = ({ label = 'Loading...' }) => {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-12"
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500/25 border-t-violet-500" />
      <p className="text-sm text-[var(--text-secondary)]">{label}</p>
    </div>
  );
};
