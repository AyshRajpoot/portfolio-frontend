export function Skeleton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <span className={`ui-skeleton ${className}`} style={style} aria-hidden="true" />;
}

function SkeletonField({ wide = false, tall = false }: { wide?: boolean; tall?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <Skeleton className="mb-2 h-3 w-24" />
      <Skeleton className={`h-10 w-full rounded-xl ${tall ? "h-28" : ""}`} />
    </div>
  );
}

/** Shape of the real admin editor: page heading, editor card and responsive fields. */
export function AdminPageSkeleton({ rows = 5, cards = 2 }: { rows?: number; cards?: number }) {
  return (
    <div className="admin-skeleton-page mx-auto w-full max-w-[1380px] space-y-6" aria-label="Loading admin page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-64 max-w-[80vw]" />
          <Skeleton className="h-4 w-96 max-w-[90vw]" />
        </div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
      <div className="rounded-2xl border bg-card p-4 sm:p-6">
        <div className="mb-6 flex items-center justify-between border-b pb-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SkeletonField />
          <SkeletonField />
          <SkeletonField wide />
          <SkeletonField />
          <SkeletonField />
          <SkeletonField wide tall />
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t pt-5">
          <Skeleton className="h-10 w-24 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: Math.min(Math.max(rows, 2), 6) }).map((_, i) => (
          <div key={i} className="rounded-2xl border bg-card p-5">
            <Skeleton className="mb-4 h-5 w-32" />
            <Skeleton className="mb-2 h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
      {cards > 2 && <Skeleton className="h-24 w-full rounded-2xl" />}
    </div>
  );
}

export function AdminLoginSkeleton() {
  return (
    <div className="admin-login-shell flex min-h-screen items-center justify-center p-4" aria-label="Loading admin login">
      <div className="admin-login-card w-full max-w-sm space-y-5 rounded-2xl border p-6 sm:p-8">
        <div className="space-y-3 text-center">
          <Skeleton className="mx-auto h-12 w-12 rounded-xl" />
          <Skeleton className="mx-auto h-6 w-40" />
          <Skeleton className="mx-auto h-4 w-48" />
        </div>
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="mx-auto h-3 w-32" />
      </div>
    </div>
  );
}

export function PortfolioSkeleton() {
  return (
    <div className="portfolio-loading min-h-screen" aria-label="Loading portfolio">
      <div className="portfolio-skeleton-nav mx-auto flex h-16 max-w-[1100px] items-center justify-between px-[5%]">
        <Skeleton className="h-6 w-24 rounded-md" />
        <div className="hidden gap-6 md:flex">
          <Skeleton className="h-4 w-12" /><Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-14" /><Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-10 w-24 rounded-xl" />
      </div>
      <main className="mx-auto max-w-[1100px] space-y-16 px-[5%] py-16 md:py-24">
        <section className="grid items-center gap-10 md:grid-cols-[1.15fr_.85fr]">
          <div className="space-y-5">
            <Skeleton className="h-7 w-40 rounded-full" />
            <Skeleton className="h-12 w-full max-w-xl rounded-lg" />
            <Skeleton className="h-5 w-3/4 max-w-lg" />
            <div className="flex gap-3"><Skeleton className="h-11 w-32 rounded-xl" /><Skeleton className="h-11 w-32 rounded-xl" /></div>
            <div className="grid max-w-lg grid-cols-3 gap-3 pt-5">
              <Skeleton className="h-20 rounded-xl" /><Skeleton className="h-20 rounded-xl" /><Skeleton className="h-20 rounded-xl" />
            </div>
          </div>
          <Skeleton className="mx-auto aspect-[3/4] w-full max-w-xs rounded-2xl" />
        </section>
        <SkeletonSection titleWidth="36%" />
        <section>
          <div className="mb-8 space-y-3"><Skeleton className="mx-auto h-4 w-24" /><Skeleton className="mx-auto h-8 w-64" /></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
          </div>
        </section>
        <SkeletonSection titleWidth="42%" />
        <section className="space-y-5"><Skeleton className="h-44 w-full rounded-2xl" /><Skeleton className="h-36 w-full rounded-2xl" /></section>
      </main>
    </div>
  );
}

function SkeletonSection({ titleWidth }: { titleWidth: string }) {
  return (
    <section className="space-y-8">
      <div className="space-y-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-9" style={{ width: titleWidth }} /><Skeleton className="h-4 w-2/3 max-w-xl" /></div>
      <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div>
    </section>
  );
}

export function CvSkeleton() {
  return (
    <div className="cv-loading mx-auto my-8 w-full max-w-[210mm] overflow-hidden bg-white shadow-xl" aria-label="Loading CV">
      <div className="flex items-center gap-5 bg-[#102a43] p-6 sm:p-8"><Skeleton className="h-20 w-20 shrink-0 rounded-full" /><div className="space-y-3"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-40" /></div></div>
      <div className="grid sm:grid-cols-[1fr_190px]"><div className="space-y-7 p-6 sm:p-10">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="space-y-3"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-4/5" /></div>)}</div><aside className="space-y-6 bg-slate-50 p-6"><Skeleton className="h-4 w-28" />{Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-3 w-full" />)}</aside></div>
    </div>
  );
}
