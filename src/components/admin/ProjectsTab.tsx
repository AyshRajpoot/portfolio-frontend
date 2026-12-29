import { projectText } from "@/lib/portfolioDisplay";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { ProjectData, SiteData } from "@/lib/types";
import { Pencil, Plus, Trash2, ArrowUp, ArrowDown, Upload, ExternalLink, Loader2, Check } from "lucide-react";
import { Field, IconInput, ImageUrlField, ListEditor } from "./parts";
import { SectionVisibilityToggle } from "./SectionVisibilityToggle";

interface Props {
  config: SiteData;
  projects: ProjectData[];
  reload: () => Promise<void>;
}

const EMPTY: Omit<ProjectData, "id" | "order"> = {
  divider: "", badge: "", badgeIcon: "fa-solid fa-star", icon: "fa-solid fa-star",
  title: "", subtitle: "", description: "", links: [], tags: [], images: [],
};

const required = (value: string, label: string) => (value.trim() ? null : `${label} is required`);
const firstError = (...errors: (string | null)[]) => errors.find(Boolean) ?? null;
const IMAGE_URL_RE = /^(https?:\/\/|\/|data:image\/)/i;

export function ProjectsTab({ config, projects, reload }: Props) {
  const { toast } = useToast();
  const [head, setHead] = useState(config.projectsHead);
  const [savingHead, setSavingHead] = useState(false);
  const [editing, setEditing] = useState<null | "new" | ProjectData>(null);
  const [form, setForm] = useState<typeof EMPTY>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [visibilityOverrides, setVisibilityOverrides] = useState<Record<string, boolean>>({});

  const setF = (patch: Partial<typeof EMPTY>) => setForm((v) => ({ ...v, ...patch }));

  const uploadProjectImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadingImages(true);
    const uploaded: { url: string; caption: string }[] = [];
    try {
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/admin/media", { method: "POST", body });
        const result = await response.json();
        if (!response.ok || !result.url) throw new Error(result.error || "Image upload failed");
        uploaded.push({ url: result.url, caption: "" });
      }
      setForm((v) => ({ ...v, images: [...v.images, ...uploaded] }));
      toast({ title: `${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded`, description: "Images were uploaded to Cloudinary and added in selection order." });
    } catch (e) {
      toast({ title: "Image upload failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setUploadingImages(false);
  };

  const openNew = () => {
    setForm({ ...EMPTY });
    setEditing("new");
  };
  const openEdit = (p: ProjectData) => {
    const { id: _id, order: _order, visible: _visible, ...rest } = p;
    setForm({ ...EMPTY, ...rest, description: projectText(rest.description) });
    setEditing(p);
  };

  const duplicateHref = (() => {
    const seen = new Set<string>();
    for (const link of form.links) {
      const key = link.href.trim().replace(/\/+$/, "").toLowerCase();
      if (!key) continue;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  })();

  const saveProject = async () => {
    const error = firstError(
      required(form.title, "Project title"),
      required(form.description, "Project description"),
      form.tags.some((t) => !t.label.trim()) ? "Every tag needs a label" : null,
      form.links.some((l) => !l.label.trim() || !l.href.trim()) ? "Every link needs a label and URL" : null,
      duplicateHref ? "Each link must point to a unique URL" : null,
      form.images.some((img) => !img.url.trim()) ? "Every screenshot needs a valid image URL" : null,
      form.images.some((img) => img.url.trim() && !IMAGE_URL_RE.test(img.url.trim())) ? "Screenshot URLs must start with http(s)://" : null,
    );
    if (error) {
      toast({ title: "Check the form", description: error, variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const isNew = editing === "new";
      const payload = {
        ...form,
        title: form.title.trim(),
        divider: form.divider.trim(),
        badge: form.badge.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        links: form.links.map((l) => ({ ...l, label: l.label.trim(), href: l.href.trim(), icon: l.icon.trim() || "fa-solid fa-arrow-up-right-from-square" })),
        tags: form.tags.map((t) => ({ ...t, label: t.label.trim(), icon: t.icon.trim() || "fa-solid fa-code" })),
        images: form.images.map((img) => ({ url: img.url.trim(), caption: img.caption.trim() })),
      };
      const res = await fetch(isNew ? "/api/admin/projects" : `/api/admin/projects/${(editing as ProjectData).id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      toast({ title: isNew ? "Project added" : "Project updated" });
      setEditing(null);
      await reload();
    } catch (e) {
      toast({ title: "Save failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setBusy(false);
  };

  const remove = async (p: ProjectData) => {
    if (!confirm(`Delete "${p.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/projects/${p.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast({ title: "Project deleted" });
      await reload();
    } catch (e) {
      toast({ title: "Delete failed", description: String(e), variant: "destructive" });
    }
  };

  const [order, setOrder] = useState<string[] | null>(null);
  const [feedback, setFeedback] = useState<{ id: string; saving: boolean } | null>(null);
  const pending = useRef<string[] | null>(null);
  const saving = useRef(false);
  const confirmed = useRef<string[]>([]);
  const byId = new Map(projects.map(project => [project.id, project]));
  const visibleProjects = order && order.length === projects.length && order.every(id => byId.has(id))
    ? order.map(id => byId.get(id)!)
    : projects;

  const move = async (p: ProjectData, dir: -1 | 1) => {
    const ids = visibleProjects.map(project => project.id);
    const i = ids.indexOf(p.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    if (!saving.current) confirmed.current = [...ids];
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setOrder(ids);
    setFeedback({ id: p.id, saving: true });
    pending.current = ids;
    if (saving.current) return;

    // Serialize saves so a slow response cannot overwrite a newer position.
    saving.current = true;
    try {
      while (pending.current) {
        const next = pending.current;
        pending.current = null;
        const response = await fetch("/api/admin/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "projects", ids: next }),
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error("Reorder failed");
        confirmed.current = next;
      }
      const completed = confirmed.current;
      setFeedback(current => current && { ...current, saving: false });
      window.setTimeout(() => {
        if (confirmed.current === completed && !saving.current) setFeedback(null);
      }, 1800);
    } catch {
      pending.current = null;
      setOrder(confirmed.current);
      setFeedback(null);
      toast({ title: "Could not save project order", variant: "destructive" });
    } finally {
      saving.current = false;
    }
    const saved = confirmed.current;
    await reload();
    if (!saving.current && confirmed.current === saved) setOrder(null);
  };

  const toggleProject = async (project: ProjectData, visible: boolean) => {
    const previous = visibilityOverrides[project.id] ?? project.visible !== false;
    setVisibilityOverrides((current) => ({ ...current, [project.id]: visible }));
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Visibility update failed");
      toast({ title: `${project.title} ${visible ? "enabled" : "hidden"}` });
    } catch (e) {
      setVisibilityOverrides((current) => ({ ...current, [project.id]: previous }));
      toast({ title: "Visibility update failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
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
        body: JSON.stringify({ projectsHead: head }),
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio editor</p>
          <h2 className="text-2xl font-semibold tracking-tight">Projects</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="admin-live-pill"><span /> Live editing</span>
          <SectionVisibilityToggle section="projects" label="Projects" />
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Projects</h2>
          <Button onClick={openNew} size="sm"><Plus className="mr-1 h-4 w-4" /> New Project</Button>
        </div>

        <Field label="Section Heading (displayed above Projects)" required className="mb-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input value={head.label} onChange={(e) => setHead({ ...head, label: e.target.value })} placeholder="Label" />
            <Input required value={head.title} onChange={(e) => setHead({ ...head, title: e.target.value })} placeholder="Title part 1" />
            <Input value={head.titleHighlight} onChange={(e) => setHead({ ...head, titleHighlight: e.target.value })} placeholder="Highlight" />
          </div>
          <Input className="mt-3" value={head.description} onChange={(e) => setHead({ ...head, description: e.target.value })} placeholder="Description (optional)" />
        </Field>
        <Button variant="outline" size="sm" onClick={saveHead} disabled={savingHead}>
          {savingHead ? "Saving..." : "Save Heading"}
        </Button>
      </div>

      <div className="space-y-2">
        {visibleProjects.map((project, i) => {
          const p = { ...project, title: projectText(project.title).replace(/\bMoble\b/i, "Mobile") };
          const preview = (p.images || []).find((img) => img && img.url && IMAGE_URL_RE.test(img.url.trim()));
          const tags = (p.tags || []).filter((t) => t && t.label && t.label.trim());
          const links = (p.links || []).filter((l) => l && l.href && l.label);
          return (
            <div key={p.id} className={"rounded-xl border bg-card p-3 transition-colors " + (feedback?.id === p.id ? "border-primary ring-1 ring-primary/40" : "")}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                  {preview ? (
                    <img src={preview.url} alt="" className="h-full w-full object-contain" loading="lazy" />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                      <i className={p.badgeIcon || p.icon || "fa-solid fa-star"}></i>
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1 basis-44">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <p className="break-words text-sm font-medium uppercase">{p.title}</p>
                    {feedback?.id === p.id && (
                      <span role="status" className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                        {feedback.saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                        #{i + 1} · {feedback.saving ? "Saving…" : "Saved"}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{p.badge || p.subtitle || p.divider}</p>
                  <p className="text-[11px] text-muted-foreground">{p.images.length} images · {tags.length} tags · {links.length} link{links.length === 1 ? "" : "s"}</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-lg border px-2 py-1.5">
                    <span className="text-xs font-medium">{(visibilityOverrides[p.id] ?? p.visible !== false) ? "On" : "Off"}</span>
                    <Switch checked={visibilityOverrides[p.id] ?? p.visible !== false} onCheckedChange={(checked) => toggleProject(p, checked)} aria-label={`Show ${p.title}`} />
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8 active:scale-90 active:bg-primary/20" onClick={() => move(p, -1)} disabled={i === 0} aria-label="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 active:scale-90 active:bg-primary/20" onClick={() => move(p, 1)} disabled={i === projects.length - 1} aria-label="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(p)} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => remove(p)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              {(tags.length > 0 || links.length > 0) && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                  {tags.map((tag, ti) => (
                    <span key={tag.label + ti} className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2 py-0.5 text-[11px] font-medium">
                      {tag.icon && <i className={`${tag.icon} text-[10px] text-primary`} aria-hidden="true"></i>}
                      {tag.label}
                    </span>
                  ))}
                  {links[0]?.href && (
                    <a
                      href={links[0].href}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition hover:border-primary hover:bg-accent hover:text-primary"
                      title={`Open ${p.title} live website`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {links[0].label || "View Live Site"}
                    </a>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {projects.length === 0 && (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No projects yet — add one with &quot;New Project&quot;
          </p>
        )}
      </div>

      {/* EDIT DIALOG */}
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="!w-[min(94vw,960px)] !max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-7">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "New Project" : "Edit Project"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" hint="Portfolio headings appear in uppercase." required>
                <Input required value={form.title} onChange={(e) => setF({ title: e.target.value })} placeholder="Project — Title" />
              </Field>
              <Field label="Divider Label (line above the project)" hint="Leave empty to hide the divider">
                <Input value={form.divider} onChange={(e) => setF({ divider: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Subtitle">
                <Input value={form.subtitle} onChange={(e) => setF({ subtitle: e.target.value })} placeholder="Tech · Stack" />
              </Field>
              <Field label="Badge (small colored label)">
                <Input value={form.badge} onChange={(e) => setF({ badge: e.target.value })} placeholder="Featured Project" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Admin thumbnail icon" hint="Used in this list when a screenshot is unavailable.">
                <IconInput value={form.badgeIcon} onChange={(v) => setF({ badgeIcon: v })} />
              </Field>
              <Field label="Fallback Icon" hint="Shown when a project has no screenshots">
                <IconInput value={form.icon} onChange={(v) => setF({ icon: v })} />
              </Field>
            </div>
            <Field label="Description" required hint="The card previews the opening sentences. The detail page shows the full text. Use **text** for bold.">
              <Textarea required value={form.description} onChange={(e) => setF({ description: e.target.value })} className="min-h-28" />
            </Field>

            <Field label="Links (one button per link)" hint="Each unique URL becomes a separate button on the project card. Duplicate URLs are not allowed.">
              <ListEditor
                items={form.links}
                onChange={(links) => setF({ links })}
                create={() => ({ label: "Visit Website", href: "https://", icon: "fa-solid fa-arrow-up-right-from-square" })}
                addLabel="Add Link"
                render={(item, update) => (
                  <div className="space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label" />
                      <Input required value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="https://..." className="font-mono text-xs" />
                    </div>
                    <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                  </div>
                )}
              />
              {duplicateHref && (
                <p className="mt-2 text-xs font-medium text-destructive">Two or more buttons use the same URL. Change or remove the duplicate.</p>
              )}
            </Field>

            <Field label="Tech Tags" hint="Shown as floating labels beside the laptop on desktop and as wrapped chips on mobile.">
              <ListEditor
                items={form.tags}
                onChange={(tags) => setF({ tags })}
                create={() => ({ icon: "fa-solid fa-code", label: "Tech" })}
                addLabel="Add Tag"
                grid
                render={(item, update) => (
                  <div className="space-y-2">
                    <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Node.js" />
                    <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                  </div>
                )}
              />
            </Field>

            <Field label="Project Screenshots" hint="Use the arrows to set the order. Screens rotate every 3 seconds. Visitors can click any screenshot to enlarge it.">
              <label className="mb-3 block">
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { uploadProjectImages(e.target.files); e.target.value = ""; }} />
                <span className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed text-sm font-medium text-muted-foreground transition hover:border-primary hover:bg-accent">
                  <Upload className="h-4 w-4" /> {uploadingImages ? "Uploading to Cloudinary..." : "Choose multiple images"}
                </span>
              </label>
              <ListEditor
                items={form.images}
                onChange={(images) => setF({ images })}
                create={() => ({ url: "", caption: "" })}
                addLabel="Add Image"
                render={(item, update) => (
                  <div className="space-y-2">
                    <ImageUrlField label="" value={item.url} onChange={(v) => update({ ...item, url: v })} />
                    <Input value={item.caption} onChange={(e) => update({ ...item, caption: e.target.value })} placeholder="Caption (text below the slide)" />
                  </div>
                )}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={saveProject} disabled={busy}>{busy ? "Saving..." : "Save Project"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
