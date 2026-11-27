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
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--accent-brand)]/10 border border-[var(--accent-brand)]/20 mx-auto">
            <AppIcon size={32} />
          </div>
          <div className="space-y-1">
            <p className="font-display text-xl text-[var(--text-primary)]">Muselet</p>
            <p className="text-xs text-[var(--text-muted)]">Opening your creative desk…</p>
          </div>
          <div className="max-w-xs mx-auto">
            <LiterarySkeleton lines={3} />
          </div>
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
