import React, { createContext, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/src/lib/supabase/client';
import type { ProfileRow } from '@/src/lib/supabase/database.types';

export interface AuthContextValue {
  user: User | null;
  profile: ProfileRow | null;
  loading: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<ProfileRow | null>;
  setProfileState: (profile: ProfileRow | null) => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function isProfileComplete(profile: ProfileRow | null): boolean {
  if (!profile) return false;
  const hasBio = Boolean(profile.bio && profile.bio.trim().length > 0);
  const hasTagline = Boolean(profile.tagline && profile.tagline.trim().length > 0);
  return hasBio && hasTagline;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchOrEnsureProfile = useCallback(async (authUser: User): Promise<ProfileRow | null> => {
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      return null;
    }

    if (data) {
      setProfile(data);
      return data;
    }

    // Create initial profile row from user metadata if sign-up occurred with email confirmation enabled
    const metadata = authUser.user_metadata as {
      username?: string;
      display_name?: string;
    } | undefined;

    const rawBase =
      metadata?.username ||
      authUser.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '_') ||
      'writer';
    const cleanUsername = rawBase.slice(0, 16).padEnd(3, '_') + '_' + authUser.id.slice(0, 3);
    const candidateUsername = metadata?.username
      ? metadata.username.toLowerCase()
      : cleanUsername.toLowerCase();

    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        username: candidateUsername,
        display_name: metadata?.display_name || metadata?.username || 'Writer',
      })
      .select('*')
      .maybeSingle();

    if (!insertError && inserted) {
      setProfile(inserted);
      return inserted;
    }

    setProfile(null);
    return null;
  }, []);

  const refreshProfile = useCallback(async (): Promise<ProfileRow | null> => {
    if (!user) {
      setProfile(null);
      return null;
    }
    return fetchOrEnsureProfile(user);
  }, [user, fetchOrEnsureProfile]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
        } = await client.auth.getSession();

        if (!isMounted) return;

        const sessionUser = session?.user ?? null;
        setUser(sessionUser);

        if (sessionUser) {
          await fetchOrEnsureProfile(sessionUser);
        } else {
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void initializeAuth();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (nextUser) {
        setLoading(true);
        void fetchOrEnsureProfile(nextUser).finally(() => {
          if (isMounted) setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchOrEnsureProfile]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        setProfileState: setProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
