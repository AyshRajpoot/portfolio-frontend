import { SkillSkeleton } from "@/components/ui/skeletons";
import type { ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardTab, PasswordTab, SkillsTab } from "@/components/admin/MiscTabs";
import { AboutTab, ContactTab, FooterTab, HeroTab, NavbarTab, SeoTab } from "@/components/admin/ConfigTabs";
import { ProjectsTab } from "@/components/admin/ProjectsTab";
import { CvTab } from "@/components/admin/CvTab";
import { MessagesTab, MessageDetailPage } from "@/components/admin/MessagesTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { MailTab } from "@/components/admin/MailTab";
import { PageLoading, useAdmin } from "@/components/admin/context";
import { AnalyticsDetailPage, AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { BackupTab } from "@/components/admin/BackupTab";

// ─── Admin route elements — Next.js pages ke barabar React Router wrappers ───

function withAdmin(Component: ComponentType<{ config: any; reload: () => Promise<void> }>) {
  return function AdminPage() {
    const { payload, reload } = useAdmin();
    if (!payload) return <PageLoading />;
    return <Component config={payload.config} reload={reload} />;
  };
}

const DashboardPage = function DashboardPage() {
  const { payload } = useAdmin();
  const navigate = useNavigate();
  if (!payload) return <PageLoading />;
  return (
    <DashboardTab
      config={payload.config}
      projects={payload.projects}
      skills={payload.skills}
      go={(tab) => navigate(tab === "dashboard" ? "/admin" : `/admin/${tab}`)}
    />
  );
};

const ProjectsPage = function ProjectsPage() {
  const { payload, reload } = useAdmin();
  if (!payload) return <PageLoading />;
  return (
    <ProjectsTab
      config={payload.config}
      projects={payload.projects}
      reload={reload}
    />
  );
};

const SkillsPage = function SkillsPage() {
  const { payload, reload } = useAdmin();
  if (!payload) return <SkillSkeleton admin />;
  return <SkillsTab config={payload.config} skills={payload.skills} reload={reload} />;
};

export interface AdminRouteDef {
  path: string; // "" = index
  element: ComponentType;
}

export const adminRoutes: AdminRouteDef[] = [
  { path: "", element: DashboardPage },
  // Legacy URL kept as an alias; all visual controls now live in one Appearance page.
  { path: "theme", element: SettingsTab },
  { path: "navbar", element: withAdmin(NavbarTab) },
  { path: "hero", element: withAdmin(HeroTab) },
  { path: "about", element: withAdmin(AboutTab) },
  { path: "skills", element: SkillsPage },
  { path: "projects", element: ProjectsPage },
  { path: "cv", element: CvTab },
  { path: "contact", element: withAdmin(ContactTab) },
  { path: "footer", element: withAdmin(FooterTab) },
  { path: "messages", element: MessagesTab },
  { path: "messages/:id", element: MessageDetailPage },
  { path: "settings", element: SettingsTab },
  { path: "seo", element: withAdmin(SeoTab) },
  { path: "mail", element: MailTab },
  { path: "analytics/:id", element: AnalyticsDetailPage },
  { path: "analytics", element: AnalyticsTab },
  { path: "backup", element: BackupTab },
  { path: "password", element: PasswordTab },
];
