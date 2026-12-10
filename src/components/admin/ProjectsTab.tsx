 

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { ProjectData, SiteData } from "@/lib/types";
import { Pencil, Plus, Trash2, ArrowUp, ArrowDown, Upload, ExternalLink } from "lucide-react";
import { TabShell, Field, IconInput, ImageUrlField, ListEditor } from "./parts";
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
      setF({ images: [...form.images, ...uploaded] });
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
    const { id: _id, order: _order, ...rest } = p;
    setForm(rest);
    setEditing(p);
  };

  const saveProject = async () => {
    const error = firstError(
      required(form.title, "Project title"),
      required(form.description, "Project description"),
      form.tags.some((t) => !t.label.trim()) ? "Every tag needs a label" : null,
      form.links.some((l) => !l.label.trim() || !l.href.trim()) ? "Every link needs a label and URL" : null,
    );
    if (error) {
      toast({ title: "Required field missing", description: error, variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const isNew = editing === "new";
      const res = await fetch(isNew ? "/api/admin/projects" : `/api/admin/projects/${(editing as ProjectData).id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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

  const move = async (p: ProjectData, dir: -1 | 1) => {
    const idx = projects.findIndex((x) => x.id === p.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= projects.length) return;
    const ids = projects.map((x) => x.id);
    [ids[idx], ids[swapIdx]] = [ids[swapIdx], ids[idx]];
    try {
      await fetch("/api/admin/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "projects", ids }),
      });
      await reload();
    } catch {
      toast({ title: "Reorder failed", variant: "destructive" });
    }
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
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio editor</p><h2 className="text-2xl font-semibold tracking-tight">Projects</h2></div>
        <div className="flex items-center gap-2"><span className="admin-live-pill"><span /> Live editing</span><SectionVisibilityToggle section="projects" label="Projects" /></div>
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
        {projects.map((p, i) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <i className={p.icon || "fa-solid fa-star"}></i>
            </span>
            <div className="min-w-[9rem] flex-1">
              <p className="truncate text-sm font-medium">{p.title}</p>
              <p className="truncate text-xs text-muted-foreground">{p.subtitle || p.divider}</p>
              <p className="text-[10px] text-muted-foreground">{p.images.length} images · {p.tags.length} tags</p>
            </div>
             <div className="flex items-center gap-2 rounded-lg border px-2 py-1.5">
              <span className="text-xs font-medium">{(visibilityOverrides[p.id] ?? p.visible !== false) ? "On" : "Off"}</span>
               <Switch checked={visibilityOverrides[p.id] ?? p.visible !== false} onCheckedChange={(checked) => toggleProject(p, checked)} aria-label={`Show ${p.title}`} />
             </div>
             <div className="ml-auto flex shrink-0 gap-1">
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => move(p, -1)} disabled={i === 0} aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => move(p, 1)} disabled={i === projects.length - 1} aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(p)} aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => remove(p)} aria-label="Delete">
               <Trash2 className="h-4 w-4" />
               </Button>
             </div>
             {p.links[0]?.href && (
               <a
                 href={p.links[0].href}
                 target="_blank"
                 rel="noreferrer"
                 className="order-last inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition hover:border-primary hover:bg-accent hover:text-primary sm:order-none sm:w-auto"
                 title={`Open ${p.title} live website`}
               >
                 <ExternalLink className="h-3.5 w-3.5" />
                 View Live Site
               </a>
             )}
          </div>
        ))}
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
              <Field label="Title" required>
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
            <Field label="Description" required hint="Use **text** for bold">
              <Textarea required value={form.description} onChange={(e) => setF({ description: e.target.value })} className="min-h-24" />
            </Field>

            <Field label="Links (Visit button)">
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
            </Field>

            <Field label="Tech Tags">
              <ListEditor
                items={form.tags}
                onChange={(tags) => setF({ tags })}
                 create={() => ({ icon: "fa-solid fa-code", label: "Tech" })}
                addLabel="Add Tag"
                render={(item, update) => (
                  <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
                    <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                    <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Node.js" />
                  </div>
                )}
              />
            </Field>

             <Field label="Project Screenshots" hint="Add multiple images, upload them directly to Cloudinary, then use the arrows to set their carousel order.">
               <label className="mb-3 block">
                 <input type="file" accept="image/*" multiple hidden onChange={(e) => uploadProjectImages(e.target.files)} />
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
