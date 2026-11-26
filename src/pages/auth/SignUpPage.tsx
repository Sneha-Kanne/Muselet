import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/src/components/layout/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';

const signUpSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required.')
    .max(60, 'Display name must be 60 characters or fewer.'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(20, 'Username must be 20 characters or fewer.')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username may only contain letters, numbers, and underscores.'
    ),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
});

type SignUpValues = z.infer<typeof signUpSchema>;

interface SignUpPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (message: string) => void;
}

export function SignUpPage({
  isDark,
  onToggleTheme,
  onNotify,
}: SignUpPageProps) {
  const { user, loading, isConfigured, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      displayName: '',
      username: '',
      email: '',
      password: '',
    },
  });

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: SignUpValues) => {
    setServerError(null);

    if (!supabase || !isConfigured) {
      setServerError(
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured.'
      );
      return;
    }

    const normalizedUsername = values.username.toLowerCase();

    // Check username availability cleanly before creating auth user
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', normalizedUsername)
      .maybeSingle();

    if (existingProfile) {
      setServerError('That username is already taken. Please choose another.');
      return;
    }

    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: `${window.location.origin}/onboarding`,
        data: {
          username: normalizedUsername,
          display_name: values.displayName,
        },
      },
    });

    if (signUpError) {
      setServerError(signUpError.message);
      return;
    }

    const createdUser = authData.user;
    if (!createdUser) {
      setServerError('Unable to create your account right now. Please try again.');
      return;
    }

    // If a session is returned immediately, insert the profile row now and proceed to onboarding
    if (authData.session) {
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: createdUser.id,
        username: normalizedUsername,
        display_name: values.displayName,
      });

      if (profileError) {
        setServerError(profileError.message);
        return;
      }

      await refreshProfile();
      onNotify('Account created — let us finish your profile');
      navigate('/onboarding', { replace: true });
      return;
    }

    // Email confirmation is active in Supabase Auth settings
    setVerificationEmail(values.email);
    onNotify('Verification email sent');
  };

  return (
    <AuthLayout
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      footerNote={
        <span>
          Already have a desk?{' '}
          <Link
            to="/auth/signin"
            className="text-[var(--text-primary)] underline underline-offset-4"
          >
            Sign in
          </Link>
        </span>
      }
    >
      {verificationEmail ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-sm border border-[var(--border)] bg-[var(--bg-primary)]">
            <CheckCircle2 className="w-4 h-4 mt-0.5 text-[var(--accent-sage)] shrink-0" />
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Check your inbox
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                We sent a confirmation link to{' '}
                <strong className="text-[var(--text-primary)]">{verificationEmail}</strong>.
                Confirm your email and sign in to complete your writer profile.
              </p>
            </div>
          </div>
          <Link to="/auth/signin" className="block">
            <Button variant="primary" className="w-full">
              Go to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl text-[var(--text-primary)]">
              Create your account
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Claim your handle and open your private writing studio.
            </p>
          </div>

          {!isConfigured ? (
            <div
              role="status"
              className="p-3.5 rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-xs leading-relaxed text-[var(--text-secondary)]"
            >
              Supabase credentials are not detected in this browser preview. Set{' '}
              <code className="text-[var(--text-primary)]">VITE_SUPABASE_URL</code> and{' '}
              <code className="text-[var(--text-primary)]">VITE_SUPABASE_ANON_KEY</code>{' '}
              to connect live authentication.
            </div>
          ) : null}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-display-name"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Display name
              </label>
              <input
                id="signup-display-name"
                type="text"
                autoComplete="name"
                placeholder="Ananya Rao"
                {...register('displayName')}
                aria-invalid={Boolean(errors.displayName)}
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
              />
              {errors.displayName ? (
                <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                  {errors.displayName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-username"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Username
              </label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 text-sm text-[var(--text-muted)]"
                >
                  @
                </span>
                <input
                  id="signup-username"
                  type="text"
                  autoComplete="username"
                  placeholder="ananya_writes"
                  {...register('username')}
                  aria-invalid={Boolean(errors.username)}
                  className="w-full pl-8 pr-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
              {errors.username ? (
                <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                  {errors.username.message}
                </p>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">
                  3–20 characters · letters, numbers, and underscores
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="writer@example.com"
                {...register('email')}
                aria-invalid={Boolean(errors.email)}
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
              />
              {errors.email ? (
                <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-password"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                {...register('password')}
                aria-invalid={Boolean(errors.password)}
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
              />
              {errors.password ? (
                <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                  {errors.password.message}
                </p>
              ) : null}
            </div>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-sm border border-[var(--accent-terracotta)]/40 bg-[var(--bg-primary)] text-xs text-[var(--accent-terracotta)]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
