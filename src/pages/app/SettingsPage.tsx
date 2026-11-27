import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';
import { Button } from '@/src/components/ui/Button';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';

const settingsSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required.')
    .max(60, 'Display name must be 60 characters or fewer.'),
  tagline: z
    .string()
    .trim()
    .min(1, 'Tagline is required.')
    .max(100, 'Tagline must be 100 characters or fewer.'),
  bio: z
    .string()
    .trim()
    .min(1, 'Bio is required.')
    .max(280, 'Bio must be 280 characters or fewer.'),
});

type SettingsValues = z.infer<typeof settingsSchema>;

interface SettingsPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (message: string) => void;
}

export function SettingsPage({
  isDark,
  onToggleTheme,
  onNotify,
}: SettingsPageProps) {
  const { user, profile, setProfileState } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      displayName: profile?.display_name ?? '',
      tagline: profile?.tagline ?? '',
      bio: profile?.bio ?? '',
    },
  });

  const bioValue = watch('bio') ?? '';
  const taglineValue = watch('tagline') ?? '';

  const onSubmit = async (values: SettingsValues) => {
    setServerError(null);
    setSavedSuccess(false);

    if (!supabase || !user) {
      setServerError('You must be signed in to save profile settings.');
      return;
    }

    const metadata = user.user_metadata as { username?: string } | undefined;
    const fallbackBase =
      user.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') || 'writer';
    const resolvedUsername = (
      profile?.username ||
      metadata?.username ||
      `${fallbackBase.slice(0, 15)}_${user.id.slice(0, 4)}`
    ).toLowerCase();

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          username: resolvedUsername,
          display_name: values.displayName,
          tagline: values.tagline,
          bio: values.bio,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error) {
      setServerError(error.message);
      return;
    }

    if (data) {
      setProfileState(data);
    }

    setSavedSuccess(true);
    onNotify('Profile settings updated');
  };

  return (
    <div className="max-w-2xl space-y-10">
      {/* Appearance */}
      <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 rounded-xl p-6 md:p-8 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Studio Appearance
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Switch between Rose Parchment light mode and Velvet Noir dark mode.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PWAInstallButton />
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
        </div>
      </section>

      {/* Profile form */}
      <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 rounded-xl p-6 md:p-8 shadow-2xs">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="space-y-1 pb-4 border-b border-[var(--border)]">
            <h2 className="font-display text-xl text-[var(--text-primary)]">
              Writer Profile
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              @{profile?.username} · {user?.email}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Display name
            </label>
            <input
              id="settings-display-name"
              type="text"
              {...register('displayName')}
              className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            {errors.displayName ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {errors.displayName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="settings-tagline"
                className="font-medium text-[var(--text-secondary)]"
              >
                Tagline
              </label>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {taglineValue.length} / 100
              </span>
            </div>
            <input
              id="settings-tagline"
              type="text"
              maxLength={100}
              {...register('tagline')}
              className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            {errors.tagline ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {errors.tagline.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="settings-bio"
                className="font-medium text-[var(--text-secondary)]"
              >
                Bio
              </label>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {bioValue.length} / 280
              </span>
            </div>
            <textarea
              id="settings-bio"
              rows={4}
              maxLength={280}
              {...register('bio')}
              className="w-full resize-none px-3.5 py-2.5 text-sm leading-relaxed rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            {errors.bio ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {errors.bio.message}
              </p>
            ) : null}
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

          {savedSuccess ? (
            <div
              role="status"
              className="flex items-center gap-2 text-xs text-[var(--accent-sage)]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Changes saved to your profile.</span>
            </div>
          ) : null}

          <Button type="submit" variant="primary" loading={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save profile'}
          </Button>
        </form>
      </section>

      {/* Account Info */}
      <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 rounded-xl p-6 md:p-8 shadow-2xs space-y-4">
        <div className="space-y-1 pb-4 border-b border-[var(--border)]">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Account
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Your Muselet account details
          </p>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-xs text-[var(--text-secondary)] shrink-0">Username</dt>
            <dd className="font-mono text-xs text-[var(--text-primary)] bg-[var(--bg-primary)] border border-[var(--border)] px-2.5 py-1 rounded-sm">
              @{profile?.username || '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-xs text-[var(--text-secondary)] shrink-0">Email</dt>
            <dd className="text-xs text-[var(--text-primary)] font-mono truncate">
              {user?.email || '—'}
            </dd>
          </div>
          {profile?.username && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-xs text-[var(--text-secondary)] shrink-0">Public profile</dt>
              <dd>
                <a
                  href={`/${profile.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--accent-primary)] hover:underline underline-offset-4"
                >
                  {typeof window !== 'undefined' ? `${window.location.host}/` : '/'}{profile.username}
                </a>
              </dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
