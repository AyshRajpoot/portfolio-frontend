import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "./context";

export function SectionVisibilityToggle({ section, label }: { section: string; label: string }) {
  const { payload, reload } = useAdmin();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const enabled = payload?.config?.theme?.sectionVisibility?.[section] !== false;

  async function change(checked: boolean) {
    if (!payload) return;
    setSaving(true);
    try {
      const visibility = { ...(payload.config.theme.sectionVisibility ?? {}), [section]: checked };
      const response = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: { ...payload.config.theme, sectionVisibility: visibility } }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Visibility update failed");
      await reload();
      toast({ title: `${label} ${checked ? "enabled" : "hidden"}` });
    } catch (error) {
      toast({
        title: "Visibility update failed",
        description: error instanceof Error ? error.message : String(error),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border px-3 py-2">
      <span className="whitespace-nowrap text-xs font-medium">
        {enabled ? `Show ${label}` : `${label} hidden`}
      </span>
      <Switch checked={enabled} disabled={saving} onCheckedChange={change} aria-label={`Show ${label}`} />
    </div>
  );
}
