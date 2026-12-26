import { portfolioFonts, renderBold } from "@/lib/portfolioDisplay";
import { defaultWhatsAppNumber, isWhatsApp, whatsappLink, whatsappMessage } from "@/lib/contact";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { FONT_OPTIONS, THEME_PRESETS } from "@/lib/types";
import type { SiteData } from "@/lib/types";
import {
  TabShell, Field, ColorField, IconInput, ImageUrlField,
  ListEditor, StringListEditor,
} from "./parts";

interface TabProps {
  config: SiteData;
  reload: () => Promise<void>;
}

/** Ek required text field ka error (ya null jab bhara hua ho). */
function required(value: unknown, label: string) {
  return typeof value === "string" && value.trim() ? null : `${label} is required`;
}

function firstError(...errors: (string | null)[]) {
  return errors.find(Boolean) ?? null;
}

function useSave(reload: () => Promise<void>, validate?: () => string | null) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const save = async (section: Record<string, unknown>) => {
    const error = validate?.();
    if (error) {
      toast({ title: "Required field missing", description: error, variant: "destructive" });
      return false;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(section),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      await reload();
      toast({ title: "Saved — live on the site now" });
      return true;
    } catch (e) {
      toast({ title: "Save failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { save, saving };
}

// ═══ THEME & FONTS ═══

export function ThemeTab({ config, reload }: TabProps) {
  const [t, setT] = useState(() => ({ ...config.theme, ...portfolioFonts(config.theme) }));
  const { save, saving } = useSave(reload);
  const set = (patch: Partial<typeof t>) => setT((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="Theme & Fonts"
      description="Control the portfolio color scheme, fonts and effects here"
      onSave={() => save({ theme: t })}
      saving={saving}
    >
      <Field label="Theme Presets">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="flex items-center gap-2 rounded-lg border p-2.5 text-left text-sm hover:bg-accent"
              onClick={() => set(p.theme)}
            >
              <span className="flex h-7 w-7 shrink-0 rounded-full border" style={{ background: p.theme.bg }}>
                <span className="m-auto h-3.5 w-3.5 rounded-full" style={{ background: p.theme.acc }} />
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <ColorField label="Accent Color" value={t.acc} onChange={(v) => set({ acc: v })} />
        <ColorField label="Accent Dark (hover)" value={t.accD} onChange={(v) => set({ accD: v })} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Heading Font">
          <Select value={t.fontHeading} onValueChange={(v) => set({ fontHeading: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Body Font">
          <Select value={t.fontBody} onValueChange={(v) => set({ fontBody: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="flex flex-wrap gap-6 rounded-lg border p-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={t.animations} onCheckedChange={(v) => set({ animations: v })} /> Animations & typing effect
        </label>
      </div>

      <details className="rounded-lg border p-4">
        <summary className="cursor-pointer text-sm font-medium">Advanced Colors (bg, cards, text)</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ColorField label="Background" value={t.bg} onChange={(v) => set({ bg: v })} />
          <ColorField label="Background Alt" value={t.bg2} onChange={(v) => set({ bg2: v })} />
          <ColorField label="Card" value={t.card} onChange={(v) => set({ card: v })} />
          <ColorField label="Card Alt" value={t.card2} onChange={(v) => set({ card2: v })} />
          <ColorField label="Text" value={t.txt} onChange={(v) => set({ txt: v })} />
          <ColorField label="Muted Text" value={t.mut} onChange={(v) => set({ mut: v })} />
        </div>
      </details>

      <p className="text-xs text-muted-foreground">
        Tip: Keep Card/CardAlt colors slightly different from the background — for a depth effect.
      </p>
    </TabShell>
  );
}

// ═══ NAVBAR ═══

export function NavbarTab({ config, reload }: TabProps) {
  const [n, setN] = useState(config.navbar);
  const { save, saving } = useSave(reload, () =>
    firstError(
      required(n.logoText, "Logo text"),
      n.links.length === 0 ? "Add at least one menu link" : null,
      n.links.some((l) => !l.label.trim() || !l.href.trim()) ? "Every menu link needs a label and URL" : null,
      n.showCta ? required(n.ctaLabel, "CTA label") : null,
      n.showCta ? required(n.ctaHref, "CTA link") : null,
    )
  );
  const set = (patch: Partial<typeof n>) => setN((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="Navbar"
      description="Logo, menu links, and CTA button"
      onSave={() => save({ navbar: n })}
      saving={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Logo Text" required>
          <Input required value={n.logoText} onChange={(e) => set({ logoText: e.target.value })} />
        </Field>
        <Field label="Logo Suffix (highlighted)" hint="e.g. .dev — displayed in the accent color">
          <Input value={n.logoSuffix} onChange={(e) => set({ logoSuffix: e.target.value })} />
        </Field>
      </div>

      <Field label="Menu Links" required hint="At least one link is required">
        <ListEditor
          items={n.links}
          onChange={(links) => set({ links })}
          create={() => ({ label: "New Link", href: "#home" })}
          addLabel="Add Link"
          render={(item, update) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label" />
              <Input required value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="#section" className="font-mono text-xs" />
            </div>
          )}
        />
      </Field>

      <div className="flex items-center gap-2 rounded-lg border p-3">
        <Switch checked={n.showCta} onCheckedChange={(v) => set({ showCta: v })} id="showcta" />
        <label htmlFor="showcta" className="text-sm">Show CTA button (Hire Me)</label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CTA Label" required={n.showCta}>
          <Input required={n.showCta} value={n.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />
        </Field>
        <Field label="CTA Link" required={n.showCta}>
          <Input required={n.showCta} value={n.ctaHref} onChange={(e) => set({ ctaHref: e.target.value })} className="font-mono text-xs" />
        </Field>
      </div>
    </TabShell>
  );
}

// ═══ HERO ═══

export function HeroTab({ config, reload }: TabProps) {
  const [h, setH] = useState(config.hero);
  const { save, saving } = useSave(reload, () =>
    firstError(
      required(h.name, "Hero name"),
      h.roles.length === 0 ? "Add at least one typed role" : null,
      h.roles.some((r) => !r.trim()) ? "Typed roles cannot be empty" : null,
    )
  );
  const set = (patch: Partial<typeof h>) => setH((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="Hero Section"
      description="Top section — badge, name, typed roles, description, stats, photo, and chips"
      onSave={() => save({ hero: h })}
      saving={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Badge Text (Available for Work)">
          <Input value={h.badge} onChange={(e) => set({ badge: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Greeting">
            <Input value={h.greeting} onChange={(e) => set({ greeting: e.target.value })} />
          </Field>
          <Field label="Name (highlighted)" required>
            <Input required value={h.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>
        </div>
      </div>

  <Field label="Typed Roles (typing animation)" required hint="These roles are typed in a loop — at least one role is required">
        <StringListEditor
          items={h.roles}
          onChange={(roles) => set({ roles })}
          addLabel="Add Role"
          placeholder="e.g. MERN Stack Developer"
          required
        />
      </Field>

      <Field label="Description" hint="Use **text** for bold">
        <Textarea value={h.description} onChange={(e) => set({ description: e.target.value })} className="min-h-24" />
      </Field>

      <Field label="Hero Photo">
        <ImageUrlField label="" value={h.photoUrl} onChange={(v) => set({ photoUrl: v })} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Photo Caption Title">
          <Input value={h.photoTitle} onChange={(e) => set({ photoTitle: e.target.value })} />
        </Field>
        <Field label="Photo Caption Subtitle">
          <Input value={h.photoSubtitle} onChange={(e) => set({ photoSubtitle: e.target.value })} />
        </Field>
      </div>

      <Field label="Buttons">
        <ListEditor
          items={h.buttons}
          onChange={(buttons) => set({ buttons })}
          create={() => ({ label: "New Button", href: "#", icon: "fa-solid fa-rocket", variant: "primary" as const })}
          addLabel="Add Button"
          render={(item, update) => (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label" />
                <Input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="Link (@cv = CV page)" className="font-mono text-xs" />
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                <Select value={item.variant} onValueChange={(v) => update({ ...item, variant: v as "primary" | "outline" })}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="primary">Primary</SelectItem>
                    <SelectItem value="outline">Outline</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        />
      </Field>

      <Field label="Stats" hint="The @cv link always goes to the /cv page (CV Builder)">
        <ListEditor
          items={h.stats}
          onChange={(stats) => set({ stats })}
          create={() => ({ value: "0", label: "Stat" })}
          addLabel="Add Stat"
          render={(item, update) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={item.value} onChange={(e) => update({ ...item, value: e.target.value })} placeholder="Value (4+)" />
              <Input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label (Live Platforms)" />
            </div>
          )}
        />
      </Field>

      <Field label="Rotating Chips (below the photo)">
        <ListEditor
          items={h.chips}
          onChange={(chips) => set({ chips })}
          create={() => ({ icon: "fa-solid fa-star", label: "Skill", alts: [] })}
          addLabel="Add Chip"
          render={(item, update) => (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
                <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                <Input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Chip label" />
              </div>
              <Field label="Alternates (one per line: icon-class | label)" hint="The chip rotates through these — leave empty for a static chip">
                <Textarea
                  value={(item.alts || []).map((a) => `${a.icon} | ${a.label}`).join("\n")}
                  onChange={(e) =>
                    update({
                      ...item,
                      alts: e.target.value.split("\n").filter((l) => l.trim()).map((l) => {
                        const [icon, ...rest] = l.split("|");
                        return { icon: (icon || "").trim(), label: rest.join("|").trim() };
                      }),
                    })
                  }
                  className="min-h-16 font-mono text-xs"
                  placeholder={"fa-solid fa-server | Express.js\nfa-solid fa-cube | NestJS"}
                />
              </Field>
            </div>
          )}
        />
      </Field>
    </TabShell>
  );
}

// ═══ ABOUT ═══

export function AboutTab({ config, reload }: TabProps) {
  const [a, setA] = useState(config.about);
  const { save, saving } = useSave(reload, () => required(a.heading, "About card heading"));
  const set = (patch: Partial<typeof a>) => setA((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="About Section"
      description="Introduce your role and describe your work on specific projects."
      onSave={() => save({ about: a })}
      saving={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section label">
          <Input value={a.label} onChange={(e) => set({ label: e.target.value })} />
        </Field>
        <Field label="Section Icon">
          <IconInput value={a.headingIcon} onChange={(v) => set({ headingIcon: v })} />
        </Field>
        <Field label="Title">
          <Input value={a.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Title Highlight (accent color)">
          <Input value={a.titleHighlight} onChange={(e) => set({ titleHighlight: e.target.value })} />
        </Field>
      </div>

      <Field label="Card Heading" required>
        <Input required value={a.heading} onChange={(e) => set({ heading: e.target.value })} />
      </Field>

      <Field label="Paragraphs" hint="Use **text** for bold">
        <StringListEditor
          items={a.paragraphs}
          onChange={(paragraphs) => set({ paragraphs })}
          addLabel="Add Paragraph"
          textarea
        />
      </Field>
      <section aria-label="About preview" className="min-w-0 space-y-3 rounded-xl border bg-muted/30 p-4 [overflow-wrap:anywhere] sm:p-6">
        <p className="text-xs font-medium text-muted-foreground">Live preview</p>
        <div className="text-center">
          <p className="text-xs uppercase tracking-widest text-primary">{a.label}</p>
          <h2 className="text-xl font-bold">{a.title} <span className="text-primary">{a.titleHighlight}</span></h2>
        </div>
        <h3 className="font-semibold"><i aria-hidden="true" className={a.headingIcon || "fa-solid fa-user-gear"} /> {a.heading}</h3>
        {a.paragraphs.map((text, index) => <p key={index} className="text-sm leading-6">{renderBold(text)}</p>)}
      </section>
    </TabShell>
  );
}

// ═══ CONTACT ═══

export function ContactTab({ config, reload }: TabProps) {
  const [c, setC] = useState(config.contact);
  const cards = c.items.filter(item => !isWhatsApp(item));
  const number = c.whatsappNumber ?? defaultWhatsAppNumber;
  const chat = whatsappLink(number);
  const { save, saving } = useSave(reload, () =>
    firstError(
      !chat ? "Enter a valid WhatsApp number" : null,
      cards.length === 0 ? "Add at least one contact card" : null,
      c.items.some((i) => !i.label.trim() || !i.value.trim()) ? "Every contact card needs a label and value" : null,
      required(c.ctaTitle, "CTA title"),
    )
  );
  const set = (patch: Partial<typeof c>) => setC((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="Contact Section"
      description="Contact cards, floating WhatsApp button and CTA box"
      onSave={() => save({ contact: { ...c, items: cards, whatsappNumber: number.trim() } })}
      saving={saving}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section Label">
          <Input value={c.label} onChange={(e) => set({ label: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Title Part 1">
            <Input value={c.title} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <Field label="Title Highlight">
            <Input value={c.titleHighlight} onChange={(e) => set({ titleHighlight: e.target.value })} />
          </Field>
        </div>
      </div>

      <div className="min-w-0 space-y-3 rounded-xl border p-4">
        <h3 className="flex items-center gap-2 font-semibold"><i className="fa-brands fa-whatsapp" aria-hidden="true" /> WhatsApp</h3>
        <Field label="WhatsApp number" required hint="Use a Pakistani mobile number or include the country code. The phone card stays separate.">
          <Input type="tel" inputMode="tel" required aria-label="WhatsApp number" aria-invalid={!chat}
            value={number} placeholder="03324681079" onChange={e => set({ whatsappNumber: e.target.value })} />
        </Field>
        {chat ? <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          Test WhatsApp link <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
        </a> : <p role="alert" className="text-sm text-destructive">Enter a valid number, for example 03324681079 or +923324681079.</p>}
        <p className="text-sm text-muted-foreground">{whatsappMessage}</p>
      </div>
      <Field label="Contact Cards" required hint="Four per row on desktop, two on mobile">
        <ListEditor
          items={cards}
          onChange={(items) => set({ items })}
          create={() => ({ icon: "fa-solid fa-envelope", label: "Label", value: "Value", href: "" })}
          addLabel="Add Contact Card"
          render={(item, update) => (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
                <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                <Input required value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label (Email)" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input required value={item.value} onChange={(e) => update({ ...item, value: e.target.value })} placeholder="Display value" />
                <Input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="Link (empty = non-clickable)" className="font-mono text-xs" />
              </div>
            </div>
          )}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CTA Title" required>
          <Input required value={c.ctaTitle} onChange={(e) => set({ ctaTitle: e.target.value })} />
        </Field>
        <Field label="CTA Text">
          <Input value={c.ctaText} onChange={(e) => set({ ctaText: e.target.value })} />
        </Field>
      </div>

      <Field label="CTA Buttons">
        <ListEditor
          items={c.buttons}
          onChange={(buttons) => set({ buttons })}
          create={() => ({ label: "New Button", href: "#", icon: "fa-solid fa-rocket", variant: "primary" as const })}
          addLabel="Add Button"
          render={(item, update) => (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input value={item.label} onChange={(e) => update({ ...item, label: e.target.value })} placeholder="Label" />
                <Input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="Link (@cv = CV page)" className="font-mono text-xs" />
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
                <Select value={item.variant} onValueChange={(v) => update({ ...item, variant: v as "primary" | "outline" })}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="primary">Primary</SelectItem>
                    <SelectItem value="outline">Outline</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        />
      </Field>
    </TabShell>
  );
}

// ═══ FOOTER ═══

export function FooterTab({ config, reload }: TabProps) {
  const [f, setF] = useState(config.footer);
  const { save, saving } = useSave(reload, () => required(f.text, "Copyright text"));
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }));

  return (
    <TabShell
      title="Footer"
      description="Social icons and copyright text"
      onSave={() => save({ footer: f })}
      saving={saving}
    >
      <Field label="Social Links">
        <ListEditor
          items={f.socials}
          onChange={(socials) => set({ socials })}
          create={() => ({ icon: "fa-brands fa-github", href: "https://" })}
          addLabel="Add Social Link"
          render={(item, update) => (
            <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
              <IconInput value={item.icon} onChange={(v) => update({ ...item, icon: v })} />
              <Input value={item.href} onChange={(e) => update({ ...item, href: e.target.value })} placeholder="https://..." className="font-mono text-xs" />
            </div>
          )}
        />
      </Field>

      <Field label="Copyright Text" required hint="Type {year} and the current year is inserted automatically">
        <Input required value={f.text} onChange={(e) => set({ text: e.target.value })} />
      </Field>
    </TabShell>
  );
}

// ═══ SEO ═══

export function SeoTab({ config, reload }: TabProps) {
  const [s, setS] = useState(config.seo);
  const [autoFilling, setAutoFilling] = useState(false);
  const { toast } = useToast();
  const { save, saving } = useSave(reload, () =>
    firstError(required(s.title, "Site title"), required(s.description, "Meta description"))
  );
  const set = (patch: Partial<typeof s>) => setS((v) => ({ ...v, ...patch }));
  const autoFill = async () => {
    setAutoFilling(true);
    try {
      const response = await fetch("/api/admin/seo/auto-fill", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not generate SEO");
      setS(result.seo);
      await reload();
      toast({ title: "SEO fields auto-filled and saved", description: "You can edit any generated value and save again." });
    } catch (error) {
      toast({ title: "Auto-fill failed", description: error instanceof Error ? error.message : "Could not generate SEO", variant: "destructive" });
    } finally {
      setAutoFilling(false);
    }
  };

  return (
    <TabShell
      title="SEO"
      description="Browser tab title and search description"
      onSave={() => save({ seo: s })}
      saving={saving}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-4">
        <div><p className="text-sm font-semibold">Generate from portfolio content</p><p className="mt-1 text-xs text-muted-foreground">Uses your name, role, description and profile image.</p></div>
        <Button type="button" variant="outline" onClick={autoFill} disabled={autoFilling}>{autoFilling ? "Generating..." : "Auto-fill from portfolio"}</Button>
      </div>
      <Field label="Site Title (browser tab)" required>
        <Input required value={s.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Meta Description" required>
        <Textarea required value={s.description} onChange={(e) => set({ description: e.target.value })} className="min-h-20" />
      </Field>
      <Field label="Open Graph Image URL" hint="Image used when sharing your portfolio on social media">
        <Input value={s.ogImage || ""} onChange={(e) => set({ ogImage: e.target.value })} placeholder="https://..." />
      </Field>
      <Field label="Canonical URL" hint="Optional preferred URL for search engines">
        <Input value={s.canonicalUrl || ""} onChange={(e) => set({ canonicalUrl: e.target.value })} placeholder="https://your-domain.com" />
      </Field>
      <Field label="Search engine visibility">
        <select className="h-10 w-full rounded-xl border bg-background px-3 text-sm" value={s.robots || "index,follow"} onChange={(e) => set({ robots: e.target.value })}>
          <option value="index,follow">Allow indexing</option>
          <option value="noindex,nofollow">Hide from search engines</option>
          <option value="index,nofollow">Index, do not follow links</option>
          <option value="noindex,follow">Do not index, follow links</option>
        </select>
      </Field>
    </TabShell>
  );
}
