import type { CvData } from "@/lib/types";
import { ArrowLeft, Award, BriefcaseBusiness, Code2, Download, FolderKanban, GraduationCap, Heart, IdCard, Languages, Mail, MapPin, Phone, UserRound } from "lucide-react";

const NAVY = "#102a43";
const BLUE = "#2f6f9f";
const FALLBACK_PHOTO = "https://res.cloudinary.com/erspxhnu/image/upload/v1790231640/WhatsApp_Image_2026-09-18_at_11.47.35_PM.jpg";

export default function CvView({ cv }: { cv: CvData }) {
  const photo = cv.photoUrl || FALLBACK_PHOTO;
  const fromAdmin = new URLSearchParams(window.location.search).get("from") === "admin";
  const backHref = fromAdmin ? "/admin/cv" : "/";
  const backLabel = "Back";
  const heading = "mb-3 border-b border-slate-200 pb-2 text-[10px] font-bold uppercase tracking-[0.2em]";
  return <div className="cv-root min-h-screen bg-[#edf2f7] py-8 print:bg-white print:py-0">
    <style>{`.cv-section{break-inside:auto}.cv-section-title{min-height:22px;line-height:1.2}.cv-section article{break-inside:avoid}.cv-side-section{break-inside:avoid}.cv-contact-row{display:flex;align-items:flex-start;gap:8px;text-align:left}.cv-contact-row svg{flex:0 0 13px;margin-top:1px}.cv-contact-text{min-width:0;overflow-wrap:anywhere}@media (max-width:639px){.cv-root{padding:12px 0!important}.cv-toolbar{padding:0 12px!important}.cv-sheet{border-radius:0!important}.cv-header{padding:24px 20px!important}.cv-sheet main,.cv-sheet aside{padding:24px 20px!important}}@media print{@page{size:A4;margin:8mm}.cv-toolbar{display:none!important}.cv-root{padding:0!important;background:#fff!important}.cv-sheet{max-width:none!important;width:194mm!important;min-height:281mm!important;margin:0 auto!important;box-shadow:none!important}.cv-header{padding:22px 32px!important}.cv-sheet main{padding:24px 30px!important}.cv-sheet aside{padding:24px 20px!important}.cv-section{margin-bottom:18px!important}.cv-section-title{margin-bottom:8px!important}.cv-header,.cv-side-accent{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`}</style>
    <div className="cv-toolbar mx-auto mb-5 flex max-w-[210mm] items-center justify-between px-2"><a href={backHref} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="h-4 w-4" />{backLabel}</a><button onClick={() => window.print()} className="rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm" style={{ background: NAVY }}><Download className="mr-2 inline h-4 w-4" />Download PDF</button></div>
    <article className="cv-sheet mx-auto w-full max-w-[210mm] overflow-hidden bg-white text-slate-700 shadow-xl print:shadow-none">
      <header className="cv-header relative px-8 py-8 sm:px-12" style={{ background: NAVY }}>
        <div className="absolute left-0 top-0 h-1 w-full" style={{ background: BLUE }} />
        <div className="flex items-center gap-6">
          <img src={photo} alt={cv.name} className="h-24 w-24 shrink-0 rounded-full border-4 border-white/90 object-cover shadow-lg sm:h-28 sm:w-28" />
          <div className="min-w-0 flex-1 text-white"><h1 className="text-3xl font-extrabold tracking-[0.04em] sm:text-4xl">{cv.name}</h1><p className="mt-2 text-sm font-medium tracking-wide text-blue-100">{cv.role}</p></div>
          <div className="hidden w-[220px] space-y-2 text-[10px] leading-relaxed text-slate-200 sm:block">{cv.contact.email && <p className="cv-contact-row"><Mail className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.email}</span></p>}{cv.contact.phone && <p className="cv-contact-row"><Phone className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.phone}</span></p>}{cv.contact.location && <p className="cv-contact-row"><MapPin className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.location}</span></p>}</div>
        </div>
        <div className="mt-6 grid gap-2 border-t border-white/15 pt-4 text-[10px] text-slate-200 sm:hidden">{cv.contact.email && <span className="cv-contact-row"><Mail className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.email}</span></span>}{cv.contact.phone && <span className="cv-contact-row"><Phone className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.phone}</span></span>}{cv.contact.location && <span className="cv-contact-row"><MapPin className="h-3 w-3 text-blue-200" /><span className="cv-contact-text">{cv.contact.location}</span></span>}</div>
      </header>

      <div className="grid sm:grid-cols-[1fr_190px]">
        <main className="order-2 p-8 sm:order-1 sm:border-r sm:border-slate-200 sm:px-10 sm:py-8">
          {cv.objective && <section className="cv-section mb-7"><h2 className={`cv-section-title ${heading}`} style={{ color: BLUE }}><UserRound className="mr-2 inline h-3.5 w-3.5" />Professional Profile</h2><p className="text-[11.5px] leading-[1.75] text-slate-600">{cv.objective}</p></section>}
          {cv.experience.length > 0 && <section className="cv-section mb-7"><h2 className={`cv-section-title ${heading}`} style={{ color: BLUE }}><BriefcaseBusiness className="mr-2 inline h-3.5 w-3.5" />Experience</h2><div className="space-y-5">{cv.experience.map((item, i) => <article key={i}><div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4"><h3 className="text-[12.5px] font-bold text-slate-900">{item.role}</h3><span className="whitespace-nowrap text-right text-[10px] font-medium text-slate-400">{item.period}</span></div><p className="mt-0.5 text-[11px] font-semibold" style={{ color: BLUE }}>{item.company}</p><p className="mt-1.5 text-[11px] leading-[1.7] text-slate-600">{item.description}</p></article>)}</div></section>}
          {cv.projects.length > 0 && <section className="cv-section mb-7"><h2 className={`cv-section-title ${heading}`} style={{ color: BLUE }}><FolderKanban className="mr-2 inline h-3.5 w-3.5" />Selected Projects</h2><div className="space-y-4">{cv.projects.map((item, i) => <article key={i}><h3 className="text-[12px] font-bold text-slate-900">{item.name}</h3><p className="mt-1 text-[11px] leading-[1.65] text-slate-600">{item.description}</p></article>)}</div></section>}
          {cv.education.length > 0 && <section className="cv-section"><h2 className={`cv-section-title ${heading}`} style={{ color: BLUE }}><GraduationCap className="mr-2 inline h-3.5 w-3.5" />Education</h2><div className="space-y-3">{cv.education.map((item, i) => <article key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4"><div><h3 className="text-[11.5px] font-bold text-slate-900">{item.degree}</h3><p className="mt-0.5 text-[10.5px] text-slate-600">{item.institute}</p>{item.score && <p className="mt-0.5 text-[10px]" style={{ color: BLUE }}>{item.score}</p>}</div><span className="whitespace-nowrap text-right text-[10px] text-slate-400">{item.year}</span></article>)}</div></section>}
        </main>
        <aside className="cv-side-accent order-1 bg-slate-50 p-8 sm:order-2 sm:px-6 sm:py-8">
          {cv.skills.length > 0 && <section className="mb-7"><h2 className={heading} style={{ color: BLUE }}><Code2 className="mr-2 inline h-3.5 w-3.5" />Core Skills</h2><div className="space-y-2">{cv.skills.map((skill, i) => <p key={i} className="border-b border-slate-200 pb-1.5 text-[10.5px] text-slate-600">{skill}</p>)}</div></section>}
          {cv.languages.length > 0 && <section className="mb-7"><h2 className={heading} style={{ color: BLUE }}><Languages className="mr-2 inline h-3.5 w-3.5" />Languages</h2><p className="text-[10.5px] leading-6 text-slate-600">{cv.languages.join(" · ")}</p></section>}
          {cv.achievements.length > 0 && <section className="mb-7"><h2 className={heading} style={{ color: BLUE }}><Award className="mr-2 inline h-3.5 w-3.5" />Achievements</h2><ul className="space-y-2 text-[10.5px] leading-5 text-slate-600">{cv.achievements.map((item, i) => <li key={i}>— {item}</li>)}</ul></section>}
          {(cv.activities.length > 0 || cv.interests.length > 0) && <section className="mb-7"><h2 className={heading} style={{ color: BLUE }}><Heart className="mr-2 inline h-3.5 w-3.5" />Interests</h2><p className="text-[10.5px] leading-6 text-slate-600">{[...cv.activities, ...cv.interests].join(" · ")}</p></section>}
          <section><h2 className={heading} style={{ color: BLUE }}><IdCard className="mr-2 inline h-3.5 w-3.5" />Personal Details</h2><div className="space-y-2 text-[10px] text-slate-600">{[["Date of Birth", cv.contact.dob], ["Nationality", cv.contact.nationality], ["Gender", cv.contact.gender], ["Marital Status", cv.contact.maritalStatus]].filter(([, value]) => value).map(([label, value]) => <p key={label}><b className="text-slate-800">{label}</b><br />{value}</p>)}</div></section>
        </aside>
      </div>
    </article>
  </div>;
}
