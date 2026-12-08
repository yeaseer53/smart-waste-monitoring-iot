function Pulse({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse motion-reduce:animate-none rounded-xl bg-emerald-100/75 ${className}`}
    />
  );
}

function LoadingState({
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

export function PublicMapCanvasSkeleton({
  className,
}: {
  className: string;
}) {
  return (
    <LoadingState label="Loading map">
      <div
        className={`w-full rounded-2xl border border-emerald-100 bg-[#f2f7f4] p-2 ${className}`}
      >
        <Pulse className="h-full w-full rounded-xl bg-emerald-100/45" />
      </div>
    </LoadingState>
  );
}

function AuthCardFrame({
  children,
  maxWidth = "max-w-md",
  label = "Loading account page",
}: {
  children: React.ReactNode;
  maxWidth?: string;
  label?: string;
}) {
  return (
    <LoadingState label={label}>
      <div className="min-h-[calc(100vh-6rem)] flex items-center justify-center px-4 py-12">
        <div className={`w-full ${maxWidth}`}>
          <div className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-xl shadow-emerald-900/8">
            <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />
            {children}
          </div>
        </div>
      </div>
    </LoadingState>
  );
}

export function HomePageSkeleton() {
  return (
    <LoadingState label="Loading home page">
      <div className="overflow-x-hidden">
        <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pb-28 sm:pt-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <Pulse className="aspect-[3/2] w-full rounded-3xl border border-emerald-100 bg-white shadow-xl" />
            <div className="space-y-6">
              <Pulse className="h-8 w-64 max-w-full rounded-full" />
              <div className="space-y-3">
                <Pulse className="h-10 w-full rounded-lg sm:h-12" />
                <Pulse className="h-10 w-4/5 rounded-lg sm:h-12" />
              </div>
              <div className="space-y-2.5">
                <Pulse className="h-4 w-full rounded-full" />
                <Pulse className="h-4 w-11/12 rounded-full" />
                <Pulse className="h-4 w-3/4 rounded-full" />
              </div>
              <div className="flex flex-wrap gap-3">
                <Pulse className="h-12 w-48 rounded-2xl" />
                <Pulse className="h-12 w-40 rounded-2xl bg-teal-100/70" />
              </div>
              <div className="flex max-w-md items-center justify-between gap-5 pt-2">
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="space-y-2 text-center">
                    <Pulse className="mx-auto h-7 w-16 rounded-lg" />
                    <Pulse className="h-3 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-emerald-100 bg-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="space-y-5">
              <Pulse className="h-7 w-52 rounded-full" />
              <Pulse className="h-9 w-full rounded-lg" />
              <Pulse className="h-9 w-4/5 rounded-lg" />
              <div className="space-y-3 pt-2">
                {Array.from({ length: 4 }, (_, index) => (
                  <Pulse key={index} className="h-4 w-4/5 rounded-full" />
                ))}
              </div>
            </div>
            <div className="space-y-6 rounded-3xl border border-emerald-200 bg-[#f7faf8] p-6 shadow-xl sm:p-7">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Pulse className="h-3 w-28 rounded-full" />
                  <Pulse className="h-5 w-36 rounded-lg" />
                  <Pulse className="h-3 w-44 rounded-full" />
                </div>
                <Pulse className="h-7 w-16 rounded-full" />
              </div>
              <div className="flex flex-col items-center gap-8 sm:flex-row">
                <Pulse className="h-40 w-40 shrink-0 rounded-full border-[12px] border-emerald-200" />
                <div className="w-full flex-1 space-y-4">
                  <Pulse className="h-16 w-full rounded-2xl bg-amber-100/70" />
                  <Pulse className="h-3 w-full rounded-full" />
                  <Pulse className="h-3 w-4/5 rounded-full" />
                  <Pulse className="h-3 w-full rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </LoadingState>
  );
}

export function LoginPageSkeleton() {
  return (
    <AuthCardFrame label="Loading sign-in page">
      <div className="flex flex-col items-center gap-6 px-8 py-10">
        <Pulse className="h-12 w-48 rounded-lg" />
        <div className="w-full space-y-3 text-center">
          <Pulse className="mx-auto h-8 w-56 rounded-lg" />
          <Pulse className="mx-auto h-4 w-full rounded-full" />
          <Pulse className="mx-auto h-4 w-5/6 rounded-full" />
        </div>
        <Pulse className="h-14 w-full rounded-2xl" />
        <Pulse className="h-4 w-56 rounded-full" />
        <div className="w-full space-y-2.5 border-t border-emerald-100 pt-5">
          <Pulse className="mx-auto h-4 w-36 rounded-full" />
          {Array.from({ length: 3 }, (_, index) => (
            <Pulse key={index} className="h-11 w-full rounded-xl" />
          ))}
        </div>
        <Pulse className="h-4 w-56 rounded-full" />
        <Pulse className="h-4 w-28 rounded-full" />
      </div>
    </AuthCardFrame>
  );
}

export function RegisterPageSkeleton() {
  return (
    <AuthCardFrame label="Loading registration page">
      <div className="flex flex-col items-center gap-6 px-8 py-10">
        <Pulse className="h-12 w-48 rounded-lg" />
        <div className="w-full space-y-3 text-center">
          <Pulse className="mx-auto h-8 w-52 rounded-lg" />
          <Pulse className="mx-auto h-4 w-full rounded-full" />
          <Pulse className="mx-auto h-4 w-4/5 rounded-full" />
        </div>
        <Pulse className="h-14 w-full rounded-2xl bg-emerald-200/70" />
        <Pulse className="h-4 w-56 rounded-full" />
        <Pulse className="h-4 w-32 rounded-full" />
      </div>
    </AuthCardFrame>
  );
}

export function RegisterSetupPageSkeleton() {
  return (
    <AuthCardFrame label="Loading account setup page" maxWidth="max-w-lg">
      <div className="flex flex-col gap-5 px-5 py-6 sm:px-7 sm:py-8">
        <Pulse className="mx-auto h-11 w-44 rounded-lg" />
        <div className="space-y-2 text-center">
          <Pulse className="mx-auto h-8 w-64 max-w-full rounded-lg" />
          <Pulse className="mx-auto h-4 w-4/5 rounded-full" />
        </div>
        <div className="space-y-2">
          <Pulse className="h-4 w-28 rounded-full" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Pulse className="h-12 rounded-2xl" />
            <Pulse className="h-12 rounded-2xl" />
          </div>
        </div>
        <div className="h-56 w-full rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3">
          <Pulse className="h-full w-full rounded-xl bg-emerald-100/50" />
        </div>
        <Pulse className="h-16 w-full rounded-2xl bg-amber-100/70" />
        <Pulse className="h-12 w-full rounded-xl bg-emerald-200/70" />
      </div>
    </AuthCardFrame>
  );
}

export function PublicMapResultsSkeleton() {
  return (
    <LoadingState label="Loading live dustbin map">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex min-h-[460px] flex-col gap-3 rounded-3xl border border-emerald-100 bg-white p-3 shadow-sm lg:col-span-8 lg:min-h-[500px]">
          <Pulse className="min-h-[380px] flex-1 rounded-2xl sm:min-h-[460px]" />
          <Pulse className="h-16 w-full rounded-2xl" />
        </div>
        <div className="space-y-3 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
            <Pulse className="h-5 w-32 rounded-lg" />
            <Pulse className="h-7 w-16 rounded-lg" />
          </div>
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="space-y-2 rounded-2xl border border-emerald-100 bg-[#f7faf8] p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <Pulse className="h-3 w-2/3 rounded-full" />
                <Pulse className="h-5 w-12 rounded-md" />
              </div>
              <Pulse className="h-3 w-4/5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </LoadingState>
  );
}

export function PublicMapPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading public map page"
      aria-busy="true"
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading public map page</span>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Pulse className="h-6 w-40 rounded-full" />
          <Pulse className="h-9 w-72 max-w-full rounded-lg" />
          <Pulse className="h-4 w-80 max-w-full rounded-full" />
        </div>
        <Pulse className="h-10 w-28 rounded-xl" />
      </div>
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-emerald-100 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Pulse key={index} className="h-8 w-24 rounded-xl" />
          ))}
        </div>
        <Pulse className="h-10 w-full rounded-xl sm:w-72" />
      </div>
      <PublicMapResultsSkeleton />
    </div>
  );
}

export function PublicReportPageSkeleton() {
  return (
    <LoadingState label="Loading public dustbin report form">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 space-y-3 text-center">
          <Pulse className="mx-auto h-14 w-14 rounded-2xl" />
          <Pulse className="mx-auto h-8 w-80 max-w-full rounded-lg" />
          <Pulse className="mx-auto h-4 w-full rounded-full" />
          <Pulse className="mx-auto h-4 w-4/5 rounded-full" />
        </div>
        <div className="space-y-6 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/50 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <Pulse className="h-11 w-11 shrink-0 rounded-xl bg-emerald-200/70" />
              <div className="space-y-2">
                <Pulse className="h-4 w-48 max-w-full rounded-full" />
                <Pulse className="h-3 w-56 max-w-full rounded-full" />
              </div>
            </div>
            <Pulse className="h-10 w-36 rounded-xl bg-emerald-200/70" />
          </div>
          <div className="space-y-2">
            <Pulse className="h-4 w-48 rounded-full" />
            <Pulse className="h-12 w-full rounded-xl" />
          </div>
          <div className="space-y-3">
            <Pulse className="h-4 w-56 rounded-full" />
            {Array.from({ length: 4 }, (_, index) => (
              <Pulse key={index} className="h-12 w-full rounded-2xl" />
            ))}
          </div>
          <Pulse className="h-12 w-full rounded-xl bg-emerald-200/70" />
        </div>
      </div>
    </LoadingState>
  );
}

export function SimulationPageSkeleton() {
  return (
    <LoadingState label="Loading interactive IoT simulation">
      <div className="mx-auto max-w-7xl space-y-3 px-4 pb-8 pt-6">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <Pulse className="h-8 w-80 max-w-full rounded-lg" />
          <div className="flex flex-wrap gap-2">
            <Pulse className="h-9 w-64 max-w-full rounded-full" />
            <Pulse className="h-9 w-44 rounded-full" />
          </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
          <div className="flex min-w-[620px] items-center justify-between gap-3">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex-1 space-y-2">
                <Pulse className="h-3 w-20 rounded-full" />
                <Pulse className="h-3 w-14 rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
          <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-sm lg:col-span-4">
            <div className="flex items-center justify-between">
              <Pulse className="h-5 w-28 rounded-lg" />
              <Pulse className="h-3 w-24 rounded-full" />
            </div>
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="space-y-2 rounded-xl border border-emerald-50 p-2.5">
                <Pulse className="h-3 w-3/5 rounded-full" />
                <Pulse className="h-2 w-full rounded-full" />
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2 border-t border-emerald-50 pt-3">
              <Pulse className="h-8 rounded-xl" />
              <Pulse className="h-8 rounded-xl" />
              <Pulse className="h-8 rounded-xl" />
            </div>
          </section>
          <section className="flex min-h-[420px] flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-sm lg:col-span-5">
            <Pulse className="min-h-[300px] flex-1 rounded-xl" />
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Pulse className="h-16 w-16 shrink-0 rounded-full border-4 border-emerald-200" />
                <div className="space-y-2">
                  <Pulse className="h-4 w-40 rounded-full" />
                  <Pulse className="h-3 w-32 rounded-full" />
                </div>
              </div>
              <div className="space-y-2">
                <Pulse className="h-3 w-20 rounded-full" />
                <Pulse className="h-3 w-20 rounded-full" />
              </div>
            </div>
          </section>
          <section className="min-h-[420px] space-y-4 rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-sm lg:col-span-3">
            <Pulse className="h-5 w-28 rounded-lg" />
            {Array.from({ length: 10 }, (_, index) => (
              <Pulse key={index} className="h-4 w-full rounded-full" />
            ))}
          </section>
        </div>
        <section className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <Pulse className="h-5 w-72 max-w-full rounded-lg" />
          <Pulse className="h-[340px] w-full rounded-xl" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }, (_, index) => (
              <Pulse key={index} className="h-7 w-28 rounded-lg" />
            ))}
          </div>
        </section>
      </div>
    </LoadingState>
  );
}

export function SimulationCircuitSkeleton() {
  return (
    <LoadingState label="Loading hardware circuit simulator">
      <div className="grid min-h-[260px] grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="flex min-h-[260px] items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#f7faf8] p-4 lg:col-span-8">
          <Pulse className="h-16 w-28 shrink-0 rounded-xl bg-blue-200/70" />
          <div className="hidden flex-1 flex-col gap-3 sm:flex">
            <Pulse className="h-1 w-full rounded-full bg-red-200/70" />
            <Pulse className="h-1 w-full rounded-full bg-blue-200/70" />
            <Pulse className="h-1 w-full rounded-full bg-emerald-200/70" />
          </div>
          <Pulse className="h-36 w-28 shrink-0 rounded-2xl bg-slate-300/70" />
          <div className="hidden flex-1 flex-col gap-3 sm:flex">
            <Pulse className="h-1 w-full rounded-full bg-red-200/70" />
            <Pulse className="h-1 w-full rounded-full bg-emerald-200/70" />
          </div>
          <div className="flex shrink-0 flex-col gap-5">
            <Pulse className="h-5 w-5 rounded-full bg-red-200/70" />
            <Pulse className="h-5 w-5 rounded-full bg-emerald-200/70" />
          </div>
        </div>
        <div className="flex min-h-[260px] items-center justify-center rounded-xl bg-emerald-50/60 p-4 lg:col-span-4">
          <div className="relative h-52 w-32 overflow-hidden rounded-b-xl border-4 border-emerald-200 bg-white">
            <Pulse className="absolute bottom-0 h-2/3 w-full rounded-none bg-emerald-200/70" />
            <Pulse className="absolute left-1/2 top-5 h-2 w-14 -translate-x-1/2 rounded-full bg-zinc-300/70" />
          </div>
        </div>
      </div>
    </LoadingState>
  );
}

export function PublicProfilePageSkeleton() {
  return (
    <LoadingState label="Loading profile">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Pulse className="h-3 w-32 rounded-full" />
            <Pulse className="h-8 w-44 rounded-lg" />
          </div>
          <Pulse className="h-10 w-28 rounded-xl" />
        </div>
        <div className="overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-sm">
          <div className="h-24 bg-gradient-to-r from-emerald-600/20 via-teal-500/20 to-emerald-700/20" />
          <div className="-mt-10 space-y-5 px-5 pb-6 sm:px-6">
            <div className="flex items-end gap-4">
              <Pulse className="h-20 w-20 shrink-0 rounded-2xl border-4 border-white" />
              <div className="space-y-2 pb-1">
                <Pulse className="h-6 w-40 rounded-lg" />
                <Pulse className="h-6 w-32 rounded-full" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-2xl border border-emerald-50 bg-emerald-50/35 p-4"
                >
                  <Pulse className="h-3 w-24 rounded-full" />
                  <Pulse className="h-4 w-4/5 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs"
            >
              <Pulse className="h-4 w-28 rounded-full" />
              <Pulse className="h-8 w-16 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </LoadingState>
  );
}
