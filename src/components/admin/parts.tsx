
import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ICON_PALETTE } from "@/lib/types";
import {
  ChevronUp, ChevronDown, Plus, Trash2, Upload, Copy, ImageIcon, FileText, Save,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SectionVisibilityToggle } from "./SectionVisibilityToggle";

// ─── simple labeled field ───

export function Field({
  label, children, hint, className, required,
}: {
  label: string; children: React.ReactNode; hint?: string; className?: string; required?: boolean;
}) {
  return (
    <div className={"space-y-1.5" + (className ? " " + className : "")}>
      <Label className="text-sm">
        {label}
        {required && <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// ─── color field (picker + hex) ───

export function ColorField({
  label, value, onChange,
}: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-md border bg-transparent"
          aria-label={label}
        />
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-xs" />
      </div>
    </Field>
  );
}

// ─── font-awesome icon input with quick palette ───

export function IconInput({
  value, onChange,
}: {
  value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border bg-muted">
        <i className={value || "fa-solid fa-star"}></i>
      </span>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="fa-solid fa-star" className="font-mono text-xs" />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="shrink-0">Pick</Button>
        </PopoverTrigger>
        <PopoverContent className="w-72" align="end">
          <div className="grid max-h-64 grid-cols-6 gap-1 overflow-y-auto">
            {ICON_PALETTE.map((ic) => (
              <button
                key={ic}
                type="button"
                className="flex h-9 items-center justify-center rounded-md border text-sm hover:bg-accent"
                onClick={() => { onChange(ic); setOpen(false); }}
                aria-label={ic}
              >
                <i className={ic}></i>
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// ─── generic ordered list editor ───

export function ListEditor<T>({
  items, onChange, create, render, addLabel, compact,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  render: (item: T, update: (next: T) => void) => React.ReactNode;
  addLabel: string;
  compact?: boolean;
}) {
  const move = (i: number, d: number) => {
    const next = [...items];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="rounded-lg border bg-card/50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">#{i + 1}</span>
            <div className="flex gap-1">
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {render(item, (next) => {
            const arr = [...items];
            arr[i] = next;
            onChange(arr);
          })}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={compact ? "" : "w-full"}
        onClick={() => onChange([...items, create()])}
      >
        <Plus className="mr-1 h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

// ─── list of plain strings ───

export function StringListEditor({
  items, onChange, addLabel, placeholder, textarea, required,
}: {
  items: string[];
  onChange: (v: string[]) => void;
  addLabel: string;
  placeholder?: string;
  textarea?: boolean;
  required?: boolean;
}) {
  return (
    <ListEditor<string>
      items={items}
      onChange={onChange}
      create={() => ""}
      addLabel={addLabel}
      render={(item, update) =>
        textarea ? (
          <Textarea
            required={required}
            value={item}
            onChange={(e) => update(e.target.value)}
            className="min-h-20"
            placeholder={placeholder}
          />
        ) : (
          <Input required={required} value={item} onChange={(e) => update(e.target.value)} placeholder={placeholder} />
        )
      }
    />
  );
}

// ─── media library picker dialog ───

export interface MediaItem {
  id: string; filename: string; mimetype: string; size: number; url: string;
}

export function MediaPicker({
  open, onOpenChange, onSelect,
}: {
  open: boolean; onOpenChange: (v: boolean) => void; onSelect: (url: string) => void;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media", { cache: "no-store" });
      const j = await res.json();
      setItems(j.items || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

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
    toast({ title: "Uploaded successfully" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!w-[min(94vw,760px)] !max-w-3xl">
        <DialogHeader>
          <DialogTitle>Media Library</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <label className="flex-1">
            <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
              <span className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground hover:bg-accent">
              <Upload className="h-4 w-4" /> {uploading ? "Uploading to Cloudinary..." : "Upload image to Cloudinary (max 10MB)"}
            </span>
          </label>
        </div>
         <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto rounded-lg border p-3 sm:grid-cols-4">
          {loading && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">Loading...</p>}
          {!loading && items.length === 0 && (
            <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No media yet — upload files first</p>
          )}
          {items.map((m) => (
            <button
              key={m.id}
              type="button"
              className="group relative overflow-hidden rounded-lg border hover:ring-2 hover:ring-ring"
              onClick={() => { onSelect(m.url); onOpenChange(false); }}
              title={m.filename}
            >
              {m.mimetype.startsWith("image/") ? (
                <img src={m.url} alt={m.filename} className="h-24 w-full object-cover" />
              ) : (
                <span className="flex h-24 w-full items-center justify-center bg-muted">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                </span>
              )}
              <span className="block truncate px-1 py-0.5 text-[10px] text-muted-foreground">{m.filename}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <ImageIcon className="h-3 w-3" /> Click any item to copy its URL
        </p>
      </DialogContent>
    </Dialog>
  );
}

// ─── image url field with picker + preview ───

export function ImageUrlField({
  label, value, onChange,
}: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "Image upload failed");
      onChange(result.url);
    } catch (e) {
      toast({ title: "Image upload failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setUploading(false);
  };
  return (
    <Field label={label}>
      <div className="flex gap-2">
         <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Upload or choose an image" className="text-xs" />
         <label className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-md border px-3 text-xs font-medium hover:bg-accent">
           <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files)} />
           <Upload className="mr-1 h-4 w-4" /> {uploading ? "Uploading..." : "Upload"}
         </label>
      </div>
      {value && (
        <img src={value} alt="preview" className="mt-2 h-24 rounded-md border object-contain" />
      )}
    </Field>
  );
}

// ─── section shell with save bar ───

export function TabShell({
  title, description, children, onSave, saving, sectionKey,
}: {
  title: string; description?: string; children: React.ReactNode;
  onSave: () => void; saving?: boolean; sectionKey?: { key: string; label: string };
}) {
  const inferredSection = sectionKey ?? (
    title === "Hero Section" ? { key: "hero", label: "Hero" } :
    title === "About Section" ? { key: "about", label: "About" } :
    title === "Contact Section" ? { key: "contact", label: "Contact" } :
    title === "Footer" ? { key: "footer", label: "Footer" } :
    title === "Navbar" ? { key: "navbar", label: "Navbar" } : undefined
  );
  return (
    <div className="admin-editor-page mx-auto max-w-5xl space-y-6">
      <div className="admin-page-heading flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Portfolio editor</p><h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>
        <div className="flex items-center gap-2"><span className="admin-live-pill"><span /> Live editing</span>{inferredSection && <SectionVisibilityToggle section={inferredSection.key} label={inferredSection.label} />}</div>
      </div>
      <div className="admin-editor-card space-y-5 rounded-2xl border bg-card p-5 md:p-7">{children}</div>
      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={onSave} disabled={saving} className="shadow-lg">
          {saving ? "Saving..." : "Save Changes"}
          <Save className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── copy-to-clipboard button ───

export function CopyButton({ text }: { text: string }) {
  const { toast } = useToast();
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="h-7 w-7"
      aria-label="Copy URL"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.origin + text);
          toast({ title: "URL copied" });
        } catch {
          toast({ title: "Copy failed", variant: "destructive" });
        }
      }}
    >
      <Copy className="h-3.5 w-3.5" />
    </Button>
  );
}
