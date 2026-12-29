import "../portfolio/projects.css";
import "../portfolio/skills.css";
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

export function SkillSkeleton({ admin = false }: { admin?: boolean }) {
  return (
    <div className="orbit-shell skill-loading" aria-label="Loading skills" aria-busy="true">
      <div className="mb-6 grid justify-items-center gap-3">
        <Skeleton className="h-4 w-28"/>
        <Skeleton className="h-8 w-52 max-w-full"/>
      </div>
      <div className="skill-explorer">
        <div className="skill-tabs">
          {Array.from({length:6}, (_, i) => <Skeleton className="skill-placeholder" key={i}/>)}
        </div>
        <div className="skill-stage">
          <Skeleton className="skill-placeholder-core"/>
          <div className="skill-placeholder-ring">
            {Array.from({length:6}, (_, i) => {
              const angle = i * Math.PI / 3 + .14;
              return <Skeleton key={i} style={{position:"absolute",width:"31%",height:"9%",borderRadius:"30px",
                left:(50 + Math.cos(angle)*50)+"%",top:(50 + Math.sin(angle)*50)+"%",transform:"translate(-50%,-50%)"}}/>;
            })}
          </div>
        </div>
      </div>
      {admin && <div className="mt-6 grid gap-2">{Array.from({length:6},(_,i)=><Skeleton className="h-16 rounded-xl" key={i}/>)}</div>}
    </div>
  );
}

/** Screen-accurate project card: round medallion header, eyebrow, title, laptop, concise summary and two buttons. */
function ProjectSkeleton({ withHeading = true }: { withHeading?: boolean }) {
  return (
    <section aria-label="Loading projects" className="sk-projects">
      {withHeading && (
        <div className="mx-auto mb-10 grid grid-cols-1 justify-items-center gap-3 text-center md:mb-14">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-56 max-w-[80%] rounded-lg" />
          <Skeleton className="h-4 w-72 max-w-[90%]" />
        </div>
      )}
      <div className="work-grid">
        {[0, 1].map(card => (
          <div key={card} className="work-entry">
            <div className="work-title space-y-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-9 w-3/4" /></div>
            <div className="work-gallery">
              <Skeleton className="aspect-[2/1] w-full rounded-lg" />
              <div className="sk-gallery-controls">
                <Skeleton />
                <div className="sk-thumbs">{[0,1,2,3].map(i => <Skeleton key={i} />)}</div>
                <Skeleton style={{ height: 14 }} /><Skeleton />
              </div>
            </div>
            <div className="work-info">
              <div className="grid gap-3">
                <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" />
              </div>
              <div className="work-actions"><Skeleton className="h-11" /><Skeleton className="h-11" /></div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PortfolioSkeleton() {
  const projectsOnly = window.location.pathname === "/projects" || window.location.hash === "#projects";
  const skillsOnly = window.location.pathname === "/skills" || window.location.hash === "#skills";
  let light = false;
  try { light = localStorage.getItem("ayesha.portfolio.mode") === "light"; } catch {}
  const divider = "border-t border-white/10";
  return (
    <div className={"portfolio-loading min-h-screen" + (light ? " skeleton-light" : "")} aria-label="Loading portfolio">
      <div className="portfolio-skeleton-nav mx-auto flex h-16 w-[88%] max-w-[1250px] items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5 rounded min-[901px]:!hidden" />
          <Skeleton className="h-6 w-24 rounded-md" />
        </div>
        <div className="hidden items-center gap-7 min-[901px]:flex">
          {[44, 58, 50, 58, 46].map((w, i) => <Skeleton key={i} className="h-3.5 rounded-md" style={{ width: w }} />)}
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-[42px] w-[42px] rounded-full" />
          <Skeleton className="h-10 w-24 rounded-xl max-[901px]:!hidden" />
        </div>
      </div>
      <main className="mx-auto w-[88%] max-w-[1250px]">
        {window.location.pathname.startsWith("/project/") ? (
          <section className="mx-auto max-w-4xl space-y-8 py-10">
            <Skeleton className="h-5 w-36" />
            <div className="grid justify-items-center gap-4">
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-5 w-2/3" />
            </div>
            <div className="space-y-6 rounded-2xl border border-white/10 p-5 md:p-9">
              {[0, 1, 2].map(i => <div key={i} className="space-y-3">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>)}
            </div>
          </section>
        ) : projectsOnly ? <div className="py-14"><ProjectSkeleton /></div> : skillsOnly ? <div className="py-14"><SkillSkeleton /></div> : <>
        <section aria-label="Loading introduction" className="grid grid-cols-[minmax(0,1fr)_clamp(116px,35vw,200px)] gap-x-4 gap-y-5 py-10 max-[340px]:grid-cols-1 min-[701px]:hidden">
          <div className="space-y-4 max-[340px]:justify-items-center">
            <Skeleton className="h-7 w-32 max-w-full rounded-full" />
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-5 w-4/5 rounded-md" />
          </div>
          <Skeleton className="aspect-square w-full self-center rounded-xl max-[340px]:order-first max-[340px]:mx-auto max-[340px]:w-[min(54vw,158px)]" />
          <div className="col-span-full grid gap-2">
            <Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" />
          </div>
          <div className="col-span-full grid grid-cols-2 gap-2 max-[340px]:grid-cols-1">
            <Skeleton className="h-11 rounded-xl" /><Skeleton className="h-11 rounded-xl" />
          </div>
          <div className="col-span-full grid grid-cols-3 gap-2 max-[340px]:grid-cols-1">
            {[0,1,2].map(i => <Skeleton key={i} className="h-14 rounded-xl max-[340px]:h-10" />)}
          </div>
        </section>
        <section className="hidden min-h-[78vh] items-center gap-10 pb-16 pt-14 min-[701px]:grid min-[701px]:grid-cols-[1.15fr_.85fr] md:pb-20 md:pt-24">
          <div className="space-y-4">
            <Skeleton className="h-7 w-44 rounded-full" />
            <div className="space-y-2.5 pt-1">
              <Skeleton className="h-11 w-full max-w-xl rounded-lg" />
              <Skeleton className="h-11 w-3/4 max-w-md rounded-lg" />
            </div>
            <Skeleton className="h-6 w-52 max-w-full rounded-md" />
            <div className="space-y-2 pt-1">
              <Skeleton className="h-4 w-full max-w-lg" />
              <Skeleton className="h-4 w-4/5 max-w-md" />
            </div>
            <div className="flex gap-3 pt-2"><Skeleton className="h-11 w-36 rounded-xl" /><Skeleton className="h-11 w-36 rounded-xl" /></div>
            <div className="grid max-w-lg grid-cols-3 gap-2.5 pt-3">
              <Skeleton className="h-[72px] rounded-xl" /><Skeleton className="h-[72px] rounded-xl" /><Skeleton className="h-[72px] rounded-xl" />
            </div>
          </div>
          <div className="mx-auto w-full max-w-[180px] space-y-3.5 md:max-w-xs">
            <Skeleton className="aspect-[3/4] w-full rounded-xl" />
            <div className="hidden space-y-1.5 md:block">
              <Skeleton className="h-4 w-36 rounded-md" />
              <Skeleton className="h-3 w-28 max-w-full rounded-md" />
            </div>
            <div className="hidden flex-wrap justify-center gap-2 md:flex">
              <Skeleton className="h-7 w-24 rounded-xl" /><Skeleton className="h-7 w-28 rounded-xl" /><Skeleton className="h-7 w-20 rounded-xl" />
            </div>
          </div>
        </section>
        <div className={divider + " py-14 md:py-20"}><ProjectSkeleton /></div>
        <div className={divider + " py-14 md:py-20"}><SkillSkeleton /></div>
        <div className={divider + " py-14 md:py-20"}>
          <div className="mx-auto mb-10 grid grid-cols-1 justify-items-center gap-3 text-center">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-8 w-64 max-w-[80%] rounded-lg" />
          </div>
          <div className="mx-auto max-w-3xl rounded-xl border border-white/10 p-6 text-center md:p-8">
            <Skeleton className="mx-auto mb-5 h-6 w-44 rounded-md" />
            <div className="mx-auto grid max-w-xl gap-2.5">
              <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="mx-auto h-4 w-3/4" />
            </div>
          </div>
        </div>
        <div className={divider + " py-14 md:py-20"}>
          <div className="mx-auto mb-10 grid grid-cols-1 justify-items-center gap-3 text-center">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-8 w-56 max-w-[80%] rounded-lg" />
          </div>
          <div className="mb-8 grid grid-cols-2 gap-3.5 min-[769px]:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid grid-cols-1 min-w-0 min-h-[138px] md:min-h-[156px] place-items-center gap-3 rounded-xl border border-white/10 p-4">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <Skeleton className="h-4 w-20 max-w-full rounded-md" />
                <Skeleton className="h-3 w-28 max-w-full rounded-md" />
              </div>
            ))}
          </div>
          <div className="mb-8 grid gap-0 overflow-hidden rounded-xl border border-white/10 md:grid-cols-[.56fr_1.44fr]">
            <div className="space-y-3 border-b border-white/10 p-6 md:border-b-0 md:border-r">
              <Skeleton className="h-11 w-11 rounded-xl" />
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-3 w-44 max-w-full rounded-md" />
            </div>
            <div className="grid gap-3 p-6 sm:grid-cols-2">
              <Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl sm:col-span-2" />
              <Skeleton className="h-24 rounded-xl sm:col-span-2" />
              <Skeleton className="h-11 w-40 rounded-xl" />
            </div>
          </div>
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <div className={divider + " py-6"}><Skeleton className="mx-auto h-3.5 w-64 max-w-[80%] rounded-md" /></div>
        </>}
      </main>
    </div>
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

export function AnalyticsSkeleton({ detail = false }: { detail?: boolean }) {
  return <div role="status" aria-label="Loading visit data" className="space-y-5">
    <Skeleton className="h-9 w-48 max-w-full" />
    {!detail && <div className="grid grid-cols-3 gap-2 md:hidden">
      {[0,1,2].map(i => <Skeleton key={i} className="h-9" />)}
    </div>}
    <Skeleton className="h-28 w-full rounded-xl" />
    <div className={detail ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4" : "grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4"}>
      {Array.from({ length: detail ? 6 : 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
    </div>
    {Array.from({ length: detail ? 2 : 5 }, (_, i) => <Skeleton key={i} className={detail ? "h-40 w-full rounded-xl xl:h-20" : "h-12 w-full rounded-md"} />)}
  </div>;
}

export function AdminBootSkeleton() {
  const path = window.location.pathname;
  if (/^\/admin(?:\/login)?\/?$/.test(path)) return <AdminLoginSkeleton />;
  return <div className="admin-root min-h-screen bg-background p-4 md:p-8">
    <Skeleton className="mb-8 h-14 w-full rounded-xl" />
    {path.startsWith("/admin/analytics")
      ? <AnalyticsSkeleton detail={/^\/admin\/analytics\/[^/]+/.test(path)} />
      : <AdminPageSkeleton />}
  </div>;
}
