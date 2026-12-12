import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/hooks/useAuth';

/**
 * Guards /app/* workspace routes:
 * - Waits for initial Supabase session restoration to avoid dashboard flickering.
 * - Allows both authenticated Supabase users and active Guest Demo sessions.
 * - Redirects unauthenticated visitors ('none') to /login.
 */
export function ProtectedRoute() {
  const { mode, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-6 py-5 shadow-[var(--shadow-card)]">
          <LoadingSpinner size="md" />
          <p className="text-xs font-medium text-[#64748B]">
            Checking workspace session...
          </p>
        </div>
      </div>
    );
  }

  if (mode === 'none') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

/**
 * Redirects already-authenticated Supabase users away from /login or /signup
 * to the workspace while keeping auth pages accessible to guests and visitors.
 */
export function RedirectIfAuthenticated({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-6 py-5 shadow-[var(--shadow-card)]">
          <LoadingSpinner size="md" />
          <p className="text-xs font-medium text-[#64748B]">
            Restoring account session...
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
}
