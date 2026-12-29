import "./visits.css";
import { AnalyticsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, Clock3, Download, Eye, Globe2, Loader2, MoreVertical, RefreshCw, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Close as PopoverClose } from "@radix-ui/react-popover";
import { Button } from "@/components/ui/button";
import { adminFetch } from "@/lib/adminApi";

interface Visit {
  lastActivePage?: string;
  returning?: boolean; organization?: string; isp?: string;
  id: string; sessionId: string; ip: string; isLocalhost?: boolean; country: string; city: string;
  device: string; browser: string; os: string; referrer: string;
  firstSeenAt: string; lastSeenAt: string; pages: number; paths: string[]; sections?: string[]; durationSeconds: number;
}
interface VisitDetail extends Omit<Visit, "pages" | "paths" | "durationSeconds"> {
  userAgent: string;
  pageViews: { path: string; title: string; startedAt: string; lastSeenAt: string; durationSeconds: number }[];
}

function duration(seconds: number, long = false) {
  const total = Math.max(0, Math.round(seconds || 0));
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return parts.map((value, i) => {
    if (!value && (total || i !== 2)) return "";
    const unit = ["hour", "minute", "second"][i];
    return long ? value + " " + unit + (value === 1 ? "" : "s") : value + unit[0];
  }).filter(Boolean).join(" ");
}

const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl
  ? new Intl.DisplayNames(["en"], { type: "region" })
  : null;
const countryName = (value: string) => {
  if (!value) return "Unknown";
  if (/^(pk|pakistan)$/i.test(value)) return "Pakistan";
  if (!regionNames || value.length !== 2) return value;
  try { return regionNames.of(value.toUpperCase()) || value; } catch { return value; }
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Home", "/home": "Home", "/projects": "Projects", "/skills": "Skills",
  "/about": "About", "/contact": "Contact", "/cv": "CV", "/footer": "Footer",
};
const labelFor = (value: string) => PAGE_LABELS[value] || PAGE_LABELS[`/${value}`] || value;

function lastPage(visit: Visit) {
  const path = visit.lastActivePage || (visit.paths?.length === 1 ? visit.paths[0] : "");
  if (!path) return "—";
  const name = path.startsWith("/project/")
    ? path.slice(9).replace(/-/g, " ").replace(/\b\w/g, letter => letter.toUpperCase())
    : labelFor(path);
  return <span className="visit-page" title={path}>{name}</span>;
}


const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
const day = (value: string) => value ? dayFormat.format(new Date(value)) : "—";
const clock = (value: string) => value ? timeFormat.format(new Date(value)) : "—";

const date = (value: string) => day(value) + " · " + clock(value);

const fields = {


  "Duration": (v: Visit) => Math.round(v.durationSeconds || 0) + "s",
  "Page": lastPage,
  "Device": (v: Visit) => v.device,
  "Browser": (v: Visit) => v.browser,
  "OS": (v: Visit) => v.os,
  "City": (v: Visit) => v.city,
  "Country": (v: Visit) => countryName(v.country),
  "Organization": (v: Visit) => v.organization,
  "ISP": (v: Visit) => v.isp,
};
type Field = keyof typeof fields;
const activity: Field[] = ["Country", "City", "Page", "Duration"];
const views = {
  Activity: activity,
  Device: ["Device", "Browser", "OS", "Page"],
  Network: ["Country", "City", "Organization", "ISP"],
  All: [...activity, "Device", "Browser", "OS", "Organization", "ISP"],
} satisfies Record<string, Field[]>;
type View = keyof typeof views;
const PAGE_SIZE = 10;

export function AnalyticsTab() {
  const navigate = useNavigate();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [countries, setCountries] = useState<string[]>([]);
  const [summary, setSummary] = useState({ countries: 0, pages: 0, time: 0 });
  const [view, setView] = useState<View>("Activity");
  const columns: Field[] = views[view];
  const [deleteTarget, setDeleteTarget] = useState<Visit | "all" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [country, setCountry] = useState("all");
  const [device, setDevice] = useState("all");
  const [source, setSource] = useState("all");
  const [search, setSearch] = useState("");
  const [ip, setIp] = useState("");
  useEffect(() => {
    if (search.trim() === ip) return;
    const timer = setTimeout(() => { setIp(search.trim()); setPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [search, ip]);
  const [initial, setInitial] = useState(true);
  const request = useRef(0);
  const load = async () => {
    const current = ++request.current;
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (source !== "all") query.set("source", source);
      if (ip) query.set("ip", ip);
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      if (country !== "all") query.set("country", country);
      if (device !== "all") query.set("device", device);
      const response = await adminFetch(`/api/admin/analytics?${query}`, { cache: "no-store" });
      if (response.ok) {
        const result = await response.json();
        if (current !== request.current) return;
        setVisits(result.items || []);
        setTotal(result.total || 0);
        const others = (result.countries as string[] || [])
          .filter(value => countryName(value) !== "Pakistan")
          .sort((a, b) => countryName(a).localeCompare(countryName(b), "en"));
        setCountries(["PK", ...others]);
        setSummary(result.summary || { countries: 0, pages: 0, time: 0 });
      }
    } finally { if (current === request.current) { setLoading(false); setInitial(false); } }
  };
  useEffect(() => { void load(); }, [from, to, country, device, source, ip, page]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // A filter or deletion can leave the current page past the end.
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  const stats = useMemo(() => ({
    visits: total,
    countries: summary.countries,
    pages: summary.pages,
    time: summary.time,
  }), [total, summary]);
  const exportCsv = () => {
    const headers = ["IP", "Returning visitor", "Network organization", "ISP", "Country", "City", "Device", "Browser", "OS", "Pages", "Time (seconds)", "First seen", "Last seen", "Referrer"];
    const rows = visits.map((v) => [v.ip, v.returning, v.organization, v.isp, v.country, v.city, v.device, v.browser, v.os, v.pages, v.durationSeconds, v.firstSeenAt, v.lastSeenAt, v.referrer]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `visitor-analytics-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url);
  };


  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget === "all") {
        const response = await adminFetch("/api/admin/analytics", { method: "DELETE" });
        if (response.ok) {
          setPage(1);
          setVisits([]);
          setTotal(0);
          setSummary({ countries: 0, pages: 0, time: 0 });
          await load();
        }
      } else {
        const response = await adminFetch(`/api/admin/analytics/${deleteTarget.id}`, { method: "DELETE" });
        if (response.ok) {
          if (visits.length === 1 && page > 1) setPage((current) => current - 1);
          else await load();
        }
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  if (initial) return <AnalyticsSkeleton />;
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1380px] space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio insights</p><h2 className="text-2xl font-semibold tracking-tight">Visitor Analytics</h2></div>
        <div className="visit-tools flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={exportCsv} disabled={!visits.length}><Download className="mr-2 h-4 w-4" />Export<span className="hidden sm:inline">&nbsp;CSV</span></Button><Button variant="outline" size="sm" onClick={() => setDeleteTarget("all")} disabled={!total}><Trash2 className="mr-2 h-4 w-4" />Delete all</Button><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button></div>
      </div>
      <div className="visit-filters flex flex-wrap items-end gap-3 [&_label]:max-w-full [&_select]:max-w-full rounded-xl border bg-card p-4">
        <label className="text-xs font-medium">From<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">To<input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">Country<select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All countries</option>{countries.map((value) => <option key={value} value={value}>{countryName(value)}</option>)}</select></label>
        <label className="text-xs font-medium">Device<select value={device} onChange={(e) => { setDevice(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All devices</option><option>Desktop</option><option>Mobile</option><option>Tablet</option></select></label>
        <label className="text-xs font-medium">Source<select value={source} onChange={e => { setSource(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All sources</option><option value="localhost">Localhost</option></select></label>
        <label className="text-xs font-medium">IP address<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Exact IP" className="mt-1 block h-9 w-40 rounded-lg border bg-background px-2 text-sm" /></label>
        <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setIp(""); setSource("all"); setFrom(""); setTo(""); setCountry("all"); setDevice("all"); setPage(1); }}>Clear filters</Button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        <Stat icon={Eye} label="Total visits" value={stats.visits} />
        <Stat icon={Globe2} label="Countries" value={stats.countries} />
        <Stat icon={BarChart3} label="Pages viewed" value={stats.pages} />
        <Stat icon={Clock3} label="Tracked time" value={duration(stats.time, true)} />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div>
            <h3 className="font-semibold">Recent visits</h3>
          </div>
          <div role="group" aria-label="Visit columns" className="visit-tabs flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {(Object.keys(views) as View[]).map(name => (
              <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}
                className="rounded-md px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm">
                {name}
              </button>
            ))}
          </div>
        </div>
        <div key={view} className="overflow-x-auto" role="region" aria-label="Recent visits" tabIndex={0}>
          <table className="visits-table w-full text-left text-sm tabular-nums" aria-label="Recent visits">
            <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>{["IP address", ...columns, "Visitor", "Date", "Time", "Actions"].map(name => (
                <th key={name} scope="col">{name}</th>
              ))}</tr>
            </thead>
            <tbody>{visits.map(visit => (
              <tr key={visit.id} className="cursor-pointer border-t transition-colors hover:bg-accent/40"
                onClick={() => navigate(`/admin/analytics/${visit.id}`)}>

                <td data-label="IP address" className="font-semibold">{visit.ip || "—"}{visit.isLocalhost && <small className="block text-primary">Localhost</small>}</td>
                {columns.map(name => {
                  const value = fields[name](visit);
                  return <td key={name} data-label={name}>{value || "—"}</td>;
                })}
                <td data-label="Visitor">
                  <span className={visit.returning ? "rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary" : "text-xs text-muted-foreground"}>
                    {visit.returning ? "Returning" : visit.returning === false ? "New" : "—"}
                  </span>
                </td>
                <td data-label="Date">{day(visit.firstSeenAt)}</td>
                <td data-label="Time">{clock(visit.firstSeenAt)}</td>
                <td data-label="Actions" onClick={e => e.stopPropagation()}>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Visit actions">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-36 p-1" aria-label="Visit actions">
                      <PopoverClose asChild>
                        <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => navigate(`/admin/analytics/${visit.id}`)}>
                          <Eye className="h-4 w-4" /> View
                        </Button>
                      </PopoverClose>
                      <PopoverClose asChild>
                        <Button variant="ghost" className="w-full justify-start gap-2 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(visit)}>
                          <Trash2 className="h-4 w-4" /> Delete
                        </Button>
                      </PopoverClose>
                    </PopoverContent>
                  </Popover>
                </td>
              </tr>
            ))}</tbody>
          </table>
          {!loading && visits.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No visitors tracked yet.</p>}
        </div>
        {total > 0 && (
          <div className="border-t">
            <p className="px-5 pt-4 text-center text-xs text-muted-foreground sm:text-left">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} visits
            </p>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        )}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]" onClick={() => !deleting && setDeleteTarget(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="analytics-delete-title" className="relative w-full max-w-sm rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive"><Trash2 className="h-5 w-5" /></div>
            <h3 id="analytics-delete-title" className="text-lg font-semibold">{deleteTarget === "all" ? "Delete all analytics?" : "Delete visitor record?"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {deleteTarget === "all" ? "Every visitor record will be permanently removed." : "This visitor record will be permanently removed."} This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
              <Button variant="destructive" onClick={() => void confirmDelete()} disabled={deleting}>Delete</Button>
            </div>
            {deleting && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/50 backdrop-blur-[1px]">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function paginationItems(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "gap", total];
  if (current >= total - 3) return [1, "gap", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "gap", current - 1, current, current + 1, "gap", total];
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const items = paginationItems(page, totalPages);
  const base = "inline-flex h-8 items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium transition sm:h-9 sm:px-3 sm:text-sm";
  const idle = "bg-background hover:bg-accent hover:text-accent-foreground";
  return (
    <nav aria-label="Visitor analytics pagination" className="visit-pagination flex flex-nowrap items-center justify-center gap-1.5 px-3 py-4">
      <button type="button" className={`${base} ${idle} disabled:pointer-events-none disabled:opacity-40`} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Previous</span>
      </button>
      {items.map((item, index) => item === "gap" ? (
        <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">…</span>
      ) : (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          data-near={Math.abs(item - page) <= 1}
          aria-current={item === page ? "page" : undefined}
          className={`${base} min-w-8 sm:min-w-9 ${item === page ? "border-primary bg-primary text-primary-foreground" : idle}`}
        >
          {item}
        </button>
      ))}
      <button type="button" className={`${base} ${idle} disabled:pointer-events-none disabled:opacity-40`} onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Next page">
        <span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: string | number }) {
  return <div className="min-w-0 break-words rounded-xl border bg-card p-3 sm:p-5"><Icon className="mb-4 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{label}</p><p className={typeof value === "string" ? "mt-1 text-sm font-semibold sm:text-base" : "mt-1 text-2xl font-semibold"}>{value}</p></div>;
}

export function AnalyticsDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState<VisitDetail | null>(null);
  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = async () => {
      const response = await adminFetch(`/api/admin/analytics/${id}`, { cache: "no-store" });
      if (active && response.ok) setVisit(await response.json());
    };
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [id]);
  if (!visit) return <AnalyticsSkeleton detail />;
  const pages = [...(visit.pageViews ?? [])].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  const latest = pages.reduce((last, page) =>
    !last || Date.parse(page.lastSeenAt) >= Date.parse(last.lastSeenAt) ? page : last,
    undefined as VisitDetail["pageViews"][number] | undefined);
  const total = pages.reduce((sum, page) => sum + (page.durationSeconds || 0), 0);
  const sameNetwork = visit.organization?.trim().toLowerCase() === visit.isp?.trim().toLowerCase();
  const sameDay = day(visit.firstSeenAt) === day(visit.lastSeenAt);
  const location = [visit.city, countryName(visit.country)].filter(Boolean).join(", ");
  return (
    <div className="mx-auto w-full max-w-[860px] pb-8 text-sm [overflow-wrap:anywhere]">
      <button type="button" onClick={() => navigate("/admin/analytics")}
        className="mb-4 flex items-center gap-2 py-1 text-muted-foreground hover:text-foreground">
        <ArrowLeft size={15} /> Back to analytics
      </button>
      <article className="rounded-xl border bg-card px-4 sm:px-7">
        <header className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Visit details</h2>
            <p className="mt-1 text-muted-foreground tabular-nums">
              {date(visit.firstSeenAt)} – {sameDay ? clock(visit.lastSeenAt) : date(visit.lastSeenAt)}
            </p>
          </div>
          <div className="text-muted-foreground">
            Active time <strong className="ml-1 font-semibold text-foreground">{duration(total)}</strong>
          </div>
        </header>
        <section className="border-t py-5">
          <h3 className="mb-3 font-semibold">Pages visited</h3>
          <div className="overflow-x-auto" role="region" aria-label="Page activity" tabIndex={0}>
            <table className="w-full min-w-[480px] text-left text-sm tabular-nums" aria-label="Pages visited">
              <thead className="text-xs text-muted-foreground">
                <tr>{["Page", "Active time", "Started", "Last active"].map(label =>
                  <th key={label} scope="col" className="pb-2 pr-3 font-medium">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y border-t">
                {pages.map(page => (
                  <tr key={page.path}>
                    <td className="max-w-[260px] py-3 pr-3">
                      <span className="font-medium">{labelFor(page.path)}</span>
                      {latest === page && pages.length > 1 && <span className="ml-2 text-xs font-medium text-primary">Last</span>}
                      {labelFor(page.path) !== page.path && <div className="text-xs text-muted-foreground">{page.path}</div>}
                    </td>
                    <td className="whitespace-nowrap pr-3 font-semibold">{duration(page.durationSeconds)}</td>
                    {[page.startedAt, page.lastSeenAt].map((stamp, i) =>
                      <td key={i} className="whitespace-nowrap py-3 pr-3 text-muted-foreground">
                        {clock(stamp)}<div className="text-xs">{day(stamp)}</div>
                      </td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!pages.length && <p className="py-3 text-muted-foreground">No pages recorded.</p>}
          {!!visit.sections?.length && <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Sections reached · {visit.sections.map(labelFor).join(", ")}
          </p>}
        </section>
        <section className="border-t py-5">
          <h3 className="mb-3 font-semibold">Visitor details</h3>
          <dl className="grid gap-y-3">
            {visit.returning != null && <Info label="Visitor" value={visit.returning ? "Returning" : "New"} />}
            <Info label="Location" value={location} />
            {visit.isLocalhost && <Info label="Source" value="Localhost" />}
            <Info label="IP address" value={visit.ip} />
            <Info label="Device" value={[visit.device, visit.os, visit.browser].filter(Boolean).join(" · ")} />
            {visit.organization && <Info label="Network" value={visit.organization} />}
            {visit.isp && !sameNetwork && <Info label="ISP" value={visit.isp} />}
            <Info label="Referrer" value={visit.referrer || "Direct visit"} />
          </dl>
        </section>
        {visit.userAgent && <details className="border-t py-4 text-xs text-muted-foreground">
          <summary className="cursor-pointer hover:text-foreground">Technical details</summary>
          <p className="mt-2 leading-5">{visit.userAgent}</p>
        </details>}
      </article>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="grid grid-cols-[min(34%,150px)_minmax(0,1fr)] gap-3">
    <dt className="text-muted-foreground">{label}</dt>
    <dd>{value || "Unknown"}</dd>
  </div>;
}
