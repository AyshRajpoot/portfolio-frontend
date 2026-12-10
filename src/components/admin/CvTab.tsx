
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { CvData } from "@/lib/types";
import { ExternalLink, Save } from "lucide-react";
import { Field, StringListEditor, ListEditor } from "./parts";
import { AdminPageSkeleton } from "@/components/ui/skeletons";

// ─── CV Builder — single-page CV ka poora data, section-wise symmetric edit ───

const EMPTY: CvData = {
  name: "", role: "", photoUrl: "", objective: "",
  contact: { email: "", phone: "", location: "", nationality: "", religion: "", gender: "", dob: "", maritalStatus: "" },
  education: [], experience: [], projects: [],
  skills: [], achievements: [], languages: [], interests: [], activities: [],
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const required = (value: string, label: string) => (value.trim() ? null : `${label} is required`);
const firstError = (...errors: (string | null)[]) => errors.find(Boolean) ?? null;

export function CvTab() {
  const { toast } = useToast();
  const [cv, setCv] = useState<CvData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/cv", { cache: "no-store" });
        const j = await res.json();
        if (j.cv) setCv({ ...EMPTY, ...j.cv });
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, []);

  const set = (patch: Partial<CvData>) => setCv((v) => ({ ...v, ...patch }));
  const setContact = (patch: Partial<CvData["contact"]>) =>
    setCv((v) => ({ ...v, contact: { ...v.contact, ...patch } }));

  const save = async () => {
    const error = firstError(
      required(cv.name, "Full name"),
      required(cv.role, "Role / title"),
      required(cv.contact.email, "Email"),
      EMAIL_RE.test(cv.contact.email.trim()) ? null : "Email is not valid",
      cv.education.some((e) => !e.institute.trim() || !e.degree.trim()) ? "Every education entry needs an institute and degree" : null,
      cv.experience.some((e) => !e.company.trim() || !e.role.trim()) ? "Every experience entry needs a company and role" : null,
      cv.projects.some((p) => !p.name.trim() || !p.description.trim()) ? "Every CV project needs a name and description" : null,
    );
    if (error) {
      toast({ title: "Required field missing", description: error, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cv", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cv),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      toast({ title: "CV saved — both the /cv page and the PDF download are updated" });
    } catch (e) {
      toast({ title: "Save failed", description: String(e instanceof Error ? e.message : e), variant: "destructive" });
    }
    setSaving(false);
  };

  if (loading) {
    return <AdminPageSkeleton rows={6} cards={2} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">CV Builder</h2>
          <p className="text-sm text-muted-foreground">
            Single-page CV (/cv) data — saving updates both the page and the PDF download.
          </p>
        </div>
        <a href="/cv?from=admin" target="_blank" rel="noopener">
          <Button variant="outline" size="sm">
            <ExternalLink className="mr-1 h-4 w-4" /> CV Preview
          </Button>
        </a>
      </div>

      {/* basic */}
      <Card title="Basic Info" desc="Name and professional title">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" required><Input required value={cv.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Role / Title" required><Input required value={cv.role} onChange={(e) => set({ role: e.target.value })} placeholder="MERN Stack Developer" /></Field>
          <Field label="Profile Picture URL" hint="Cloudinary or public image URL"><Input className="sm:col-span-2" value={cv.photoUrl || ""} onChange={(e) => set({ photoUrl: e.target.value })} placeholder="https://.../profile.jpg" /></Field>
        </div>
        <Field label="Objective" hint="Paragraph at the top of the CV">
          <Textarea value={cv.objective} onChange={(e) => set({ objective: e.target.value })} className="min-h-28" />
        </Field>
      </Card>

      {/* contact + personal */}
      <Card title="Contact & Personal Details" desc="CV header and personal details section">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required><Input required type="email" value={cv.contact.email} onChange={(e) => setContact({ email: e.target.value })} /></Field>
          <Field label="Phone"><Input value={cv.contact.phone} onChange={(e) => setContact({ phone: e.target.value })} /></Field>
          <Field label="Location"><Input value={cv.contact.location} onChange={(e) => setContact({ location: e.target.value })} /></Field>
          <Field label="Date of Birth"><Input value={cv.contact.dob} onChange={(e) => setContact({ dob: e.target.value })} placeholder="18-06-2004" /></Field>
          <Field label="Nationality"><Input value={cv.contact.nationality} onChange={(e) => setContact({ nationality: e.target.value })} /></Field>
          <Field label="Religion"><Input value={cv.contact.religion} onChange={(e) => setContact({ religion: e.target.value })} /></Field>
          <Field label="Gender"><Input value={cv.contact.gender} onChange={(e) => setContact({ gender: e.target.value })} /></Field>
          <Field label="Marital Status"><Input value={cv.contact.maritalStatus} onChange={(e) => setContact({ maritalStatus: e.target.value })} /></Field>
        </div>
      </Card>

      {/* experience */}
      <Card title="Experience" desc="Company, period, role, and responsibilities">
        <ListEditor
          items={cv.experience}
          onChange={(experience) => set({ experience })}
          create={() => ({ company: "", period: "", role: "", description: "" })}
          addLabel="Add Experience"
          render={(item, update) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input required value={item.company} onChange={(e) => update({ ...item, company: e.target.value })} placeholder="Company (Growmify)" />
              <Input value={item.period} onChange={(e) => update({ ...item, period: e.target.value })} placeholder="14/09/2025 — Continuing" />
              <Input required className="sm:col-span-2" value={item.role} onChange={(e) => update({ ...item, role: e.target.value })} placeholder="Role (Backend Developer)" />
              <Textarea className="sm:col-span-2 min-h-20" value={item.description} onChange={(e) => update({ ...item, description: e.target.value })} placeholder="Kaam ki description" />
            </div>
          )}
        />
      </Card>

      {/* education */}
      <Card title="Education" desc="Institute, degree, year, and marks/CGPA">
        <ListEditor
          items={cv.education}
          onChange={(education) => set({ education })}
          create={() => ({ institute: "", degree: "", year: "", score: "" })}
          addLabel="Add Education"
          render={(item, update) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Input required value={item.institute} onChange={(e) => update({ ...item, institute: e.target.value })} placeholder="Institute" />
              <Input required value={item.degree} onChange={(e) => update({ ...item, degree: e.target.value })} placeholder="Degree" />
              <Input value={item.year} onChange={(e) => update({ ...item, year: e.target.value })} placeholder="Year (2025)" />
              <Input value={item.score} onChange={(e) => update({ ...item, score: e.target.value })} placeholder="Score / CGPA (3.24)" />
            </div>
          )}
        />
      </Card>

      {/* projects */}
      <Card title="CV Projects" desc="Projects shown on the CV (a separate list from portfolio projects)">
        <ListEditor
          items={cv.projects}
          onChange={(projects) => set({ projects })}
          create={() => ({ name: "", description: "" })}
          addLabel="Add CV Project"
          render={(item, update) => (
            <div className="space-y-2">
              <Input required value={item.name} onChange={(e) => update({ ...item, name: e.target.value })} placeholder="Project Name" />
              <Textarea required className="min-h-20" value={item.description} onChange={(e) => update({ ...item, description: e.target.value })} placeholder="Description" />
            </div>
          )}
        />
      </Card>

      {/* skills + simple lists */}
      <Card title="Skills & Extras" desc="Rendered as chips">
        <Field label="Skills">
          <StringListEditor items={cv.skills} onChange={(skills) => set({ skills })} addLabel="Add Skill" placeholder="Node.js" />
        </Field>
        <Field label="Achievements">
          <StringListEditor items={cv.achievements} onChange={(achievements) => set({ achievements })} addLabel="Add Achievement" textarea />
        </Field>
        <Field label="Languages">
          <StringListEditor items={cv.languages} onChange={(languages) => set({ languages })} addLabel="Add Language" placeholder="English" />
        </Field>
        <Field label="Interests">
          <StringListEditor items={cv.interests} onChange={(interests) => set({ interests })} addLabel="Add Interest" placeholder="Programming" />
        </Field>
        <Field label="Activities">
          <StringListEditor items={cv.activities} onChange={(activities) => set({ activities })} addLabel="Add Activity" placeholder="Enhancing programming skills" />
        </Field>
      </Card>

      {/* save bar */}
      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} disabled={saving} className="shadow-lg">
          {saving ? "Saving..." : "Save CV"}
          <Save className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── symmetric section card ───

export function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5 rounded-xl border bg-card p-5">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
        {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </div>
  );
}
