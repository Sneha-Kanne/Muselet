import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CornerDownLeft,
  FileText,
  Home,
  Keyboard,
  Layout,
  Lightbulb,
  Moon,
  Music,
  Palette,
  PenTool,
  Plus,
  Search,
  Send,
  Settings,
  Sun,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow } from '@/src/lib/supabase/database.types';
import { useWritingStore } from '@/src/stores/useWritingStore';
import type { NotifyPayload } from '@/src/components/ui/Toast';
import { cn } from '@/src/lib/utils/cn';

interface CommandPaletteModalProps {
  isOpen: boolean;
  isDark: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  onNotify: (payload: NotifyPayload) => void;
}

interface PaletteItem {
  id: string;
  section: 'Actions' | 'Navigation' | 'Drafts';
  label: string;
  subtitle?: string;
  keywords: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  onSelect: () => void | Promise<void>;
}

function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const hay = target.toLowerCase();
  if (hay.includes(q)) return 100 - hay.indexOf(q);

  let qi = 0;
  let score = 0;
  let lastMatch = -1;
  for (let hi = 0; hi < hay.length && qi < q.length; hi++) {
    if (hay[hi] === q[qi]) {
      score += lastMatch === hi - 1 ? 6 : 2;
      lastMatch = hi;
      qi++;
    }
  }
  return qi === q.length ? score : 0;
}

export function CommandPaletteModal({
  isOpen,
  isDark,
  onClose,
  onToggleTheme,
  onOpenShortcuts,
  onNotify,
}: CommandPaletteModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const storeDrafts = useWritingStore((s) => s.drafts);
  const currentDraft = useWritingStore((s) => s.currentDraft);
  const upsertDraftInList = useWritingStore((s) => s.upsertDraftInList);
  const setCurrentDraft = useWritingStore((s) => s.setCurrentDraft);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [fetchedDrafts, setFetchedDrafts] = useState<DraftRow[]>([]);
  const [creatingDraft, setCreatingDraft] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  // Restore focus & lock scroll while open
  useEffect(() => {
    if (!isOpen) return;
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setSelectedIndex(0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      if (prevFocusedRef.current && document.contains(prevFocusedRef.current)) {
        prevFocusedRef.current.focus();
      }
    };
  }, [isOpen]);

  // Load drafts if user opens Command Palette outside Writing Studio
  useEffect(() => {
    if (!isOpen || !user || !supabase || storeDrafts.length > 0) return;

    let active = true;
    void supabase
      .from('drafts')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (active && data) {
          setFetchedDrafts(data);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen, user, storeDrafts.length]);

  const drafts = storeDrafts.length > 0 ? storeDrafts : fetchedDrafts;

  const handleNewDraft = async () => {
    if (!user || !supabase) {
      onClose();
      navigate('/auth/signin');
      return;
    }
    if (creatingDraft) return;
    setCreatingDraft(true);
    try {
      const { data, error } = await supabase
        .from('drafts')
        .insert({
          user_id: user.id,
          title: 'Untitled',
          content: '',
          content_type: 'poem',
          word_count: 0,
          status: 'draft',
        })
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to create draft.');
        return;
      }

      upsertDraftInList(data);
      setCurrentDraft(data);
      onClose();
      navigate(`/studio/writing/${data.id}`);
      onNotify('New draft created');
    } finally {
      setCreatingDraft(false);
    }
  };

  const handlePublishCurrentDraft = () => {
    onClose();
    if (location.pathname.startsWith('/studio/writing') && currentDraft) {
      window.dispatchEvent(new CustomEvent('muselet:open-publish'));
      return;
    }
    navigate('/studio/writing');
    onNotify('Open a draft in Writing Studio to publish');
  };

  const allItems: PaletteItem[] = useMemo(() => {
    const actions: PaletteItem[] = [
      {
        id: 'action-new-draft',
        section: 'Actions',
        label: creatingDraft ? 'Creating New Draft...' : 'New Draft',
        subtitle: 'Create a blank manuscript in Writing Studio',
        keywords: 'new draft create poem story blank write',
        icon: Plus,
        onSelect: handleNewDraft,
      },
      {
        id: 'action-publish',
        section: 'Actions',
        label: 'Publish Current Draft',
        subtitle: currentDraft
          ? `Publish “${currentDraft.title || 'Untitled'}” to a public reading page`
          : 'Open Writing Studio to publish a piece',
        keywords: 'publish share public reading page link',
        icon: Send,
        onSelect: handlePublishCurrentDraft,
      },
      {
        id: 'action-toggle-theme',
        section: 'Actions',
        label: isDark ? 'Switch to Rose Parchment Mode' : 'Switch to Velvet Noir Mode',
        subtitle: 'Toggle Rose Parchment (Light) & Velvet Noir (Dark) themes',
        keywords: 'toggle dark mode light theme appearance color rose velvet',
        icon: isDark ? Sun : Moon,
        onSelect: () => {
          onToggleTheme();
          onClose();
          onNotify(isDark ? 'Switched to Rose Parchment' : 'Switched to Velvet Noir');
        },
      },
      {
        id: 'action-shortcuts',
        section: 'Actions',
        label: 'Keyboard Shortcuts',
        subtitle: 'View all navigation and studio keybindings',
        keywords: 'keyboard shortcuts hotkeys help commands',
        shortcut: '?',
        icon: Keyboard,
        onSelect: () => {
          onClose();
          onOpenShortcuts();
        },
      },
    ];

    const navigation: PaletteItem[] = [
      {
        id: 'nav-dashboard',
        section: 'Navigation',
        label: 'Home Dashboard',
        subtitle: 'Overview & recent manuscripts',
        keywords: 'home dashboard overview main',
        shortcut: 'G H',
        icon: Home,
        onSelect: () => {
          onClose();
          navigate('/dashboard');
        },
      },
      {
        id: 'nav-writing',
        section: 'Navigation',
        label: 'Writing Studio',
        subtitle: 'Distraction-free editor & folders',
        keywords: 'write writing studio editor manuscript poem story',
        shortcut: 'G W',
        icon: PenTool,
        onSelect: () => {
          onClose();
          navigate('/studio/writing');
        },
      },
      {
        id: 'nav-carousel',
        section: 'Navigation',
        label: 'Carousel Design Studio',
        subtitle: 'Transform writing into 4:5 Instagram slides',
        keywords: 'carousel design slides instagram export artboard',
        shortcut: 'G C',
        icon: Layout,
        onSelect: () => {
          onClose();
          navigate('/studio/carousel');
        },
      },
      {
        id: 'nav-inspiration',
        section: 'Navigation',
        label: 'Inspiration Studio',
        subtitle: 'Prompts, imagery, and poetic sparks',
        keywords: 'inspiration muse prompts ai ideas',
        icon: Lightbulb,
        onSelect: () => {
          onClose();
          navigate('/studio/inspiration');
        },
      },
      {
        id: 'nav-analysis',
        section: 'Navigation',
        label: 'Writing Analysis',
        subtitle: 'Tone, cadence, and literary feedback',
        keywords: 'analysis critique feedback rhythm tone',
        icon: BarChart3,
        onSelect: () => {
          onClose();
          navigate('/studio/analysis');
        },
      },
      {
        id: 'nav-mood',
        section: 'Navigation',
        label: 'Mood & Music Studio',
        subtitle: 'Ambient soundscapes & captions',
        keywords: 'mood music audio ambient rain piano captions',
        icon: Music,
        onSelect: () => {
          onClose();
          navigate('/studio/mood');
        },
      },
      {
        id: 'nav-templates',
        section: 'Navigation',
        label: 'Template Gallery',
        subtitle: 'Browse curated carousel styles',
        keywords: 'templates gallery presets marketplace',
        icon: Palette,
        onSelect: () => {
          onClose();
          navigate('/templates');
        },
      },
      {
        id: 'nav-reading-pages',
        section: 'Navigation',
        label: 'Interactive Reading Pages',
        subtitle: 'Manage published reading rooms, highlights & visibility',
        keywords: 'reading pages published works highlights quotes',
        icon: BookOpen,
        onSelect: () => {
          onClose();
          navigate('/reading-pages');
        },
      },
      {
        id: 'nav-writer-space',
        section: 'Navigation',
        label: "Writer's Space",
        subtitle: 'Public author portfolio, collections & saved templates',
        keywords: 'writer space profile portfolio collections bio',
        icon: User,
        onSelect: () => {
          onClose();
          navigate('/writer-space');
        },
      },
      {
        id: 'nav-analytics',
        section: 'Navigation',
        label: 'Creator Analytics',
        subtitle: 'Reads, highlights, and quote shares',
        keywords: 'analytics stats metrics views highlights',
        icon: TrendingUp,
        onSelect: () => {
          onClose();
          navigate('/analytics');
        },
      },
      {
        id: 'nav-settings',
        section: 'Navigation',
        label: 'Settings',
        subtitle: 'Profile, handle, and preferences',
        keywords: 'settings account profile preferences handle',
        icon: Settings,
        onSelect: () => {
          onClose();
          navigate('/settings');
        },
      },
    ];

    const draftItems: PaletteItem[] = drafts.map((d) => ({
      id: `draft-${d.id}`,
      section: 'Drafts',
      label: d.title || 'Untitled',
      subtitle: `${d.content_type} · ${d.word_count} words${d.content ? ` — ${d.content.slice(0, 60).replace(/\s+/g, ' ')}` : ''}`,
      keywords: `${d.title || 'untitled'} ${d.content_type} ${d.content.slice(0, 140)}`,
      icon: FileText,
      onSelect: () => {
        onClose();
        navigate(`/studio/writing/${d.id}`);
      },
    }));

    return [...actions, ...navigation, ...draftItems];
  }, [
    creatingDraft,
    currentDraft,
    drafts,
    isDark,
    navigate,
    onClose,
    onNotify,
    onOpenShortcuts,
    onToggleTheme,
  ]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) {
      return allItems;
    }
    return allItems
      .map((item) => ({
        item,
        score: fuzzyScore(query, `${item.label} ${item.subtitle || ''} ${item.keywords}`),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = listRef.current?.querySelector(
      `[data-palette-index="${selectedIndex}"]`
    ) as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredItems[selectedIndex];
      if (target) {
        void target.onSelect();
      }
    }
  };

  // Group filtered items preserving display order
  const sections: Array<'Actions' | 'Navigation' | 'Drafts'> = [
    'Actions',
    'Navigation',
    'Drafts',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global command palette"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-black/45 backdrop-blur-md"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden animate-[routeFadeIn_150ms_ease-out]">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            data-editor-bare="true"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a studio, run an action, or search drafts..."
            aria-label="Search commands and drafts"
            className="flex-1 bg-transparent border-0 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          role="listbox"
          className="max-h-[55vh] overflow-y-auto py-2 px-2 space-y-3"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No matching commands or drafts for “{query}”.
            </div>
          ) : (
            sections.map((section) => {
              const sectionItems = filteredItems.filter(
                (i) => i.section === section
              );
              if (sectionItems.length === 0) return null;

              return (
                <div key={section} className="space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    {section}
                  </div>
                  {sectionItems.map((item) => {
                    const globalIdx = filteredItems.indexOf(item);
                    const active = globalIdx === selectedIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        data-palette-index={globalIdx}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        onClick={() => void item.onSelect()}
                        className={cn(
                          'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer',
                          active
                            ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/60'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={cn(
                              'w-4 h-4 shrink-0',
                              active
                                ? 'text-[var(--accent-terracotta)]'
                                : 'text-[var(--text-muted)]'
                            )}
                            strokeWidth={1.75}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                              {item.label}
                            </p>
                            {item.subtitle ? (
                              <p className="text-[11px] text-[var(--text-muted)] truncate">
                                {item.subtitle}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {item.shortcut ? (
                          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-muted)] shrink-0">
                            {item.shortcut}
                          </kbd>
                        ) : active ? (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg-secondary)]/45 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span className="font-mono hidden sm:inline">Muselet Palette</span>
        </div>
      </div>
    </div>
  );
}
