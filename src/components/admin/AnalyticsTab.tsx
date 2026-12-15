import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, Clock3, Download, Eye, Globe2, MonitorSmartphone, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminFetch } from "@/lib/adminApi";

interface Visit {
  id: string; sessionId: string; ip: string; country: string; city: string;
  device: string; browser: string; os: string; referrer: string;
  firstSeenAt: string; lastSeenAt: string; pages: number; durationSeconds: number;
}
interface VisitDetail extends Omit<Visit, "pages" | "durationSeconds"> {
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
    hour: "2-digit", minute: "2-digit", hour12: true,
  })
  : "—";

export function AnalyticsTab() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [country, setCountry] = useState("all");
  const [device, setDevice] = useState("all");
  const load = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ limit: "100" });
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      if (country !== "all") query.set("country", country);
      if (device !== "all") query.set("device", device);
      const response = await adminFetch(`/api/admin/analytics?${query}`, { cache: "no-store" });
      if (response.ok) setVisits(await response.json());
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [from, to, country, device]);
  const stats = useMemo(() => ({
    visits: visits.length,
    countries: new Set(visits.map((v) => v.country).filter((v) => v !== "Unknown")).size,
    pages: visits.reduce((sum, v) => sum + v.pages, 0),
    time: visits.reduce((sum, v) => sum + v.durationSeconds, 0),
  }), [visits]);
  const exportCsv = () => {
    const headers = ["IP", "Country", "City", "Device", "Browser", "OS", "Pages", "Time (seconds)", "First seen", "Last seen", "Referrer"];
    const rows = visits.map((v) => [v.ip, v.country, v.city, v.device, v.browser, v.os, v.pages, v.durationSeconds, v.firstSeenAt, v.lastSeenAt, v.referrer]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `visitor-analytics-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url);
  };
  const deleteVisit = async (id: string) => {
    if (!window.confirm("Delete this visitor record permanently?")) return;
    const response = await adminFetch(`/api/admin/analytics/${id}`, { method: "DELETE" });
    if (response.ok) setVisits((current) => current.filter((visit) => visit.id !== id));
  };
  const deleteAll = async () => {
    if (!visits.length || !window.confirm("Delete all visitor analytics permanently?")) return;
    const response = await adminFetch("/api/admin/analytics", { method: "DELETE" });
    if (response.ok) setVisits([]);
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio insights</p><h2 className="text-2xl font-semibold tracking-tight">Visitor Analytics</h2><p className="mt-1 text-sm text-muted-foreground">See who visited, what they viewed, and how long they stayed.</p></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={exportCsv} disabled={!visits.length}><Download className="mr-2 h-4 w-4" />Export CSV</Button><Button variant="outline" size="sm" onClick={deleteAll} disabled={!visits.length}><Trash2 className="mr-2 h-4 w-4" />Delete all</Button><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button></div>
      </div>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <label className="text-xs font-medium">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm" /></label>
        <label className="text-xs font-medium">Country<select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All countries</option>{Array.from(new Set(visits.map((v) => v.country))).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label className="text-xs font-medium">Device<select value={device} onChange={(e) => setDevice(e.target.value)} className="mt-1 block h-9 rounded-lg border bg-background px-2 text-sm"><option value="all">All devices</option><option>Desktop</option><option>Mobile</option><option>Tablet</option></select></label>
        <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); setCountry("all"); setDevice("all"); }}>Clear filters</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Eye} label="Total visits" value={stats.visits} />
        <Stat icon={Globe2} label="Countries" value={stats.countries} />
        <Stat icon={BarChart3} label="Pages viewed" value={stats.pages} />
        <Stat icon={Clock3} label="Tracked time" value={duration(stats.time)} />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b px-5 py-4"><h3 className="font-semibold">Recent visitors</h3><p className="mt-1 text-xs text-muted-foreground">Location is available when your hosting proxy provides it.</p></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="px-5 py-3">Device IP</th><th className="px-5 py-3">Location</th><th className="px-5 py-3">Device</th><th className="px-5 py-3">Viewed</th><th className="px-5 py-3">Last visit</th><th className="px-5 py-3">Action</th></tr></thead>
            <tbody>{visits.map((visit) => <tr key={visit.id} className="border-t">
              <td className="px-5 py-4"><div className="font-medium">{visit.ip || "Unknown IP"}</div><div className="text-xs text-muted-foreground">{visit.browser} · {visit.os}</div></td>
              <td className="px-5 py-4"><div>{visit.city}</div><div className="text-xs text-muted-foreground">{visit.country}</div></td>
              <td className="px-5 py-4"><span className="inline-flex items-center gap-2"><MonitorSmartphone className="h-4 w-4 text-muted-foreground" />{visit.device}</span></td>
              <td className="px-5 py-4">{visit.pages} pages · {duration(visit.durationSeconds)}</td>
              <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">{date(visit.lastSeenAt)}</td>
              <td className="px-5 py-4"><div className="flex gap-2"><Button asChild variant="outline" size="sm"><Link to={`/admin/analytics/${visit.id}`}><Eye className="mr-2 h-4 w-4" />View</Link></Button><Button variant="ghost" size="icon" onClick={() => void deleteVisit(visit.id)} aria-label="Delete visitor"><Trash2 className="h-4 w-4" /></Button></div></td>
            </tr>)}</tbody>
          </table>
          {!loading && visits.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">No visitors tracked yet.</p>}
          {loading && <p className="p-10 text-center text-sm text-muted-foreground">Loading analytics…</p>}
        </div>
      </div>
    </div>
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
  if (!visit) return <div className="p-10 text-center text-sm text-muted-foreground">Loading visitor details…</div>;
  return <div className="mx-auto w-full max-w-[1100px] space-y-6">
    <Button variant="ghost" onClick={() => navigate("/admin/analytics")}><ArrowLeft className="mr-2 h-4 w-4" />Back to analytics</Button>
    <div className="admin-page-heading"><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Visitor detail</p><h2 className="text-2xl font-semibold">Visit from {visit.city}, {visit.country}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><Info label="First seen" value={date(visit.firstSeenAt)} /><Info label="Last seen" value={date(visit.lastSeenAt)} /></div></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Info label="IP address" value={visit.ip || "Unknown"} /><Info label="Device" value={`${visit.device} · ${visit.os}`} /><Info label="Browser" value={visit.browser} /><Info label="Referrer" value={visit.referrer || "Direct visit"} />
    </div>
    <div className="rounded-xl border bg-card p-5"><h3 className="mb-4 font-semibold">Pages visited</h3><div className="divide-y">{visit.pageViews.map((page, index) => <div key={`${page.path}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0"><div><p className="font-medium">{page.title || page.path}</p><p className="text-xs text-muted-foreground">{page.path} · {date(page.startedAt)}</p></div><span className="text-sm text-muted-foreground">{duration(page.durationSeconds)}</span></div>)}</div></div>
    <div className="rounded-xl border bg-card p-5"><h3 className="mb-3 font-semibold">Technical information</h3><p className="break-words text-sm text-muted-foreground">{visit.userAgent || "User-agent unavailable"}</p></div>
  </div>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border bg-card p-4"><p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 break-words text-sm font-medium">{value}</p></div>;
}
