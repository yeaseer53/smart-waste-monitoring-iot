function Placeholder({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-emerald-100/70 ${className}`}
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
    <div role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <SkeletonStatus label="Loading dashboard page">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5">
            <Placeholder className="h-3 w-24 rounded-full" />
            <Placeholder className="h-8 w-56 rounded-lg" />
            <Placeholder className="h-3 w-72 max-w-full rounded-full" />
          </div>
          <Placeholder className="h-10 w-32 rounded-xl" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs space-y-4"
            >
              <Placeholder className="h-9 w-9 rounded-2xl" />
              <Placeholder className="h-7 w-20 rounded-lg" />
              <Placeholder className="h-3 w-28 rounded-full" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <section className="xl:col-span-2 overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-xs">
            <div className="h-20 bg-gradient-to-r from-emerald-600/10 via-teal-500/10 to-emerald-700/10" />
            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <Placeholder className="h-6 w-44 rounded-lg" />
                <Placeholder className="h-8 w-24 rounded-xl" />
              </div>
              <div className="space-y-3">
                {Array.from({ length: 5 }, (_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-2xl border border-emerald-50 bg-emerald-50/30 p-3.5"
                  >
                    <Placeholder className="h-10 w-10 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Placeholder className="h-3 w-2/5 rounded-full" />
                      <Placeholder className="h-2.5 w-3/5 rounded-full" />
                    </div>
                    <Placeholder className="h-7 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs space-y-5">
            <Placeholder className="h-6 w-36 rounded-lg" />
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <Placeholder className="h-9 w-9 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Placeholder className="h-3 w-3/4 rounded-full" />
                  <Placeholder className="h-2.5 w-1/2 rounded-full" />
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function DashboardShellSkeleton() {
  return (
    <SkeletonStatus label="Loading dashboard">
      <div className="min-h-screen bg-[#f4f9f6]">
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-emerald-100 bg-white p-5 lg:flex">
          <Placeholder className="h-10 w-36 rounded-lg" />
          <Placeholder className="mt-7 h-7 w-32 rounded-full" />
          <div className="mt-6 flex-1 space-y-2">
            {Array.from({ length: 8 }, (_, index) => (
              <Placeholder key={index} className="h-10 w-full rounded-xl" />
            ))}
          </div>
          <div className="space-y-3 border-t border-emerald-100 pt-4">
            <Placeholder className="h-14 w-full rounded-2xl" />
            <Placeholder className="h-10 w-full rounded-xl" />
          </div>
        </aside>

        <div className="lg:pl-64">
          <div className="flex h-14 items-center justify-between border-b border-emerald-100 bg-white px-4 lg:hidden">
            <Placeholder className="h-8 w-8 rounded-xl" />
            <Placeholder className="h-4 w-32 rounded-full" />
            <Placeholder className="h-5 w-20 rounded-full" />
          </div>
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            <DashboardPageSkeleton />
          </main>
        </div>
      </div>
    </SkeletonStatus>
  );
}
