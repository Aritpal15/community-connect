interface ProjectCardSkeletonGridProps {
  count?: number;
}

export function ProjectCardSkeletonGrid({
  count = 6,
}: ProjectCardSkeletonGridProps) {
  return (
    <div
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading volunteer projects"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex min-h-[264px] flex-col justify-between rounded-[4px] border border-hairline bg-card p-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="editorial-skeleton h-5 w-24 rounded-[2px]" />
              <div className="editorial-skeleton h-5 w-16 rounded-[2px]" />
            </div>
            <div className="space-y-2">
              <div className="editorial-skeleton h-7 w-4/5 rounded-[2px]" />
              <div className="editorial-skeleton h-4 w-full rounded-[2px]" />
              <div className="editorial-skeleton h-4 w-3/4 rounded-[2px]" />
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
            <div className="editorial-skeleton h-4 w-28 rounded-[2px]" />
            <div className="editorial-skeleton h-4 w-20 rounded-[2px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LedgerRowSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      className="divide-y divide-hairline border-y border-hairline"
      aria-busy="true"
      aria-label="Loading rows"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center justify-between gap-4 py-5"
        >
          <div className="space-y-2">
            <div className="editorial-skeleton h-5 w-52 rounded-[2px]" />
            <div className="editorial-skeleton h-4 w-36 rounded-[2px]" />
          </div>
          <div className="editorial-skeleton h-7 w-24 rounded-[2px]" />
        </div>
      ))}
    </div>
  );
}
