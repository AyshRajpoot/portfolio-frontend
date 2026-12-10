"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Palette } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "./context";
import { THEME_PRESETS, type ThemeConfig } from "@/lib/types";
import { hexToHsl, shadeOf } from "@/lib/shade";
import { ColorPanel, ColorPopover } from "./ColorPicker";

// ─── Theme Colors panel — SINGLE picker (sidebar ke andar) ───
// Ye picker config.theme.acc change karta hai = portfolio accent + admin UI
// dono ka single source of truth. Koi dusra admin-color picker nahi hai.

const SHADE_STEPS = [26, 17, 9, 0, -9, -17, -25];

export function SidebarThemeColors() {
  const { payload, reload } = useAdmin();
  const { toast } = useToast();
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setOpen(localStorage.getItem("pf-admin-themepanel") !== "0");
  }, []);

  const toggle = () =>
    setOpen((v) => {
      localStorage.setItem("pf-admin-themepanel", v ? "0" : "1");
      return !v;
    });

  const theme = payload?.config?.theme;

  useEffect(() => {
    if (theme?.acc) setDraft(theme.acc);
  }, [theme?.acc]);

  // Current accent kis color family (preset) se belong karta hai — hue proximity se
  const family = useMemo(() => {
    if (!theme) return null;
    const [h] = hexToHsl(theme.acc);
    return (
      THEME_PRESETS.find((p) => hueDist(hexToHsl(p.theme.acc)[0], h) <= 14) ?? null
    );
  }, [theme?.acc]);

  // Shades hamesha family ke BASE accent par centered — strip stable rehti hai
  const base = family ? family.theme.acc : theme?.acc;

  const shades = useMemo(() => {
    if (!base) return [];
    return Array.from(new Set(SHADE_STEPS.map((d) => shadeOf(base, d))));
  }, [base]);

  const activeFamily = family?.name ?? "Custom";

  const apply = async (patch: Partial<ThemeConfig>, msg: string) => {
    if (!theme || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: { ...theme, ...patch } }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      await reload();
      toast({ title: msg });
    } catch (e) {
      toast({
        title: "Theme update fail",
        description: String(e instanceof Error ? e.message : e),
        variant: "destructive",
      });
    }
    setBusy(false);
  };

  if (!theme) return null;

  return (
    <div
      className="rounded-xl border p-2.5"
      style={{
        background: "var(--admin-hover)",
        borderColor: "var(--admin-badge)",
        color: "var(--admin-accent-fg)",
      }}
    >
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-center gap-2 text-left"
        title="Collapse/expand"
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
          style={{ background: theme.acc }}
        >
          <Palette className="h-3 w-3" style={{ color: "var(--admin-accent-fg)" }} />
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider">
          Theme Colors
        </span>
        <span className="ml-auto text-[9px] font-medium opacity-80">{activeFamily}</span>
        {open ? (
          <ChevronUp className="h-3 w-3 shrink-0 opacity-70" />
        ) : (
          <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
        )}
      </button>

      {open && (
        <div className="mt-2.5 space-y-2.5">
          {/* color families — poora preset (bg + accent) switch */}
          <div className="flex items-center gap-1.5">
            {THEME_PRESETS.map((p) => {
              const active = activeFamily === p.name;
              return (
                <button
                  key={p.name}
                  type="button"
                  title={`${p.name} theme`}
                  disabled={busy}
                  onClick={() => apply(p.theme, `${p.name} theme — live update applied`)}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-black/10 transition hover:scale-110"
                  style={{
                    background: p.theme.bg,
                    ...(active ? { boxShadow: `0 0 0 2px ${p.theme.acc}` } : {}),
                  }}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: p.theme.acc }} />
                </button>
              );
            })}
          </div>

          {/* shades — family base accent ke lighter/darker tones */}
          <div className="flex items-center gap-1">
            {shades.map((s, i) => {
              const active = s.toLowerCase() === theme.acc.toLowerCase();
              return (
                <button
                  key={`${i}-${s}`}
                  type="button"
                  title={`Set accent ${s}`}
                  disabled={busy}
                  onClick={() => apply({ acc: s, accD: shadeOf(s, -12) }, `Accent ${s} — live update applied`)}
                  className="h-5 flex-1 rounded-md border border-black/10 transition hover:scale-105"
                  style={{
                    background: s,
                    ...(active ? { boxShadow: `0 0 0 2px ${theme.acc}` } : {}),
                  }}
                />
              );
            })}
          </div>

          {/* fully custom color — same visual picker as everywhere else */}
          <ColorPopover
            align="end"
            trigger={
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-[10px]"
                style={{ borderColor: "var(--admin-badge)", background: "rgba(0,0,0,0.12)" }}
                title="Pick a custom accent color"
              >
                <span
                  className="h-4 w-4 rounded border"
                  style={{ background: /^#[0-9a-fA-F]{6}$/.test(draft) ? draft : theme.acc }}
                />
                Custom color
                <span className="ml-auto font-mono opacity-80">{draft || theme.acc}</span>
                {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              </button>
            }
          >
            <ColorPanel
              value={draft || theme.acc}
              onChange={setDraft}
              onCommit={(hex) => apply({ acc: hex, accD: shadeOf(hex, -12) }, `Custom accent ${hex} — live update applied`)}
            />
          </ColorPopover>
        </div>
      )}
    </div>
  );
}

// ─── hue helper ───

function hueDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
