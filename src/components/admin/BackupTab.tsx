import { useState } from "react";
import { Download, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { adminFetch } from "@/lib/adminApi";

export function BackupTab() {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const download = async () => {
    try {
      const response = await adminFetch("/api/admin/backup/ticket", { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ticket) throw new Error(result.error || "Could not authorize backup download");
      // The ticket makes the following native navigation safe even when the
      // browser does not send the sessionStorage bearer header on navigation.
      window.location.assign(`/api/admin/backup?ticket=${encodeURIComponent(result.ticket)}`);
    } catch (error) {
      toast({ title: "Backup failed", description: error instanceof Error ? error.message : "Could not download backup", variant: "destructive" });
    }
  };

  const restore = async () => {
    if (!file || confirm !== "RESTORE") {
      toast({ title: "Confirmation required", description: "Choose a backup and type RESTORE exactly.", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const backup = JSON.parse(await file.text());
      const response = await adminFetch("/api/admin/backup/restore", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backup, confirm }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Restore failed");
      toast({ title: "Backup restored", description: "Reloading the admin panel..." });
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      toast({ title: "Restore failed", description: error instanceof Error ? error.message : "Invalid backup file", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return <div className="mx-auto w-full max-w-3xl space-y-6">
    <div className="admin-page-heading"><p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-primary">Safety tools</p><h2 className="text-2xl font-semibold">Backup & Restore</h2><p className="mt-1 text-sm text-muted-foreground">Download your portfolio content before making major changes.</p></div>
    <div className="rounded-xl border bg-card p-5"><div className="flex gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h3 className="font-semibold">Safe backup</h3><p className="mt-1 text-sm text-muted-foreground">Backups include site content, projects, skills and CV data. Passwords, sessions, SMTP credentials and Cloudinary secrets are never included.</p><Button type="button" className="relative z-10 mt-4 pointer-events-auto cursor-pointer" onClick={download}><Download className="mr-2 h-4 w-4" />Download backup</Button></div></div></div>
    <div className="rounded-xl border border-destructive/40 bg-card p-5"><h3 className="font-semibold">Restore backup</h3><p className="mt-1 text-sm text-muted-foreground">This replaces current portfolio content. Make a fresh backup first.</p><div className="mt-4 space-y-4"><Input type="file" accept="application/json,.json" onChange={(e) => setFile(e.target.files?.[0] || null)} /><div><label className="text-sm font-medium">Type RESTORE to confirm</label><Input className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value.toUpperCase())} placeholder="RESTORE" /></div><Button variant="destructive" onClick={() => void restore()} disabled={busy || !file || confirm !== "RESTORE"}><Upload className="mr-2 h-4 w-4" />{busy ? "Restoring..." : "Restore backup"}</Button></div></div>
  </div>;
}
