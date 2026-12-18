import { Navigate, Route, Routes } from 'react-router-dom';
import { RedirectIfAuthenticated, ProtectedRoute } from '@/components/auth';
import { AppShell } from '@/components/layout/AppShell';
import { AnalysisPage } from '@/pages/AnalysisPage';
import { BriefPage } from '@/pages/BriefPage';
import { ClientPortalPage } from '@/pages/ClientPortalPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DeliverablesPage } from '@/pages/DeliverablesPage';
import { HelpSupportPage } from '@/pages/HelpSupportPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { NewProjectPage } from '@/pages/NewProjectPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { QuestionsPage } from '@/pages/QuestionsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SignupPage } from '@/pages/SignupPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/portal/:token" element={<ClientPortalPage />} />
      <Route
        path="/login"
        element={
          <RedirectIfAuthenticated>
            <LoginPage />
          </RedirectIfAuthenticated>
        }
      />
      <Route
        path="/signup"
        element={
          <RedirectIfAuthenticated>
            <SignupPage />
          </RedirectIfAuthenticated>
        }
      />

      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="new" element={<NewProjectPage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="questions" element={<QuestionsPage />} />
          <Route path="brief" element={<BriefPage />} />
          <Route path="deliverables" element={<DeliverablesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="help" element={<HelpSupportPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
