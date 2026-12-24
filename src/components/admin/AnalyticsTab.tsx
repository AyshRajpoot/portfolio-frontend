import "./visits.css";
import { AnalyticsSkeleton } from "@/components/ui/skeletons";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, Clock3, Download, Eye, Globe2, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminFetch } from "@/lib/adminApi";

interface Visit {
  returning?: boolean; organization?: string; isp?: string;
  id: string; sessionId: string; ip: string; country: string; city: string;
  device: string; browser: string; os: string; referrer: string;
  firstSeenAt: string; lastSeenAt: string; pages: number; paths: string[]; sections?: string[]; durationSeconds: number;
}
interface VisitDetail extends Omit<Visit, "pages" | "paths" | "durationSeconds"> {
  userAgent: string;
  pageViews: { path: string; title: string; startedAt: string; lastSeenAt: string; durationSeconds: number }[];
}

const duration = (seconds: number) => {
  const mins = Math.floor((seconds || 0) / 60);
  const secs = Math.round((seconds || 0) % 60);
  return mins ? `${mins}m ${secs}s` : `${secs}s`;
};
const date = (value: string) => value
  ? new Date(value).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  })
  : "—";

const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl
  ? new Intl.DisplayNames(["en"], { type: "region" })
  : null;
const countryName = (value: string) => {
  if (!value) return "Unknown";
  if (!regionNames || value.length !== 2) return value;
  try { return regionNames.of(value.toUpperCase()) || value; } catch { return value; }
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Home", "/home": "Home", "/projects": "Projects", "/skills": "Skills",
  "/about": "About", "/contact": "Contact", "/cv": "CV", "/footer": "Footer",
};
const labelFor = (value: string) => PAGE_LABELS[value] || PAGE_LABELS[`/${value}`] || value;

function visitLabels(visit: Visit): string[] {
  return [...new Set([...(visit.paths || []), ...(visit.sections || [])].map(labelFor).filter(Boolean))];
}

function VisitBadge({ visit }: { visit: Pick<Visit, "returning"> }) {
  if (!visit.returning) return null;
  return <span className="inline-block rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">Returning visitor</span>;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const day = (value: string) => value ? dayFormat.format(new Date(value)) : "—";
const clock = (value: string) => value ? timeFormat.format(new Date(value)) : "—";

const fields = {
  "Start date": (v: Visit) => day(v.firstSeenAt),
  "Start time": (v: Visit) => clock(v.firstSeenAt),
  "Last active date": (v: Visit) => day(v.lastSeenAt),
  "Last active time": (v: Visit) => clock(v.lastSeenAt),
  "Duration": (v: Visit) => duration(v.durationSeconds),
  "Pages": (v: Visit) => v.pages,
  "Device": (v: Visit) => v.device,
  "Browser": (v: Visit) => v.browser,
  "OS": (v: Visit) => v.os,
  "Viewed": (v: Visit) => visitLabels(v).join(", "),
  "City": (v: Visit) => v.city,
  "Country": (v: Visit) => countryName(v.country),
  "Organization": (v: Visit) => v.organization,
  "ISP": (v: Visit) => v.isp,
};
type Field = keyof typeof fields;
const activity: Field[] = ["Pages", "Duration", "Start date", "Start time", "Last active date", "Last active time"];
const views = {
  Activity: activity,
  Device: ["Device", "Browser", "OS", "Viewed"],
  Network: ["City", "Country", "Organization", "ISP"],
  All: ["Device", "Browser", "OS", "Viewed", "City", "Country", "Organization", "ISP", ...activity],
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
  const load = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      if (country !== "all") query.set("country", country);
      if (device !== "all") query.set("device", device);
      const response = await adminFetch(`/api/admin/analytics?${query}`, { cache: "no-store" });
      if (response.ok) {
        const result = await response.json();
        setVisits(result.items || []);
        setTotal(result.total || 0);
        setCountries(result.countries || []);
        setSummary(result.summary || { countries: 0, pages: 0, time: 0 });
      }
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [from, to, country, device, page]);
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

  if (loading && !visits.length) return <AnalyticsSkeleton />;
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1380px] space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio insights</p><h2 className="text-2xl font-semibold tracking-tight">Visitor Analytics</h2><p className="mt-1 text-sm text-muted-foreground">See who visited, what they viewed, and how long they stayed.</p></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={exportCsv} disabled={!visits.length}><Download className="mr-2 h-4 w-4" />Export CSV</Button><Button variant="outline" size="sm" onClick={() => setDeleteTarget("all")} disabled={!total}><Trash2 className="mr-2 h-4 w-4" />Delete all</Button><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button></div>
      </div>
      <div className="flex flex-wrap items-end gap-3 [&_label]:max-w-full [&_select]:max-w-full rounded-xl border bg-card p-4">
        <label className="text-xs font-medium">From<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">To<input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">Country<select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All countries</option>{countries.map((value) => <option key={value} value={value}>{countryName(value)}</option>)}</select></label>
        <label className="text-xs font-medium">Device<select value={device} onChange={(e) => { setDevice(e.target.value); setPage(1); }} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All devices</option><option>Desktop</option><option>Mobile</option><option>Tablet</option></select></label>
        <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); setCountry("all"); setDevice("all"); setPage(1); }}>Clear filters</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Eye} label="Total visits" value={stats.visits} />
        <Stat icon={Globe2} label="Countries" value={stats.countries} />
        <Stat icon={BarChart3} label="Pages viewed" value={stats.pages} />
        <Stat icon={Clock3} label="Tracked time" value={duration(stats.time)} />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div>
            <h3 className="font-semibold">Recent visits</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {view === "Network" ? "The IP organization can be an ISP or VPN." : "Times shown in " + timeFormat.resolvedOptions().timeZone + " (24-hour clock)."}
            </p>
          </div>
          <div role="group" aria-label="Visit columns" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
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
              <tr>{["#", "IP address", ...columns, "Visitor", "Actions"].map(name => (
                <th key={name} scope="col">{name}</th>
              ))}</tr>
            </thead>
            <tbody>{visits.map((visit, index) => (
              <tr key={visit.id} className="cursor-pointer border-t transition-colors hover:bg-accent/40"
                onClick={() => navigate(`/admin/analytics/${visit.id}`)}>
                <td data-label="#" className="text-muted-foreground">{(page - 1) * PAGE_SIZE + index + 1}</td>
                <td data-label="IP address" className="font-semibold">{visit.ip || "—"}</td>
                {columns.map(name => {
                  const value = fields[name](visit);
                  return <td key={name} data-label={name}>{value === 0 ? 0 : value || "—"}</td>;
                })}
                <td data-label="Visitor">
                  <span className={visit.returning ? "rounded-full bg-primary/10 px-2 py-1 text-xs font-semibold text-primary" : "text-xs text-muted-foreground"}>
                    {visit.returning ? "Returning" : visit.returning === false ? "New" : "—"}
                  </span>
                </td>
                <td data-label="Actions" onClick={e => e.stopPropagation()}>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="View visit" title="View visit"
                      onClick={() => navigate(`/admin/analytics/${visit.id}`)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" aria-label="Delete visit" title="Delete visit"
                      onClick={() => setDeleteTarget(visit)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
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
    <nav aria-label="Visitor analytics pagination" className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-4">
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
  return <div className="rounded-xl border bg-card p-5"><Icon className="mb-4 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>;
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
  return <div className="mx-auto w-full max-w-[1100px] space-y-6 [overflow-wrap:anywhere]">
    <Button variant="ghost" onClick={() => navigate("/admin/analytics")}><ArrowLeft className="mr-2 h-4 w-4" />Back to analytics</Button>
    <div className="admin-page-heading"><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Visit detail</p><VisitBadge visit={visit} /><h2 className="text-2xl font-semibold">Visit from {visit.city}, {countryName(visit.country)}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Info label="Start date" value={day(visit.firstSeenAt)} /><Info label="Start time" value={clock(visit.firstSeenAt)} /><Info label="Last active date" value={day(visit.lastSeenAt)} /><Info label="Last active time" value={clock(visit.lastSeenAt)} /></div></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Info label="Network organization" value={visit.organization || "Unavailable"} />
      <Info label="ISP" value={visit.isp || "Unavailable"} />
      <Info label="IP address" value={visit.ip || "Unknown"} /><Info label="Device" value={`${visit.device} · ${visit.os}`} /><Info label="Browser" value={visit.browser} /><Info label="Referrer" value={visit.referrer || "Direct visit"} />
    </div>
    <div className="rounded-xl border bg-card p-5"><h3 className="mb-4 font-semibold">Pages visited</h3><div className="divide-y">{visit.pageViews.map((page, index) => <div key={`${page.path}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"><div><p className="font-medium">{labelFor(page.path)}</p><p className="text-xs text-muted-foreground">{page.path} · {date(page.startedAt)}</p></div><span className="text-sm text-muted-foreground">{duration(page.durationSeconds)}</span></div>)}</div></div>
    {(visit.sections?.length ?? 0) > 0 && <div className="rounded-xl border bg-card p-5"><h3 className="mb-3 font-semibold">Sections reached</h3><div className="flex flex-wrap gap-2">{visit.sections!.map((section) => <span key={section} className="rounded-full bg-muted px-3 py-1 text-xs">{labelFor(section)}</span>)}</div></div>}
    <div className="rounded-xl border bg-card p-5"><h3 className="mb-3 font-semibold">Technical information</h3><p className="break-words text-sm text-muted-foreground">{visit.userAgent || "User-agent unavailable"}</p></div>
  </div>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border bg-card p-4"><p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 break-words text-sm font-medium">{value}</p></div>;
}
