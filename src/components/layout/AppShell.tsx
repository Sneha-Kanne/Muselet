import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Command,
  Home,
  Keyboard,
  Layout,
  Lightbulb,
  LogOut,
  Menu,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Settings,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { PWAInstallButton } from '@/src/components/pwa/PWAInstallButton';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';
import { useAuth } from '@/src/hooks/useAuth';
import { cn } from '@/src/lib/utils/cn';
import { useWritingStore } from '@/src/stores/useWritingStore';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Home / Dashboard', shortLabel: 'Home', icon: Home },
  { to: '/studio/inspiration', label: 'Inspiration Studio', shortLabel: 'Inspire', icon: Lightbulb },
  { to: '/studio/writing', label: 'Writing Studio', shortLabel: 'Write', icon: PenTool },
  { to: '/studio/analysis', label: 'Writing Analysis', shortLabel: 'Analysis', icon: BarChart3 },
  { to: '/studio/carousel', label: 'Carousel Design Studio', shortLabel: 'Carousel', icon: Layout },
  { to: '/studio/mood', label: 'Mood & Music Studio', shortLabel: 'Mood', icon: Music },
  { to: '/templates', label: 'Template Gallery', shortLabel: 'Templates', icon: Palette },
  { to: '/reading', label: 'Interactive Reading Pages', shortLabel: 'Reading', icon: BookOpen },
  { to: '/space', label: "Writer's Space", shortLabel: 'Space', icon: User },
  { to: '/analytics', label: 'Creator Analytics', shortLabel: 'Analytics', icon: TrendingUp },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

function getRouteTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Home Dashboard';
  if (pathname === '/onboarding') return 'Profile Onboarding';
  if (pathname === '/studio/inspiration') return 'Inspiration Studio';
  if (pathname.startsWith('/studio/writing')) return 'Writing Studio';
  if (pathname.startsWith('/studio/analysis')) return 'Writing Analysis';
  if (pathname === '/studio/carousel') return 'Carousel Design Studio';
  if (pathname === '/studio/mood') return 'Mood & Music Studio';
  if (pathname === '/templates') return 'Template Gallery';
  if (pathname === '/reading' || pathname === '/reading-pages') return 'Interactive Reading Pages';
  if (pathname === '/space' || pathname === '/writer-space') return "Writer's Space";
  if (pathname === '/analytics') return 'Creator Analytics';
  if (pathname === '/settings') return 'Settings';
  return 'Muselet Studio';
}

function getSafeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(url)) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return url;
    }
    return null;
  } catch {
    return null;
  }
}

interface AppShellProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (message: string) => void;
  onOpenCommandPalette?: () => void;
  onOpenShortcuts?: () => void;
}

export function AppShell({
  isDark,
  onToggleTheme,
  onNotify,
  onOpenCommandPalette,
  onOpenShortcuts,
}: AppShellProps) {
  const { user, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isFocusMode = useWritingStore((s) => s.isFocusMode);

  const pageTitle = getRouteTitle(location.pathname);
  const displayName =
    profile?.display_name || profile?.username || user?.email?.split('@')[0] || 'Writer';
  const username = profile?.username ? `@${profile.username}` : user?.email ?? '';
  const safeAvatarUrl = getSafeImageUrl(profile?.avatar_url);
  const initials = displayName.slice(0, 2).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    onNotify('Signed out of Muselet');
    navigate('/auth/signin', { replace: true });
  };

  if (isFocusMode && location.pathname.startsWith('/studio/writing')) {
    return (
      <div className="paper-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="paper-grain min-h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop & Tablet Sidebar (visible from md breakpoint upward, collapsible) */}
      <aside
        aria-label="Workspace navigation"
        className={cn(
          'hidden md:flex shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--bg-secondary)]/45 sticky top-0 h-screen transition-[width] duration-200',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Logo at top */}
          <div
            className={cn(
              'h-16 flex items-center border-b border-[var(--border)] shrink-0',
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-5'
            )}
          >
            {!sidebarCollapsed ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
              >
                <AppIcon size={26} className="shrink-0" />
                <span>Muselet</span>
              </Link>
            ) : (
              <Link
                to="/dashboard"
                aria-label="Muselet Dashboard"
                title="Muselet"
                className="inline-flex items-center justify-center"
              >
                <AppIcon size={24} className="shrink-0" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {/* 11 Navigation Links */}
          <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 py-2.5 text-sm rounded-lg transition-all duration-150 whitespace-nowrap',
                      sidebarCollapsed ? 'justify-center px-2' : 'justify-start px-3.5',
                      isActive
                        ? 'bg-[var(--accent-brand)]/14 text-[var(--text-primary)] font-medium ring-1 ring-[var(--accent-brand)]/30 shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)]/70'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0 transition-colors',
                          isActive ? 'text-[var(--accent-primary)]' : ''
                        )}
                        strokeWidth={1.75}
                      />
                      {!sidebarCollapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Sign Out */}
        <div className="p-3.5 border-t border-[var(--border)] space-y-3 shrink-0">
          <Link
            to={profile?.username ? `/@${profile.username}` : '/settings'}
            title="View public author profile"
            className={cn(
              'flex items-center gap-3 p-1.5 -mx-1.5 rounded-sm hover:bg-[var(--bg-primary)] transition-colors',
              sidebarCollapsed ? 'justify-center' : 'justify-start'
            )}
          >
            <div className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] overflow-hidden flex items-center justify-center shrink-0">
              {safeAvatarUrl ? (
                <img
                  src={safeAvatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xs text-[var(--text-secondary)]">
                  {initials}
                </span>
              )}
            </div>
            {!sidebarCollapsed ? (
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {username}
                </p>
              </div>
            ) : null}
          </Link>

          {!sidebarCollapsed ? (
            <PWAInstallButton className="w-full justify-start" />
          ) : null}

          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Sign out"
            aria-label="Sign out"
            className={cn(
              'w-full flex items-center gap-2.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] rounded-sm transition-colors cursor-pointer',
              sidebarCollapsed ? 'justify-center px-2' : 'justify-start px-3'
            )}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            {!sidebarCollapsed ? <span>Sign out</span> : null}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile workspace menu"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-primary)] border-r border-[var(--border)] flex flex-col justify-between p-4">
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-2 font-display text-2xl font-semibold text-[var(--text-primary)]"
                >
                  <AppIcon size={26} className="shrink-0" />
                  <span>Muselet</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-lg transition-all',
                          isActive
                            ? 'bg-[var(--accent-brand)]/14 text-[var(--text-primary)] font-medium ring-1 ring-[var(--accent-brand)]/30'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/70'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={cn(
                              'w-4 h-4 shrink-0',
                              isActive ? 'text-[var(--accent-primary)]' : ''
                            )}
                            strokeWidth={1.75}
                          />
                          <span>{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0">
        <header className="sticky top-0 z-20 h-16 border-b border-[var(--border)] bg-[var(--bg-primary)]/95 backdrop-blur-sm px-5 md:px-10 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center -ml-2 text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] rounded-sm cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-xl md:text-2xl tracking-tight text-[var(--text-primary)] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Command Palette (Cmd/Ctrl + K)"
                aria-label="Open Command Palette"
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-secondary)]/55 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
              >
                <Command className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden md:inline-block px-1 py-0.5 text-[10px] font-mono rounded border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-muted)]">
                  ⌘K
                </kbd>
              </button>
            ) : null}

            {onOpenShortcuts ? (
              <button
                type="button"
                onClick={onOpenShortcuts}
                title="Keyboard Shortcuts (?)"
                aria-label="Keyboard Shortcuts"
                className="hidden sm:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            ) : null}

            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          </div>
        </header>

        <main className="flex-1 px-5 py-8 md:px-10 md:py-10">
          <div key={location.pathname} className="mx-auto max-w-[1160px] route-fade-in">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation (<= 15% height) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 md:hidden h-14 border-t border-[var(--border)] bg-[var(--bg-primary)]/95 backdrop-blur-sm grid grid-cols-5"
      >
        {NAV_ITEMS.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors',
                  isActive
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-muted)]'
                )
              }
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
