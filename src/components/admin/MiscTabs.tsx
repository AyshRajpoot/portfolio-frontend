import { adminFetch } from "@/lib/adminApi";
import { SkillOrbit } from "@/components/portfolio/SkillOrbit";
import { getShellTokens } from "@/lib/adminTheme";
 

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { SiteData, SkillData, ProjectData } from "@/lib/types";
import { Pencil, Plus, Trash2, ArrowUp, ArrowDown, Upload, FileText, KeyRound, ArrowRight, Eye, EyeOff, Palette, LayoutDashboard } from "lucide-react";
import { TabShell, Field, IconInput, ListEditor, CopyButton } from "./parts";
import { SectionVisibilityToggle } from "./SectionVisibilityToggle";
import { AdminPageSkeleton } from "@/components/ui/skeletons";

const required = (value: string, label: string) => (value.trim() ? null : `${label} is required`);
const firstError = (...errors: (string | null)[]) => errors.find(Boolean) ?? null;

// ═══ SKILLS ═══

interface SkillProps {
  config: SiteData;
  skills: SkillData[];
  reload: () => Promise<void>;
}

export function SkillsTab({ config, skills, reload }: SkillProps) {
  const { toast } = useToast();
  const [head, setHead] = useState(config.skillsHead);
  const [moving, setMoving] = useState(false);
  const [savingHead, setSavingHead] = useState(false);
  const [editing, setEditing] = useState<null | "new" | SkillData>(null);
  const [form, setForm] = useState<{ icon: string; title: string; tags: { icon: string; label: string }[] }>({ icon: "fa-solid fa-code", title: "", tags: [] });
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setForm({ icon: "fa-solid fa-code", title: "", tags: [] });
    setEditing("new");
  };
  const openEdit = (s: SkillData) => {
    setForm({ icon: s.icon, title: s.title, tags: s.tags });
    setEditing(s);
  };

  const save = async () => {
    const error = firstError(
      required(form.title, "Category title"),
      form.title.trim().length > 32 ? "Keep the tab title within 32 characters" : null,
      form.tags.length === 0 ? "Add at least one skill tag" : null,
      form.tags.some((t) => !t.label.trim()) ? "Every skill needs a label" : null,
    );
    if (error) {
      toast({ title: "Required field missing", description: error, variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const isNew = editing === "new";
      const res = await fetch(isNew ? "/api/admin/skills" : `/api/admin/skills/${(editing as SkillData).id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Save failed");
      toast({ title: isNew ? "Skill category added" : "Skill category updated" });
      setEditing(null);
      await reload();
    } catch (e) {
      toast({ title: "Save failed", description: String(e), variant: "destructive" });
    }
    setBusy(false);
  };

  const remove = async (s: SkillData) => {
    if (!confirm(`Delete "${s.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/skills/${s.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast({ title: "Skill category deleted" });
      await reload();
    } catch (e) {
      toast({ title: "Delete failed", description: String(e), variant: "destructive" });
    }
  };

  const move = async (s: SkillData, dir: -1 | 1) => {
    const idx = skills.findIndex((x) => x.id === s.id);
    const j = idx + dir;
    if (j < 0 || j >= skills.length) return;
    const ids = skills.map((x) => x.id);
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    try {
      setMoving(true);
      const result = await fetch("/api/admin/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "skills", ids }),
      });
      if (!result.ok) throw Error();
      await reload();
    } catch {
      toast({ title: "Reorder failed", variant: "destructive" });
    } finally { setMoving(false); }
  };

  const saveHead = async () => {
    if (!head.title.trim()) {
      toast({ title: "Required field missing", description: "Section title is required", variant: "destructive" });
      return;
    }
    setSavingHead(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillsHead: head }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      await reload();
      toast({ title: "Section heading saved" });
    } catch (e) {
      toast({ title: "Save failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setSavingHead(false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio editor</p><h2 className="text-2xl font-semibold tracking-tight">Skills</h2></div>
        <div className="flex items-center gap-2"><span className="admin-live-pill"><span /> Live editing</span><SectionVisibilityToggle section="skills" label="Skills" /></div>
      </div>
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Skills</h2>
          <Button onClick={openNew} size="sm"><Plus className="mr-1 h-4 w-4" /> New Category</Button>
        </div>
        <Field label="Section Heading (displayed above Skills)" required className="mb-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input value={head.label} onChange={(e) => setHead({ ...head, label: e.target.value })} placeholder="Label" />
            <Input required value={head.title} onChange={(e) => setHead({ ...head, title: e.target.value })} placeholder="Title part 1" />
            <Input value={head.titleHighlight} onChange={(e) => setHead({ ...head, titleHighlight: e.target.value })} placeholder="Highlight" />
          </div>
        </Field>
        <Button variant="outline" size="sm" onClick={saveHead} disabled={savingHead}>
          {savingHead ? "Saving..." : "Save Heading"}
        </Button>
      </div>

      {skills.length > 0 && <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h3 className="font-semibold">Skills preview</h3>
        <p className="mb-4 text-sm text-muted-foreground">The first category opens by default. Use the arrows below to change the tab order.</p>
        <div style={{
          "--bg": "var(--background)", "--txt":"var(--foreground)", "--acc":config.theme.acc,
          "--accent-text":"var(--foreground)", "--on-acc":getShellTokens([config.theme.acc]).fg,
          "--brd":"var(--border)", "--card-radius":"12px","--fh":"var(--admin-font-heading),sans-serif","--fb":"var(--admin-font-body),sans-serif"
        } as React.CSSProperties}>
          <SkillOrbit skills={skills} animate={config.theme.animations} />
        </div>
      </div>}
      <div className="space-y-2">
        {skills.map((s, i) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <i className={s.icon || "fa-solid fa-code"}></i>
            </span>
            <div className="min-w-[9rem] flex-1">
              <p className="break-words text-sm font-medium">{i+1}. {s.title} ({s.tags.length})</p>
              <p className="break-words text-xs text-muted-foreground">{s.tags.map((t) => t.label).join(", ") || "No tags"}</p>
            </div>
            <div className="ml-auto flex shrink-0 gap-1">
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => move(s, -1)} disabled={moving || i === 0} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => move(s, 1)} disabled={moving || i === skills.length - 1} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(s)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => remove(s)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
        {skills.length === 0 && (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No skill categories yet — add one with &quot;New Category&quot;
          </p>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader><DialogTitle>{editing === "new" ? "New Skill Category" : "Edit Skill Category"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
              <Field label="Icon"><IconInput value={form.icon} onChange={(v) => setForm({ ...form, icon: v })} /></Field>
              <Field label="Category Title" required>
                <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Backend" />
              </Field>
            </div>
            <Field label="Skill Tags" required hint="Use short labels. Move tags with the arrows to set their order around the circle.">
              <ListEditor
                items={form.tags}
                onChange={(tags) => setForm({ ...form, tags })}
                 create={() => ({ icon: "fa-solid fa-code", label: "Skill" })}
                addLabel="Add Tag"
                render={(item, update) => (
                  <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
                    <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                    <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Node.js" />
                  </div>
                )}
              />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={save} disabled={busy}>{busy ? "Saving..." : "Save Category"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ═══ MEDIA LIBRARY ═══

interface MediaProps {
  config: SiteData;
  reload: () => Promise<void>;
}

export function MediaTab({ config: _config, reload: _reload }: MediaProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<(MediaRow & { url: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media", { cache: "no-store" });
      const j = await res.json();
      setItems(j.items || []);
    } catch { /* ignore */ }
    setLoading(false);
  };
  useEffect(() => {
    load();
     
  }, []);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      try {
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Upload failed");
      } catch (e) {
        toast({ title: "Upload failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
      }
    }
    setUploading(false);
    load();
    toast({ title: "Images uploaded to Cloudinary", description: "The Cloudinary URLs are now saved in the media database." });
  };

  const remove = async (m: { id: string; filename: string }) => {
    if (!confirm(`Delete "${m.filename}"?`)) return;
    try {
      await fetch(`/api/admin/media/${m.id}`, { method: "DELETE" });
      toast({ title: "Media deleted" });
      load();
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* MEDIA LIBRARY */}
      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-1 text-xl font-semibold">Media Library</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Upload images directly here. They are stored in Cloudinary and their URLs are saved automatically.
        </p>
        <label className="mb-4 block">
           <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          <span className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground hover:bg-accent">
             <Upload className="h-4 w-4" /> Upload images to Cloudinary (max 10MB each)
          </span>
        </label>
        {loading ? (
          <AdminPageSkeleton rows={3} cards={2} />
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No media yet</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((m) => (
              <div key={m.id} className="overflow-hidden rounded-lg border">
                {m.mimetype.startsWith("image/") ? (
                  <img src={m.url} alt={m.filename} className="h-28 w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-muted"><FileText className="h-8 w-8 text-muted-foreground" /></div>
                )}
                <div className="p-2">
                  <p className="truncate text-xs font-medium">{m.filename}</p>
                  <div className="mt-1 flex items-center gap-1">
                    <CopyButton text={m.url} />
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => remove(m)} aria-label="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface MediaRow {
  id: string; filename: string; mimetype: string; size: number;
}

// ═══ PASSWORD ═══

function PasswordField({
  value, onChange, autoComplete, label, required,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  label: string;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-label={label}
        required={required}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? `Hide ${label}` : `Show ${label}`}
        aria-pressed={show}
        className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function PasswordTab() {
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [setupPassword, setSetupPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const submit = async () => {
    const error = firstError(
      required(current, "Current password"),
      required(next, "New password"),
      required(confirm, "Confirm password"),
      next.length < 8 ? "New password must be at least 8 characters" : null,
      next !== confirm ? "New passwords do not match" : null,
    );
    if (error) {
      toast({ title: "Required field missing", description: error, variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      toast({ title: "Password changed" });
      setCurrent(""); setNext(""); setConfirm("");
    } catch (e) {
      toast({ title: "Change failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setBusy(false);
  };

  useEffect(() => {
    void fetch("/api/admin/2fa", { cache: "no-store" }).then((r) => r.ok ? r.json() : null)
      .then((j) => { if (j) setTwoFactorEnabled(!!j.enabled); }).catch(() => {});
  }, []);

  const beginTwoFactor = async () => {
    if (!setupPassword) {
      toast({ title: "Current password required", variant: "destructive" });
      return;
    }
    try {
      const res = await fetch("/api/admin/2fa/setup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: setupPassword }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Setup failed");
      setSetupSecret(j.secret);
      toast({ title: "Setup secret generated", description: "Add it to your authenticator app, then verify the code." });
    } catch (e) {
      toast({ title: "2FA setup failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
  };

  const enableTwoFactor = async () => {
    try {
      const res = await fetch("/api/admin/2fa/enable", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: setupCode }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Verification failed");
      setTwoFactorEnabled(true); setSetupSecret(""); setSetupPassword(""); setSetupCode("");
      toast({ title: "Two-factor authentication enabled" });
    } catch (e) {
      toast({ title: "2FA verification failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
  };

  const disableTwoFactor = async () => {
    try {
      const res = await fetch("/api/admin/2fa/disable", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: current, code: disableCode }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Disable failed");
      setTwoFactorEnabled(false); setDisableCode("");
      toast({ title: "Two-factor authentication disabled" });
    } catch (e) {
      toast({ title: "Could not disable 2FA", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
  };

  return (
    <TabShell title="Password" description="Change the admin panel password" onSave={submit} saving={busy}>
      <Field label="Current Password" required>
        <PasswordField
          label="Current Password"
          value={current}
          onChange={setCurrent}
          autoComplete="new-password"
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New Password" hint="At least 8 characters" required>
          <PasswordField
            label="New Password"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Confirm New Password" required>
          <PasswordField
            label="Confirm New Password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            required
          />
        </Field>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <KeyRound className="h-3 w-3" /> Existing sessions will be signed out after the password is changed.
      </p>
      <div className="mt-6 space-y-4 rounded-xl border p-4">
        <div><h3 className="font-semibold">Two-factor authentication</h3><p className="mt-1 text-xs text-muted-foreground">{twoFactorEnabled ? "Your account requires an authenticator code at login." : "Protect admin login with an authenticator app."}</p></div>
        {!twoFactorEnabled && !setupSecret && <div className="flex flex-wrap items-end gap-3"><Field label="Current password"><PasswordField label="Current password" value={setupPassword} onChange={setSetupPassword} autoComplete="current-password" /></Field><Button type="button" variant="outline" onClick={beginTwoFactor}>Start setup</Button></div>}
        {!twoFactorEnabled && setupSecret && <div className="space-y-3"><p className="text-xs text-muted-foreground">Add this secret to Google Authenticator, Microsoft Authenticator, or 1Password:</p><code className="block select-all break-all rounded-lg bg-muted p-3 text-sm">{setupSecret}</code><div className="flex flex-wrap items-end gap-3"><Field label="Authenticator code"><Input inputMode="numeric" maxLength={6} value={setupCode} onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></Field><Button type="button" onClick={enableTwoFactor}>Enable 2FA</Button></div></div>}
        {twoFactorEnabled && <div className="flex flex-wrap items-end gap-3"><Field label="Current password"><PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" /></Field><Field label="Authenticator code"><Input inputMode="numeric" maxLength={6} value={disableCode} onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /></Field><Button type="button" variant="outline" onClick={disableTwoFactor}>Disable 2FA</Button></div>}
      </div>
    </TabShell>
  );
}

// ═══ DASHBOARD ═══

function DashboardAnalytics({ open }: { open: () => void }) {
  const [stats, setStats] = useState<{ visits: number; pages: number; countries: number } | null>();
  useEffect(() => {
    const controller = new AbortController();
    adminFetch("/api/admin/analytics?page=1&pageSize=1", { signal: controller.signal, cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("Analytics unavailable");
        return response.json();
      })
      .then(({ total, summary }) => setStats({ visits: total, pages: summary.pages, countries: summary.countries }))
      .catch(() => { if (!controller.signal.aborted) setStats(null); });
    return () => controller.abort();
  }, []);
  return (
    <section className="rounded-xl border bg-card p-4" aria-label="Visitor analytics">
      <button onClick={open} className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold">
        Visitor analytics <ArrowRight className="h-4 w-4 text-primary" />
      </button>
      {stats === null ? <p className="mt-3 text-sm text-muted-foreground">Analytics unavailable</p> :
        <dl className="mt-4 grid grid-cols-3 gap-2 text-xs text-muted-foreground" aria-busy={!stats}>
          {([["Visits", stats?.visits], ["Pages", stats?.pages], ["Countries", stats?.countries]] as const).map(([label, value]) =>
            <div key={label} className="min-w-0 break-words"><dt>{label}</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value?.toLocaleString() ?? "…"}</dd>
            </div>)}
        </dl>}
    </section>
  );
}

export function DashboardTab({
  config, projects, skills, go,
}: {
  config: SiteData; projects: ProjectData[]; skills: SkillData[];
  go: (tab: string) => void;
}) {
  const cards = [
    { label: "Projects", value: projects.length, tab: "projects", icon: FileText },
    { label: "Skill Categories", value: skills.length, tab: "skills", icon: LayoutDashboard },
    { label: "Hero Stats", value: config.hero.stats.length, tab: "hero", icon: Eye },
    { label: "Menu Links", value: config.navbar.links.length, tab: "navbar", icon: ArrowRight },
  ];
  const quick = [
    { label: "Appearance", tab: "settings", desc: "Colors, backgrounds, fonts and effects", icon: Palette },
    { label: "Hero Section", tab: "hero", desc: "Name, roles, stats and profile image", icon: Eye },
    { label: "Projects", tab: "projects", desc: "Add, edit, reorder or remove work", icon: FileText },
    { label: "CV Builder", tab: "cv", desc: "Edit every CV section and entry", icon: LayoutDashboard },
    { label: "Inbox — Messages", tab: "messages", desc: "Review contact form submissions", icon: FileText },
    { label: "Appearance & Mail", tab: "settings", desc: "Full colors, fonts and SMTP email", icon: Palette },
  ];
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <div className="relative z-10 max-w-xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace overview</p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Good to see you back.</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Manage your portfolio, CV and visual identity from one clean workspace. Saved changes go live automatically.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap max-sm:[&>*]:justify-center max-sm:[&>*]:gap-1 max-sm:[&>*]:px-1 max-sm:[&>*]:text-xs max-[310px]:[&_svg]:hidden">
            <button onClick={() => go("theme")} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-90">
              <Palette className="h-4 w-4" /> <span>Customize<span className="hidden sm:inline"> design</span></span>
            </button>
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium hover:bg-accent">
              <Eye className="h-4 w-4" /> <span>Preview<span className="hidden sm:inline"> portfolio</span></span>
            </a>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <button key={c.tab} onClick={() => go(c.tab)} className="group rounded-xl border bg-card p-4 text-left shadow-sm hover:-translate-y-0.5 hover:bg-accent">
            <c.icon className="mb-3 h-4 w-4 text-primary" />
            <p className="text-2xl font-bold tracking-tight">{c.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{c.label}</p>
          </button>
        ))}
      </div>
      <DashboardAnalytics open={() => go("analytics")} />
      <div>
        <div className="mb-3 flex items-end justify-between">
          <div><h3 className="text-base font-semibold">Quick actions</h3><p className="text-xs text-muted-foreground">Jump straight into any part of your site.</p></div>
          <span className="hidden text-xs text-muted-foreground sm:inline">15 management areas</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
        {quick.map((q) => (
          <button key={q.tab} onClick={() => go(q.tab)} className="group flex items-center gap-3 rounded-xl border bg-card p-4 text-left shadow-sm hover:border-primary/40 hover:bg-accent">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><q.icon className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><p className="text-sm font-medium">{q.label}</p><p className="mt-0.5 text-xs text-muted-foreground">{q.desc}</p></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
        </div>
      </div>
    </div>
  );
}
