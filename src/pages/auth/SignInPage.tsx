import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { AuthLayout } from '@/src/components/layout/AuthLayout';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';

const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string(),
});

type SignInValues = z.infer<typeof signInSchema>;

interface SignInPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (message: string) => void;
}

export function SignInPage({
  isDark,
  onToggleTheme,
  onNotify,
}: SignInPageProps) {
  const { user, loading, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [magicLinkSentTo, setMagicLinkSentTo] = useState<string | null>(null);
  const [sendingMagicLink, setSendingMagicLink] = useState(false);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onPasswordSignIn = async (values: SignInValues) => {
    setServerError(null);
    setPasswordError(null);
    setMagicLinkSentTo(null);

    if (!values.password || values.password.length < 8) {
      setPasswordError('Enter your password (at least 8 characters).');
      return;
    }

    if (!supabase || !isConfigured) {
      setServerError(
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured.'
      );
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    onNotify('Welcome back to Muselet');
    navigate(redirectTo, { replace: true });
  };

  const handleMagicLink = async () => {
    setServerError(null);
    setPasswordError(null);
    setMagicLinkSentTo(null);

    const isEmailValid = await trigger('email');
    if (!isEmailValid) return;

    if (!supabase || !isConfigured) {
      setServerError(
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured.'
      );
      return;
    }

    const email = getValues('email').trim();
    setSendingMagicLink(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      setMagicLinkSentTo(email);
      onNotify('Magic sign-in link sent');
    } finally {
      setSendingMagicLink(false);
    }
  };

  return (
    <AuthLayout
      isDark={isDark}
      onToggleTheme={onToggleTheme}
      footerNote={
        <span>
          New to Muselet?{' '}
          <Link
            to="/auth/signup"
            className="text-[var(--text-primary)] underline underline-offset-4"
          >
            Create an account
          </Link>
        </span>
      }
    >
      <form
        onSubmit={handleSubmit(onPasswordSignIn)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Sign in to your desk
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Continue with your password or request a one-click email link.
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
            to enable authentication.
          </div>
        ) : null}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signin-email"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Email
            </label>
            <input
              id="signin-email"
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
              htmlFor="signin-password"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              {...register('password')}
              aria-invalid={Boolean(passwordError)}
              className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            {passwordError ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {passwordError}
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

        {magicLinkSentTo ? (
          <div
            role="status"
            className="flex items-start gap-2.5 p-3.5 rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-xs text-[var(--text-secondary)]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-sage)]" />
            <span>
              Magic link sent to{' '}
              <strong className="text-[var(--text-primary)]">{magicLinkSentTo}</strong>.
              Open the link in your inbox to enter your studio.
            </span>
          </div>
        ) : null}

        <div className="space-y-2.5 pt-1">
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={isSubmitting}
            disabled={sendingMagicLink}
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            loading={sendingMagicLink}
            disabled={isSubmitting}
            onClick={() => void handleMagicLink()}
          >
            {!sendingMagicLink ? <Mail className="w-3.5 h-3.5" /> : null}
            <span>
              {sendingMagicLink ? 'Sending magic link...' : 'Send magic link'}
            </span>
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
