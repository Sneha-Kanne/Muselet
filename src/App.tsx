import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { RequireAuth } from '@/src/components/auth/RequireAuth';
import { CommandPaletteModal } from '@/src/components/features/command/CommandPaletteModal';
import { KeyboardShortcutsModal } from '@/src/components/features/command/KeyboardShortcutsModal';
import { AppShell } from '@/src/components/layout/AppShell';
import { OfflineBanner } from '@/src/components/pwa/PWAInstallButton';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import {
  type NotifyPayload,
  ToastContainer,
  type ToastMessage,
} from '@/src/components/ui/Toast';
import { useGlobalShortcuts } from '@/src/hooks/useGlobalShortcuts';
import { LandingPage } from '@/src/pages/LandingPage';
import { SignInPage } from '@/src/pages/auth/SignInPage';
import { SignUpPage } from '@/src/pages/auth/SignUpPage';
import { OnboardingPage } from '@/src/pages/auth/OnboardingPage';
import { DashboardPage } from '@/src/pages/app/DashboardPage';
import { WritingDraftPage } from '@/src/pages/app/WritingDraftPage';
import { SettingsPage } from '@/src/pages/app/SettingsPage';
import { PublicReadingPage } from '@/src/pages/public/PublicReadingPage';
import { PublicAuthorProfilePage } from '@/src/pages/public/PublicAuthorProfilePage';
import { NotFoundPage } from '@/src/pages/NotFoundPage';

const InspirationStudioPage = React.lazy(() =>
  import('@/src/pages/app/InspirationStudioPage').then((m) => ({ default: m.InspirationStudioPage }))
);
const WritingAnalysisPage = React.lazy(() =>
  import('@/src/pages/app/WritingAnalysisPage').then((m) => ({ default: m.WritingAnalysisPage }))
);
const MoodMusicStudioPage = React.lazy(() =>
  import('@/src/pages/app/MoodMusicStudioPage').then((m) => ({ default: m.MoodMusicStudioPage }))
);
const CarouselStudioPage = React.lazy(() =>
  import('@/src/pages/app/CarouselStudioPage').then((m) => ({ default: m.CarouselStudioPage }))
);
const TemplateGalleryPage = React.lazy(() =>
  import('@/src/pages/app/TemplateGalleryPage').then((m) => ({ default: m.TemplateGalleryPage }))
);
const AnalyticsPage = React.lazy(() =>
  import('@/src/pages/app/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const ReadingPagesPage = React.lazy(() =>
  import('@/src/pages/app/ReadingPagesPage').then((m) => ({ default: m.ReadingPagesPage }))
);
const WriterSpacePage = React.lazy(() =>
  import('@/src/pages/app/WriterSpacePage').then((m) => ({ default: m.WriterSpacePage }))
);

function RouteFadeContainer({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="route-fade-in">
      {children}
    </div>
  );
}

interface GlobalStudioControlsProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (payload: NotifyPayload) => void;
  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shortcutsOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

function GlobalStudioControls({
  isDark,
  onToggleTheme,
  onNotify,
  paletteOpen,
  setPaletteOpen,
  shortcutsOpen,
  setShortcutsOpen,
}: GlobalStudioControlsProps) {
  const { pendingChord } = useGlobalShortcuts({
    onTogglePalette: () => setPaletteOpen((prev) => !prev),
    onOpenShortcuts: () => setShortcutsOpen(true),
    isPaletteOpen: paletteOpen,
    isShortcutsOpen: shortcutsOpen,
  });

  return (
    <>
      {pendingChord === 'g' ? (
        <div
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 right-5 z-[65] px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)]/95 backdrop-blur-sm shadow-lg text-xs font-mono text-[var(--text-primary)] flex items-center gap-2"
        >
          <kbd className="px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--bg-secondary)]">
            G
          </kbd>
          <span className="text-[var(--text-muted)]">→ H Home · W Write · C Carousel</span>
        </div>
      ) : null}

      <CommandPaletteModal
        isOpen={paletteOpen}
        isDark={isDark}
        onClose={() => setPaletteOpen(false)}
        onToggleTheme={onToggleTheme}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onNotify={onNotify}
      />

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <OfflineBanner />
    </>
  );
}

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('muselet-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialDark = saved ? saved === 'dark' : prefersDark;
    setIsDark(initialDark);
    document.documentElement.classList.toggle('dark', initialDark);
  }, []);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/ai-health');
        const data = (await res.json()) as {
          ok?: boolean;
          model?: string;
          error?: string;
        };
        if (!active) return;
        if (res.ok && data.ok) {
          console.info('[AI Health]', data);
        } else {
          console.error('[AI Health] Failed:', data);
        }
      } catch (err) {
        if (!active) return;
        console.error('[AI Health] Request error:', err);
      }
    };
    void checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      window.localStorage.setItem('muselet-theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const handleNotify = useCallback((payload: NotifyPayload) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const normalized =
      typeof payload === 'string' ? { text: payload } : payload;
    const duration = normalized.durationMs ?? (normalized.action ? 7000 : 3200);

    setToasts((prev) => [
      ...prev,
      { id, text: normalized.text, action: normalized.action },
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, duration);
  }, []);

  const handleDismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <Suspense
            fallback={
              <div className="min-h-screen bg-[var(--bg-primary)] p-10 flex items-center justify-center">
                <div className="max-w-md w-full space-y-4">
                  <LiterarySkeleton lines={6} />
                </div>
              </div>
            }
          >
            <Routes>
              {/* Public landing & auth */}
              <Route
                path="/"
                element={
                  <RouteFadeContainer>
                    <LandingPage
                      isDark={isDark}
                      onToggleTheme={handleToggleTheme}
                      onNotify={handleNotify}
                    />
                  </RouteFadeContainer>
                }
              />
              <Route
                path="/auth/signin"
                element={
                  <SignInPage
                    isDark={isDark}
                    onToggleTheme={handleToggleTheme}
                    onNotify={handleNotify}
                  />
                }
              />
              <Route
                path="/auth/signup"
                element={
                  <SignUpPage
                    isDark={isDark}
                    onToggleTheme={handleToggleTheme}
                    onNotify={handleNotify}
                  />
                }
              />

              {/* Onboarding route */}
              <Route element={<RequireAuth requireCompleteProfile={false} />}>
                <Route
                  element={
                    <AppShell
                      isDark={isDark}
                      onToggleTheme={handleToggleTheme}
                      onNotify={handleNotify}
                      onOpenCommandPalette={() => setPaletteOpen(true)}
                      onOpenShortcuts={() => setShortcutsOpen(true)}
                    />
                  }
                >
                  <Route
                    path="/onboarding"
                    element={<OnboardingPage onNotify={handleNotify} />}
                  />
                </Route>
              </Route>

              {/* Protected App Shell routes */}
              <Route element={<RequireAuth requireCompleteProfile={true} />}>
                <Route
                  element={
                    <AppShell
                      isDark={isDark}
                      onToggleTheme={handleToggleTheme}
                      onNotify={handleNotify}
                      onOpenCommandPalette={() => setPaletteOpen(true)}
                      onOpenShortcuts={() => setShortcutsOpen(true)}
                    />
                  }
                >
                  <Route
                    path="/dashboard"
                    element={<DashboardPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/inspiration"
                    element={<InspirationStudioPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/writing"
                    element={<WritingDraftPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/writing/:id"
                    element={<WritingDraftPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/analysis"
                    element={<WritingAnalysisPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/analysis/:id"
                    element={<WritingAnalysisPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/studio/carousel"
                    element={
                      <CarouselStudioPage
                        onNotify={handleNotify}
                        isDark={isDark}
                        onToggleTheme={handleToggleTheme}
                      />
                    }
                  />
                  <Route
                    path="/studio/carousel/:draftId"
                    element={
                      <CarouselStudioPage
                        onNotify={handleNotify}
                        isDark={isDark}
                        onToggleTheme={handleToggleTheme}
                      />
                    }
                  />
                  <Route
                    path="/studio/mood"
                    element={<MoodMusicStudioPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/templates"
                    element={<TemplateGalleryPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/gallery"
                    element={<Navigate to="/templates" replace />}
                  />
                  <Route
                    path="/reading"
                    element={<ReadingPagesPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/reading-pages"
                    element={<ReadingPagesPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/space"
                    element={<WriterSpacePage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/writer-space"
                    element={<WriterSpacePage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/analytics"
                    element={<AnalyticsPage onNotify={handleNotify} />}
                  />
                  <Route
                    path="/settings"
                    element={
                      <SettingsPage
                        isDark={isDark}
                        onToggleTheme={handleToggleTheme}
                        onNotify={handleNotify}
                      />
                    }
                  />
                </Route>
              </Route>

              {/* Public Reading & Author Profile routes */}
              <Route
                path="/read/:username/:slug"
                element={
                  <RouteFadeContainer>
                    <PublicReadingPage
                      isDark={isDark}
                      onToggleTheme={handleToggleTheme}
                      onNotify={handleNotify}
                    />
                  </RouteFadeContainer>
                }
              />
              <Route
                path="/:username"
                element={
                  <RouteFadeContainer>
                    <PublicAuthorProfilePage
                      isDark={isDark}
                      onToggleTheme={handleToggleTheme}
                    />
                  </RouteFadeContainer>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>

          <GlobalStudioControls
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            onNotify={handleNotify}
            paletteOpen={paletteOpen}
            setPaletteOpen={setPaletteOpen}
            shortcutsOpen={shortcutsOpen}
            setShortcutsOpen={setShortcutsOpen}
          />

          <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
