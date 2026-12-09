import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AdminPageSkeleton, Skeleton } from "@/components/ui/skeletons";
import type { MessageData } from "@/lib/types";
import { ArrowLeft, CalendarDays, Eye, Inbox, Mail, MoreVertical, RefreshCw, Trash2, UserRound } from "lucide-react";

const dateTime = (value: string) =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function MessagesTab() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState<MessageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const closeMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest("[data-message-actions]") && !target.closest("[data-message-menu]")) setMenuId(null);
    };
    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Messages could not be loaded");
      setItems(j.items || []);
    } catch (e) {
      toast({ title: "Messages could not be loaded", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const remove = async (m: MessageData) => {
    if (!window.confirm(`Delete this message from "${m.name}"? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/admin/messages/${m.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setItems((current) => current.filter((item) => item.id !== m.id));
      toast({ title: "Message deleted" });
    } catch (e) {
      toast({ title: "Delete failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
  };

  const unread = items.filter((item) => !item.read).length;

  const toggleMenu = (event: React.MouseEvent<HTMLButtonElement>, id: string) => {
    if (menuId === id) {
      setMenuId(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const menuHeight = 96;
    setMenuPosition({
      top: rect.bottom + menuHeight > window.innerHeight ? rect.top - menuHeight - 8 : rect.bottom + 8,
      left: Math.max(8, Math.min(rect.right - 140, window.innerWidth - 148)),
    });
    setMenuId(id);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[.16em] text-primary">Inbox</p>
          <h2 className="text-2xl font-semibold tracking-tight">Contact Messages</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length} total messages · {unread} unread
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {loading ? <AdminPageSkeleton rows={4} cards={1} /> : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-14 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No contact messages yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="w-14 px-4 py-4 text-center">#</th>
                  <th className="px-4 py-4">Name</th>
                  <th className="px-4 py-4">Email</th>
                  <th className="px-4 py-4">Subject</th>
                  <th className="px-4 py-4">Received</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="w-44 px-4 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m, index) => (
                  <tr key={m.id} className={`border-b last:border-0 transition hover:bg-accent/40 ${m.read ? "" : "bg-primary/[.04]"}`}>
                    <td className="px-4 py-4 text-center font-semibold text-muted-foreground">{index + 1}</td>
                    <td className="max-w-[190px] px-4 py-4">
                      <p className={`truncate ${m.read ? "font-medium" : "font-bold"}`}>{m.name}</p>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-4 text-muted-foreground">{m.email}</td>
                    <td className="max-w-[220px] truncate px-4 py-4 text-muted-foreground">{m.subject || "(No subject)"}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">{dateTime(m.createdAt)}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${m.read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                        {m.read ? "Read" : "Unread"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-end gap-1" data-message-actions>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Actions for message ${index + 1}`}
                          aria-expanded={menuId === m.id}
                          onClick={(event) => toggleMenu(event, m.id)}
                        >
                          <MoreVertical className="h-5 w-5" />
                        </Button>
                      </div>
                      {menuId === m.id && createPortal(
                        <div
                          data-message-menu
                          className="fixed z-[100] w-36 rounded-xl border bg-popover p-1 text-popover-foreground shadow-2xl"
                          style={{ top: menuPosition.top, left: menuPosition.left }}
                        >
                          <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-accent" onClick={() => { setMenuId(null); navigate(`/admin/messages/${m.id}`); }}>
                            <Eye className="h-4 w-4" /> View
                          </button>
                          <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-destructive hover:bg-destructive/10" onClick={() => { setMenuId(null); remove(m); }}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </button>
                        </div>,
                        document.body,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function MessageDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [message, setMessage] = useState<MessageData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/admin/messages/${id}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.item) throw new Error(json.error || "Message not found");
        setMessage(json.item);
        if (!json.item.read) {
          await fetch(`/api/admin/messages/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ read: true }),
          });
        }
      } catch (e) {
        toast({ title: "Message not found", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, toast]);

  if (loading) {
    return <div className="mx-auto max-w-3xl space-y-5"><Skeleton className="h-8 w-36" /><Skeleton className="h-80 w-full rounded-2xl" /></div>;
  }
  if (!message) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Message not found.</div>;
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <Button variant="ghost" onClick={() => navigate("/admin/messages")}><ArrowLeft className="mr-2 h-4 w-4" /> Back to messages</Button>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <header className="border-b bg-muted/25 px-6 py-7 sm:px-9">
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Inbox / Contact message</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Contact message</h2>
          <p className="mt-1 text-sm text-muted-foreground">Received {dateTime(message.createdAt)}</p>
        </header>
        <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[.9fr_1.1fr]">
          <section className="space-y-5 lg:border-r lg:pr-8">
            <h3 className="text-lg font-semibold">Contact information</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><UserRound className="h-5 w-5" /></span>
                <div><p className="text-xs text-muted-foreground">Name</p><p className="font-medium">{message.name}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Mail className="h-5 w-5" /></span>
                <div className="min-w-0"><p className="text-xs text-muted-foreground">Email</p><a className="break-all font-medium text-primary hover:underline" href={`mailto:${message.email}`}>{message.email}</a></div>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><CalendarDays className="h-5 w-5" /></span>
                <div><p className="text-xs text-muted-foreground">Received</p><p className="font-medium">{dateTime(message.createdAt)}</p></div>
              </div>
            </div>
          </section>
          <section className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Message details</p>
            <h3 className="text-xl font-semibold">{message.subject || "No subject"}</h3>
            <div className="rounded-2xl bg-muted/45 p-5">
              <p className="whitespace-pre-wrap leading-7">{message.message}</p>
            </div>
            <a className="inline-flex text-sm font-medium text-primary hover:underline" href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject || "Your message")}`}>
              Reply to {message.email} →
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
