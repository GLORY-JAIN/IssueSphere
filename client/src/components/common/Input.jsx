export const Input = ({
  id,
  label,
  error,
  endAdornment = null,
  className = '',
  ...props
}) => {
  const inputId = id || props.name;
  const errorId = error && inputId ? `${inputId}-error` : undefined;

  const inputElement = (
    <input
      id={inputId}
      aria-invalid={Boolean(error)}
      aria-describedby={errorId}
      className={`block w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:outline-none focus:ring-2 ${
        endAdornment ? 'pr-10' : ''
      } ${
        error
          ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/25'
          : 'border-[var(--border-subtle)] focus:border-violet-500 focus:ring-violet-500/25'
      } ${className}`}
      {...props}
    />
  );

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[var(--text-primary)]">
          {label}
        </label>
      )}
      {endAdornment ? (
        <div className="relative">
          {inputElement}
          {endAdornment}
        </div>
      ) : (
        inputElement
      )}
      {error && (
        <p id={errorId} className="text-xs text-rose-500 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
};
