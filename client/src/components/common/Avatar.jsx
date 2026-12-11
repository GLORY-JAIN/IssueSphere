import { getInitials } from '../../utils/formatters';

export const Avatar = ({ name, size = 'md' }) => {
  const sizes = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-sm',
    lg: 'h-11 w-11 text-base',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 ${sizes[size]}`}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
};
