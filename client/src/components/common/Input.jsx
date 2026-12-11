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
      className={`block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
        endAdornment ? 'pr-10' : ''
      } ${
        error
          ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
          : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
      } ${className}`}
      {...props}
    />
  );

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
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
        <p id={errorId} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};
