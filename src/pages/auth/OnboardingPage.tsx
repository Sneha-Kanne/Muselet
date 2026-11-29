import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Upload, User } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { isProfileComplete } from '@/src/contexts/AuthContext';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';

const onboardingSchema = z.object({
  tagline: z
    .string()
    .trim()
    .min(1, 'Please add a short tagline.')
    .max(100, 'Tagline must be 100 characters or fewer.'),
  bio: z
    .string()
    .trim()
    .min(1, 'Please share a brief bio.')
    .max(280, 'Bio must be 280 characters or fewer.'),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

interface OnboardingPageProps {
  onNotify: (message: string) => void;
}

export function OnboardingPage({ onNotify }: OnboardingPageProps) {
  const { user, profile, refreshProfile, setProfileState } = useAuth();
  const navigate = useNavigate();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile?.avatar_url ?? null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      tagline: profile?.tagline ?? '',
      bio: profile?.bio ?? '',
    },
  });

  const taglineValue = watch('tagline') ?? '';
  const bioValue = watch('bio') ?? '';

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  if (isProfileComplete(profile)) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleAvatarSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Please upload a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setUploadError('Avatar must be smaller than 2 MB.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setAvatarFile(file);
    setAvatarPreview(previewUrl);
  };

  const onSubmit = async (values: OnboardingValues) => {
    setServerError(null);
    setUploadError(null);

    if (!supabase || !user) {
      setServerError('You must be signed in to complete your profile.');
      return;
    }

    let finalAvatarUrl: string | null = profile?.avatar_url ?? null;

    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
      const storagePath = `${user.id}/avatar-${Date.now()}.${safeExt}`;

      const { error: storageError } = await supabase.storage
        .from('carousel-assets')
        .upload(storagePath, avatarFile, {
          upsert: true,
          contentType: avatarFile.type,
        });

      if (storageError) {
        setServerError(`Avatar upload failed: ${storageError.message}`);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('carousel-assets')
        .getPublicUrl(storagePath);

      finalAvatarUrl = publicUrlData.publicUrl;
    }

    const metadata = user.user_metadata as {
      username?: string;
      display_name?: string;
    } | undefined;

    const fallbackBase =
      user.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') || 'writer';
    const resolvedUsername = (
      profile?.username ||
      metadata?.username ||
      `${fallbackBase.slice(0, 15)}_${user.id.slice(0, 4)}`
    ).toLowerCase();

    const resolvedDisplayName =
      profile?.display_name || metadata?.display_name || resolvedUsername;

    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          username: resolvedUsername,
          display_name: resolvedDisplayName,
          tagline: values.tagline,
          bio: values.bio,
          avatar_url: finalAvatarUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (updateError) {
      setServerError(updateError.message);
      return;
    }

    if (updatedProfile) {
      setProfileState(updatedProfile);
    } else {
      await refreshProfile();
    }

    onNotify('Profile complete — welcome to your studio');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="mx-auto max-w-lg py-4">
      <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/55 rounded-sm p-8 md:p-10">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="space-y-1 pb-4 border-b border-[var(--border)]">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">
              Introduce yourself as a writer
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Add a tagline and short bio for your reading rooms and author page.
            </p>
          </div>

        {/* Optional Avatar Upload */}
        <div className="flex items-center gap-4 pt-1">
          <div className="w-16 h-16 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] overflow-hidden flex items-center justify-center shrink-0">
            {avatarPreview ? (
              <img
                src={avatarPreview}
                alt="Selected avatar preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-6 h-6 text-[var(--text-muted)]" strokeWidth={1.5} />
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-avatar"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{avatarPreview ? 'Change portrait' : 'Upload avatar (optional)'}</span>
            </label>
            <input
              id="onboarding-avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarSelection}
              className="sr-only"
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              JPG, PNG, or WebP · max 2 MB
            </p>
            {uploadError ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {uploadError}
              </p>
            ) : null}
          </div>
        </div>

        {/* Tagline */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="onboarding-tagline"
              className="font-medium text-[var(--text-secondary)]"
            >
              Tagline
            </label>
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {taglineValue.length} / 100
            </span>
          </div>
          <input
            id="onboarding-tagline"
            type="text"
            maxLength={100}
            placeholder="Poet & nocturnal essayist writing from Hyderabad"
            {...register('tagline')}
            aria-invalid={Boolean(errors.tagline)}
            className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
          />
          {errors.tagline ? (
            <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
              {errors.tagline.message}
            </p>
          ) : null}
        </div>

        {/* Bio */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="onboarding-bio"
              className="font-medium text-[var(--text-secondary)]"
            >
              Writer bio
            </label>
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {bioValue.length} / 280
            </span>
          </div>
          <textarea
            id="onboarding-bio"
            rows={4}
            maxLength={280}
            placeholder="I write quiet poems about monsoon evenings, coastal trains, and unmailed letters."
            {...register('bio')}
            aria-invalid={Boolean(errors.bio)}
            className="w-full resize-none px-3.5 py-2.5 text-sm leading-relaxed rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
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

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={isSubmitting}
        >
          {isSubmitting ? 'Saving profile...' : 'Complete profile'}
        </Button>
      </form>
      </div>
    </div>
  );
}
