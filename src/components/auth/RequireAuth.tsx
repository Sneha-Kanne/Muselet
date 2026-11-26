import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isProfileComplete } from '@/src/contexts/AuthContext';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { useAuth } from '@/src/hooks/useAuth';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';

interface RequireAuthProps {
  requireCompleteProfile?: boolean;
  children?: React.ReactNode;
}

export function RequireAuth({
  requireCompleteProfile = true,
  children,
}: RequireAuthProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-6">
        <div className="w-full max-w-md border border-[var(--border)] bg-[var(--bg-secondary)]/45 p-8 rounded-sm space-y-4">
          <div className="flex items-center gap-2">
            <AppIcon size={24} className="shrink-0" />
            <p className="font-display text-xl text-[var(--text-primary)]">Muselet</p>
          </div>
          <LiterarySkeleton lines={3} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/signin" state={{ from: location.pathname }} replace />;
  }

  if (requireCompleteProfile && !isProfileComplete(profile)) {
    return <Navigate to="/onboarding" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
