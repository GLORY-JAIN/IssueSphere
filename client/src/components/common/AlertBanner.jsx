import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  error: {
    container:
      'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300',
    icon: AlertCircle,
    role: 'alert',
  },
  success: {
    container:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: CheckCircle2,
    role: 'status',
  },
  info: {
    container:
      'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    icon: Info,
    role: 'status',
  },
};

export const AlertBanner = ({ tone = 'error', message, onDismiss, className = '' }) => {
  if (!message) return null;
  const config = STYLES[tone] || STYLES.error;
  const Icon = config.icon;

  return (
    <div
      role={config.role}
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${config.container} ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded-md p-1 opacity-75 transition hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
