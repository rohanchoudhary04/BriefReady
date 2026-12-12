import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import {
  checkSupabaseConnection,
  type SupabaseConnectionStatus,
} from '@/lib/supabase';
import {
  checkBackendHealth,
  type BackendHealthStatus,
} from '@/services/aiService';

export function SettingsPage() {
  const { isGuest, isAuthenticated, user } = useAuth();
  const { projects } = useProjectBrief();
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [supabaseStatus, setSupabaseStatus] =
    useState<SupabaseConnectionStatus | null>(null);
  const [checking, setChecking] = useState(true);

  const refreshServices = useCallback(async () => {
    setChecking(true);
    const [aiStatus, sbStatus] = await Promise.all([
      checkBackendHealth(),
      checkSupabaseConnection(),
    ]);
    setHealth(aiStatus);
    setSupabaseStatus(sbStatus);
    setChecking(false);
  }, []);

  useEffect(() => {
    void refreshServices();
  }, [refreshServices]);

  return (
    <PageContainer
      title="Settings"
      description="Inspect workspace mode, backend AI health, Supabase connectivity, and local project storage status."
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={checking}
          onClick={() => void refreshServices()}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Check Connections
        </Button>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex h-full flex-col">
          <CardHeader className="border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-[#635BFF]" />
                <CardTitle>AI Engine Status</CardTitle>
              </div>
              {health?.reachable ? (
                health.geminiConfigured ? (
                  <Badge variant="success">Gemini AI Connected</Badge>
                ) : (
                  <Badge variant="warning">Demo Rule-Based Engine</Badge>
                )
              ) : (
                <Badge variant="neutral">
                  {checking ? 'Checking...' : 'Demo Fallback Active'}
                </Badge>
              )}
            </div>
            <CardDescription>
              Google Gemini runs strictly on the Express backend; API keys are
              never sent to the browser.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 pt-5 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 font-medium text-[#172033]">
                <Server className="h-3.5 w-3.5 text-[#64748B]" />
                Backend API (`/api/health`)
              </span>
              <Badge variant={health?.reachable ? 'success' : 'danger'}>
                {health?.reachable ? 'Online' : 'Offline'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 font-medium text-[#172033]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#64748B]" />
                Server `GEMINI_API_KEY`
              </span>
              <Badge
                variant={health?.geminiConfigured ? 'success' : 'warning'}
              >
                {health?.geminiConfigured ? 'Configured' : 'Not Configured'}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="font-medium text-[#172033]">Configured Model</span>
              <span className="font-mono text-[#64748B]">
                {health?.model ?? 'gemini-3.5-flash-lite'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col">
          <CardHeader className="border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="h-4.5 w-4.5 text-[#635BFF]" />
                <CardTitle>Supabase Connection</CardTitle>
              </div>
              {checking && !supabaseStatus ? (
                <Badge variant="neutral">Checking...</Badge>
              ) : supabaseStatus?.reachable ? (
                <Badge variant="success">Connected</Badge>
              ) : supabaseStatus?.configured ? (
                <Badge variant="danger">Unreachable</Badge>
              ) : (
                <Badge variant="warning">Not Configured</Badge>
              )}
            </div>
            <CardDescription>
              Uses public client publishable credentials from{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-[#172033]">
                client/.env
              </code>
              ; no secret keys or database passwords are exposed.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 pt-5 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="font-medium text-[#172033]">Project Host</span>
              <span className="truncate font-mono text-[#64748B]">
                {supabaseStatus?.projectHost ?? 'Not configured'}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="font-medium text-[#172033]">
                Publishable Credentials
              </span>
              <Badge
                variant={supabaseStatus?.configured ? 'success' : 'warning'}
              >
                {supabaseStatus?.configured ? 'Valid' : 'Missing / Invalid'}
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="shrink-0 font-medium text-[#172033]">
                Auth Gateway Check
              </span>
              <span className="min-w-0 text-right font-mono break-words text-[#64748B]">
                {supabaseStatus?.reachable
                  ? `HTTP ${supabaseStatus.statusCode ?? 200}${
                      supabaseStatus.latencyMs !== undefined
                        ? ` · ${supabaseStatus.latencyMs}ms`
                        : ''
                    }`
                  : (supabaseStatus?.error ?? 'Unavailable')}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4.5 w-4.5 text-[#635BFF]" />
              <CardTitle>Workspace Session</CardTitle>
            </div>
            <Badge variant={isAuthenticated ? 'success' : 'default'}>
              {isAuthenticated
                ? 'Authenticated Account'
                : isGuest
                  ? 'Guest Demo Mode'
                  : 'Signed Out'}
            </Badge>
          </div>
          <CardDescription>
            Current user session and browser-persisted project briefs.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 pt-5 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="font-medium text-[#172033]">Active User</span>
              <span className="text-[#64748B]">
                {user.name} ({user.roleLabel})
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <span className="font-medium text-[#172033]">
                {isAuthenticated ? 'Synced Workspace Projects' : 'Saved Briefs in Browser'}
              </span>
              <span className="font-semibold text-[#172033]">
                {projects.length}
              </span>
            </div>
          </div>

          <p className="pt-1 leading-relaxed text-[#64748B]">
            {isAuthenticated
              ? 'Authenticated projects, analyses, clarification questions, answers, and briefs are persisted in Supabase PostgreSQL (protected by Row Level Security per Supabase user ID), with per-user browser localStorage kept as a temporary backup. '
              : 'Guest Demo projects are isolated in browser localStorage and never uploaded to Supabase. '}
            Gemini analysis runs through the Express backend using{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-[#172033]">
              GEMINI_API_KEY
            </code>{' '}
            in{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-[#172033]">
              server/.env
            </code>
            .
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
