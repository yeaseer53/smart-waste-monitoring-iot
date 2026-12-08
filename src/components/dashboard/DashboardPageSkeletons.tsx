import { TableCell, TableRow } from "@/components/ui/table";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse motion-reduce:animate-none rounded-xl bg-emerald-100/70 ${className}`}
    />
  );
}

function SkeletonStatus({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-label={label} aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function SkeletonRows({
  count,
  className = "",
}: {
  count: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 rounded-2xl border border-emerald-50 bg-[#f7faf8] p-3.5"
        >
          <SkeletonBlock className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonBlock className="h-3 w-2/5 rounded-full" />
            <SkeletonBlock className="h-2.5 w-3/5 rounded-full" />
          </div>
          <SkeletonBlock className="h-7 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function TableCardSkeleton({
  rows = 5,
}: {
  rows?: number;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-emerald-100 p-4 sm:flex-row sm:items-center sm:p-5">
        <SkeletonBlock className="h-4 w-36 rounded-full" />
        <SkeletonBlock className="h-10 w-full rounded-xl sm:w-72" />
      </div>
      <div className="space-y-3 p-4 sm:p-5">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-2 gap-3 border-b border-emerald-50 pb-3 last:border-0 sm:grid-cols-4"
          >
            <SkeletonBlock className="h-4 w-4/5 rounded-full" />
            <SkeletonBlock className="h-4 w-3/5 rounded-full" />
            <SkeletonBlock className="hidden h-4 w-4/5 rounded-full sm:block" />
            <SkeletonBlock className="h-6 w-20 justify-self-end rounded-full" />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-emerald-100 px-5 py-3.5">
        <SkeletonBlock className="h-3 w-32 rounded-full" />
        <SkeletonBlock className="h-8 w-28 rounded-xl" />
      </div>
    </div>
  );
}

export function DashboardOverviewSkeleton() {
  return (
    <SkeletonStatus label="Loading dashboard overview">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-6 w-48 rounded-full" />
            <SkeletonBlock className="h-8 w-56 rounded-lg" />
            <SkeletonBlock className="h-3 w-64 rounded-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-10 w-36 rounded-xl" />
            <SkeletonBlock className="h-10 w-36 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col justify-between gap-3 rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-10 w-10 rounded-2xl" />
                <SkeletonBlock className="h-4 w-4 rounded-full" />
              </div>
              <div className="space-y-2">
                <SkeletonBlock className="h-7 w-20 rounded-lg" />
                <SkeletonBlock className="h-3 w-28 rounded-full" />
                <SkeletonBlock className="h-3 w-36 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="space-y-4 rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs lg:col-span-7">
            <div className="space-y-2 border-b border-emerald-100 pb-3">
              <SkeletonBlock className="h-4 w-52 rounded-full" />
              <SkeletonBlock className="h-3 w-64 rounded-full" />
            </div>
            <SkeletonRows count={4} />
          </section>
          <section className="space-y-4 rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs lg:col-span-5">
            <div className="space-y-2 border-b border-emerald-100 pb-3">
              <SkeletonBlock className="h-4 w-44 rounded-full" />
              <SkeletonBlock className="h-3 w-56 rounded-full" />
            </div>
            <SkeletonRows count={4} />
          </section>
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardBinsPageSkeleton() {
  return (
    <SkeletonStatus label="Loading smart bins">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-44 rounded-full" />
            <SkeletonBlock className="h-8 w-48 rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="space-y-2 rounded-2xl border border-emerald-100 bg-white p-4"
            >
              <SkeletonBlock className="h-3 w-28 max-w-full rounded-full" />
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
            </div>
          ))}
        </div>
        <TableCardSkeleton rows={6} />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardBinDetailPageSkeleton() {
  return (
    <SkeletonStatus label="Loading dustbin details">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-4 w-32 rounded-full" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-6 w-32 rounded-full" />
              <SkeletonBlock className="h-6 w-24 rounded-full" />
            </div>
            <SkeletonBlock className="h-8 w-64 max-w-full rounded-lg" />
            <SkeletonBlock className="h-3 w-72 max-w-full rounded-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
            <SkeletonBlock className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        <section className="space-y-3 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex justify-between gap-3">
            <SkeletonBlock className="h-4 w-56 rounded-full" />
            <SkeletonBlock className="h-4 w-40 rounded-full" />
          </div>
          <SkeletonBlock className="h-2.5 w-full rounded-full" />
        </section>
        <section className="space-y-4 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <div className="space-y-2 border-b border-emerald-100 pb-3">
            <SkeletonBlock className="h-5 w-52 rounded-lg" />
            <SkeletonBlock className="h-3 w-72 max-w-full rounded-full" />
          </div>
          <SkeletonRows count={4} />
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardMapPageSkeleton() {
  return (
    <SkeletonStatus label="Loading dashboard map">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-28 rounded-full" />
            <SkeletonBlock className="h-8 w-64 max-w-full rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <DashboardMapResultsSkeleton />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardMapResultsSkeleton() {
  return (
    <SkeletonStatus label="Loading bin locations">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-emerald-100 bg-white p-3 shadow-sm lg:col-span-8">
          <SkeletonBlock className="h-[360px] w-full rounded-2xl sm:h-[440px] lg:h-[480px]" />
        </section>
        <section className="space-y-3 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
            <SkeletonBlock className="h-5 w-32 rounded-lg" />
            <SkeletonBlock className="h-7 w-24 rounded-lg" />
          </div>
          <SkeletonRows count={5} />
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardMapCanvasSkeleton({
  className = "h-[460px]",
}: {
  className?: string;
}) {
  return (
    <SkeletonStatus label="Loading map canvas">
      <div
        className={`w-full rounded-2xl border border-emerald-100 bg-[#f2f7f4] p-2 ${className}`}
      >
        <SkeletonBlock className="h-full w-full rounded-xl bg-emerald-100/45" />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardReportsPageSkeleton() {
  return (
    <SkeletonStatus label="Loading dashboard report form">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="space-y-2 text-center">
          <SkeletonBlock className="mx-auto h-8 w-80 max-w-full rounded-lg" />
          <SkeletonBlock className="mx-auto h-4 w-full rounded-full" />
        </div>
        <section className="space-y-5 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <SkeletonBlock className="h-11 w-11 shrink-0 rounded-xl" />
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-48 rounded-full" />
                <SkeletonBlock className="h-3 w-64 max-w-full rounded-full" />
              </div>
            </div>
            <SkeletonBlock className="h-9 w-36 rounded-xl" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-48 rounded-full" />
            <SkeletonBlock className="h-12 w-full rounded-xl" />
          </div>
          <div className="space-y-3">
            <SkeletonBlock className="h-4 w-56 rounded-full" />
            {Array.from({ length: 4 }, (_, index) => (
              <SkeletonBlock key={index} className="h-12 w-full rounded-2xl" />
            ))}
          </div>
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardEventLogPageSkeleton() {
  return (
    <SkeletonStatus label="Loading event log">
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-11 w-11 rounded-xl" />
            <div className="space-y-2">
              <SkeletonBlock className="h-6 w-40 rounded-lg" />
              <SkeletonBlock className="h-3 w-56 rounded-full" />
            </div>
          </div>
          <SkeletonBlock className="h-10 w-32 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="space-y-2 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
              <SkeletonBlock className="h-3 w-28 rounded-full" />
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
            </div>
          ))}
        </div>
        <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }, (_, index) => (
              <SkeletonBlock key={index} className="h-8 w-24 rounded-xl" />
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-emerald-50 pt-3 sm:flex-row">
            <SkeletonBlock className="h-9 w-full rounded-xl sm:w-56" />
            <SkeletonBlock className="h-9 w-full rounded-xl sm:w-56" />
          </div>
        </section>
        <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs sm:p-5">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 border-b border-emerald-50 pb-3 last:border-0">
              <SkeletonBlock className="h-9 w-9 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-3 w-2/3 rounded-full" />
                <SkeletonBlock className="h-3 w-1/2 rounded-full" />
              </div>
              <SkeletonBlock className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardRequestsPageSkeleton() {
  return (
    <SkeletonStatus label="Loading access requests">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-36 rounded-full" />
            <SkeletonBlock className="h-8 w-52 rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <TableCardSkeleton rows={6} />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardModeratorDetailPageSkeleton() {
  return (
    <SkeletonStatus label="Loading moderator details">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-4 w-36 rounded-full" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-6 w-36 rounded-full" />
              <SkeletonBlock className="h-6 w-28 rounded-full" />
            </div>
            <SkeletonBlock className="h-8 w-60 rounded-lg" />
            <SkeletonBlock className="h-3 w-72 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <section className="space-y-5 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          <div className="space-y-2 border-b border-emerald-100 pb-4">
            <SkeletonBlock className="h-5 w-56 rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <SkeletonBlock className="h-10 w-full rounded-xl sm:w-64" />
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="space-y-2 rounded-2xl border border-emerald-100 bg-[#f7faf8] p-4">
                <SkeletonBlock className="h-3 w-28 rounded-full" />
                <SkeletonBlock className="h-4 w-4/5 rounded-full" />
                <SkeletonBlock className="h-3 w-3/5 rounded-full" />
                <SkeletonBlock className="h-6 w-20 rounded-lg" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardInstitutionsPageSkeleton() {
  return (
    <SkeletonStatus label="Loading zones and institutions">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-32 rounded-full" />
            <SkeletonBlock className="h-8 w-64 max-w-full rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
            <SkeletonBlock className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        <TableCardSkeleton rows={6} />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardZoneDetailPageSkeleton() {
  return (
    <SkeletonStatus label="Loading zone details">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-4 w-28 rounded-full" />
            <SkeletonBlock className="h-6 w-40 rounded-full" />
            <SkeletonBlock className="h-8 w-56 rounded-lg" />
            <SkeletonBlock className="h-3 w-80 max-w-full rounded-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <section key={index} className="space-y-4 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
              <SkeletonBlock className="h-5 w-40 rounded-lg" />
              <div className="space-y-2 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                <SkeletonBlock className="h-5 w-40 rounded-lg" />
                <SkeletonBlock className="h-3 w-56 rounded-full" />
                <SkeletonBlock className="h-3 w-4/5 rounded-full" />
              </div>
              <SkeletonBlock className="h-4 w-36 rounded-full" />
              <SkeletonBlock className="h-11 w-full rounded-xl" />
              <SkeletonBlock className="h-10 w-28 rounded-xl" />
            </section>
          ))}
        </div>
        <TableCardSkeleton rows={5} />
      </div>
    </SkeletonStatus>
  );
}

export function DashboardCreateInstitutionPageSkeleton() {
  return (
    <SkeletonStatus label="Loading create institution form">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-36 rounded-full" />
          <SkeletonBlock className="h-8 w-80 max-w-full rounded-lg" />
          <SkeletonBlock className="h-3 w-full rounded-full" />
        </div>
        <section className="space-y-5 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-7">
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-56 rounded-full" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-28 rounded-full" />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <SkeletonBlock key={index} className="h-11 rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-44 rounded-full" />
            <SkeletonBlock className="h-11 w-full rounded-xl" />
          </div>
          <SkeletonBlock className="h-56 w-full rounded-2xl" />
          <div className="flex justify-end gap-3 pt-2">
            <SkeletonBlock className="h-10 w-24 rounded-xl" />
            <SkeletonBlock className="h-10 w-32 rounded-xl" />
          </div>
        </section>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardProfilePageSkeleton() {
  return (
    <SkeletonStatus label="Loading profile">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <SkeletonBlock className="h-4 w-36 rounded-full" />
            <SkeletonBlock className="h-8 w-44 rounded-lg" />
            <SkeletonBlock className="h-3 w-72 max-w-full rounded-full" />
          </div>
          <div className="flex gap-2">
            <SkeletonBlock className="h-9 w-28 rounded-xl" />
            <SkeletonBlock className="h-9 w-28 rounded-xl" />
          </div>
        </div>
        <section className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
          <div className="h-24 bg-gradient-to-r from-emerald-600/15 via-teal-500/15 to-emerald-700/15" />
          <div className="-mt-10 space-y-5 px-5 pb-6 sm:px-6">
            <div className="flex items-end gap-4">
              <SkeletonBlock className="h-20 w-20 shrink-0 rounded-2xl border-4 border-white" />
              <div className="space-y-2 pb-1">
                <SkeletonBlock className="h-6 w-40 rounded-lg" />
                <div className="flex gap-2">
                  <SkeletonBlock className="h-6 w-28 rounded-full" />
                  <SkeletonBlock className="h-6 w-20 rounded-full" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex gap-3 rounded-2xl border border-emerald-50 bg-emerald-50/35 p-3.5">
                  <SkeletonBlock className="h-4 w-4 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <SkeletonBlock className="h-3 w-24 rounded-full" />
                    <SkeletonBlock className="h-4 w-4/5 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
              <SkeletonBlock className="h-3 w-28 rounded-full" />
              <SkeletonBlock className="h-7 w-16 rounded-lg" />
              <SkeletonBlock className="h-3 w-32 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardTableRowsSkeleton({
  columnCount,
  label,
}: {
  columnCount: number;
  label: string;
}) {
  return (
    <TableRow>
      <TableCell colSpan={columnCount} className="p-5">
        <div role="status" aria-label={label} aria-busy="true" className="space-y-4">
          <span className="sr-only">{label}</span>
          {Array.from({ length: 5 }, (_, row) => (
            <div
              key={row}
              className="grid gap-4 border-b border-emerald-50 pb-3 last:border-0"
              style={{
                gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: columnCount }, (_, column) => (
                <SkeletonBlock
                  key={column}
                  className={`h-4 rounded-full ${
                    column === columnCount - 1 ? "ml-auto w-2/3" : "w-4/5"
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </TableCell>
    </TableRow>
  );
}
