export const Select = ({ id, label, error, options = [], className = '', ...props }) => {
  const selectId = id || props.name;
  const errorId = error && selectId ? `${selectId}-error` : undefined;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-[var(--text-primary)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`block w-full rounded-xl border bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] transition focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/25'
            : 'border-[var(--border-subtle)] focus:border-violet-500 focus:ring-violet-500/25'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-xs text-rose-500 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
};
