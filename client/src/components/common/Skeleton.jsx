export const Skeleton = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-[var(--bg-subtle)] ${className}`}
  />
);

export const SkeletonCard = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 ${className}`}
  >
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-8 rounded-xl" />
    </div>
    <Skeleton className="mt-4 h-7 w-16" />
    <Skeleton className="mt-2 h-3 w-32" />
  </div>
);

export const SkeletonList = ({ rows = 4 }) => (
  <div
    aria-hidden="true"
    className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
  >
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="flex items-center justify-between gap-4 py-1">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
    ))}
  </div>
);

export const SkeletonTable = ({ rows = 5 }) => (
  <div
    aria-hidden="true"
    className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
  >
    <div className="mb-4 flex gap-4 border-b border-[var(--border-subtle)] pb-3">
      <Skeleton className="h-3.5 w-16" />
      <Skeleton className="h-3.5 w-48" />
      <Skeleton className="h-3.5 w-20" />
      <Skeleton className="h-3.5 w-20" />
      <Skeleton className="h-3.5 w-24" />
    </div>
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);
