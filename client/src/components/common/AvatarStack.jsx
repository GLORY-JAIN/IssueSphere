import { getInitials } from '../../utils/formatters';

export const AvatarStack = ({ members = [], maxVisible = 4 }) => {
  const visible = members.slice(0, maxVisible);
  const overflow = Math.max(0, members.length - maxVisible);

  if (members.length === 0) return null;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((member) => {
        const name = member?.user?.name || member?.name || '';
        const id = member?.user?.id || member?.id || name;
        return (
          <span
            key={id}
            title={name}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-violet-100 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/25 dark:text-violet-200"
          >
            {getInitials(name)}
          </span>
        );
      })}
      {overflow > 0 && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
          +{overflow}
        </span>
      )}
    </div>
  );
};
