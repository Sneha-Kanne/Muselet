import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Feather,
  Folder,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Quote,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import type { DraftRow, FolderRow } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import type { ContentType } from '@/src/types/muselet';

function ContentTypeIcon({ type }: { type: ContentType }) {
  switch (type) {
    case 'poem':
      return <Feather className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.6} />;
    case 'story':
      return <BookOpen className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.6} />;
    case 'quote':
      return <Quote className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.6} />;
    case 'note':
    default:
      return <StickyNote className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.6} />;
  }
}

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface DraftsSidebarPaneProps {
  drafts: DraftRow[];
  folders: FolderRow[];
  currentDraftId: string | null;
  selectedFolderFilter: 'all' | 'unfiled' | string;
  loading: boolean;
  onSelectFilter: (filter: 'all' | 'unfiled' | string) => void;
  onSelectDraft: (id: string) => void;
  onCreateDraft: () => void;
  onCreateFolder: (name: string) => Promise<void>;
  onRenameDraft: (id: string, title: string) => Promise<void>;
  onAssignFolder: (draftId: string, folderId: string | null) => Promise<void>;
  onToggleArchive: (draft: DraftRow) => Promise<void>;
  onRequestDelete: (draft: DraftRow) => void;
  onCloseMobile?: () => void;
}

export function DraftsSidebarPane({
  drafts,
  folders,
  currentDraftId,
  selectedFolderFilter,
  loading,
  onSelectFilter,
  onSelectDraft,
  onCreateDraft,
  onCreateFolder,
  onRenameDraft,
  onAssignFolder,
  onToggleArchive,
  onRequestDelete,
  onCloseMobile,
}: DraftsSidebarPaneProps) {
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [menuDraftId, setMenuDraftId] = useState<string | null>(null);
  const [renamingDraftId, setRenamingDraftId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [archivedExpanded, setArchivedExpanded] = useState(false);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  useEffect(() => {
    const closeMenu = () => setMenuDraftId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const filteredDrafts = drafts.filter((d) => {
    if (selectedFolderFilter === 'all') return true;
    if (selectedFolderFilter === 'unfiled') return d.folder_id === null;
    return d.folder_id === selectedFolderFilter;
  });

  const activeDrafts = filteredDrafts.filter((d) => d.status === 'draft');
  const archivedDrafts = filteredDrafts.filter((d) => d.status === 'archived');

  const handleFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    await onCreateFolder(trimmed);
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const startRename = (draft: DraftRow) => {
    setRenamingDraftId(draft.id);
    setRenameValue(draft.title || 'Untitled');
    setMenuDraftId(null);
  };

  const commitRename = async (draftId: string) => {
    const trimmed = renameValue.trim() || 'Untitled';
    setRenamingDraftId(null);
    await onRenameDraft(draftId, trimmed);
  };

  const handleDropOnFolder = async (
    e: React.DragEvent,
    folderId: string | null
  ) => {
    e.preventDefault();
    setDragOverFolderId(null);
    const draftId = e.dataTransfer.getData('text/muselet-draft-id');
    if (draftId) {
      await onAssignFolder(draftId, folderId);
    }
  };

  const renderDraftItem = (draft: DraftRow) => {
    const isSelected = draft.id === currentDraftId;
    const isMenuOpen = menuDraftId === draft.id;
    const isRenaming = renamingDraftId === draft.id;
    const folderName = folders.find((f) => f.id === draft.folder_id)?.name;

    return (
      <div
        key={draft.id}
        draggable={!isRenaming}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/muselet-draft-id', draft.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenuDraftId(draft.id);
        }}
        className={cn(
          'group relative rounded-sm transition-colors duration-150',
          isSelected
            ? 'bg-[var(--bg-primary)] border border-[var(--border)]'
            : 'border border-transparent hover:bg-[var(--bg-primary)]/60'
        )}
      >
        {isRenaming ? (
          <div className="p-2.5">
            <input
              type="text"
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => void commitRename(draft.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void commitRename(draft.id);
                if (e.key === 'Escape') setRenamingDraftId(null);
              }}
              aria-label="Rename draft"
              className="w-full px-2 py-1 text-sm font-display rounded-sm border border-[var(--text-primary)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none"
            />
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2 px-3 py-2.5">
            <button
              type="button"
              onClick={() => {
                onSelectDraft(draft.id);
                onCloseMobile?.();
              }}
              className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ContentTypeIcon type={draft.content_type} />
                <span className="font-display text-sm text-[var(--text-primary)] truncate">
                  {draft.title || 'Untitled'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums truncate pl-5.5">
                {formatRelativeTime(draft.updated_at)}
                {' · '}
                {draft.word_count} words
                {folderName ? ` · ${folderName}` : ''}
              </p>
            </button>

            <button
              type="button"
              aria-label={`Actions for ${draft.title || 'Untitled'}`}
              onClick={(e) => {
                e.stopPropagation();
                setMenuDraftId(isMenuOpen ? null : draft.id);
              }}
              className={cn(
                'p-1 rounded-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]/60 transition-opacity cursor-pointer shrink-0',
                isMenuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
              )}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {isMenuOpen ? (
          <div
            role="menu"
            onClick={(e) => e.stopPropagation()}
            className="absolute right-2 top-9 z-30 w-48 border border-[var(--border)] bg-[var(--bg-primary)] rounded-sm shadow-lg py-1.5 text-xs"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => startRename(draft)}
              className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Rename</span>
            </button>

            {folders.length > 0 ? (
              <div className="px-3 py-1.5 border-y border-[var(--border)] my-1 space-y-1">
                <label
                  htmlFor={`folder-assign-${draft.id}`}
                  className="block text-[11px] text-[var(--text-muted)]"
                >
                  Move to folder
                </label>
                <select
                  id={`folder-assign-${draft.id}`}
                  value={draft.folder_id ?? ''}
                  onChange={(e) => {
                    const nextFolder = e.target.value || null;
                    setMenuDraftId(null);
                    void onAssignFolder(draft.id, nextFolder);
                  }}
                  className="w-full px-2 py-1 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                >
                  <option value="">Unfiled</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuDraftId(null);
                void onToggleArchive(draft);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              {draft.status === 'archived' ? (
                <>
                  <ArchiveRestore className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <span>Restore to drafts</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <span>Archive</span>
                </>
              )}
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuDraftId(null);
                onRequestDelete(draft);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 text-[var(--accent-terracotta)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <aside
      aria-label="Drafts and folders"
      className="h-full flex flex-col bg-[var(--bg-secondary)]/45 border-r border-[var(--border)]"
    >
      {/* Top Action */}
      <div className="p-4 border-b border-[var(--border)] flex items-center justify-between gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={onCreateDraft}
          className="flex-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Draft</span>
        </Button>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close drafts pane"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-6">
        {/* Folders Section */}
        <section className="space-y-2">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Folders
            </span>
            <button
              type="button"
              onClick={() => setCreatingFolder((prev) => !prev)}
              aria-label="New folder"
              title="New folder"
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creatingFolder ? (
            <form onSubmit={(e) => void handleFolderSubmit(e)} className="px-2 pb-1">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
                <Button type="submit" variant="secondary" size="sm">
                  Add
                </Button>
              </div>
            </form>
          ) : null}

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectFilter('all')}
              className={cn(
                'w-full px-2.5 py-1.5 text-xs rounded-sm flex items-center justify-between transition-colors cursor-pointer',
                selectedFolderFilter === 'all'
                  ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <span>All manuscripts</span>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {drafts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectFilter('unfiled')}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverFolderId('unfiled');
              }}
              onDragLeave={() => setDragOverFolderId(null)}
              onDrop={(e) => void handleDropOnFolder(e, null)}
              className={cn(
                'w-full px-2.5 py-1.5 text-xs rounded-sm flex items-center justify-between transition-colors cursor-pointer',
                selectedFolderFilter === 'unfiled'
                  ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                dragOverFolderId === 'unfiled' && 'ring-1 ring-[var(--accent-terracotta)]'
              )}
            >
              <span>Unfiled</span>
              <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {drafts.filter((d) => !d.folder_id).length}
              </span>
            </button>

            {folders.map((folder) => {
              const count = drafts.filter((d) => d.folder_id === folder.id).length;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onSelectFilter(folder.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverFolderId(folder.id);
                  }}
                  onDragLeave={() => setDragOverFolderId(null)}
                  onDrop={(e) => void handleDropOnFolder(e, folder.id)}
                  className={cn(
                    'w-full px-2.5 py-1.5 text-xs rounded-sm flex items-center justify-between gap-2 transition-colors cursor-pointer',
                    selectedFolderFilter === folder.id
                      ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    dragOverFolderId === folder.id &&
                      'ring-1 ring-[var(--accent-terracotta)]'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Folder className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Drafts Group */}
        <section className="space-y-1.5">
          <p className="px-2 text-[11px] font-medium text-[var(--text-muted)]">
            Drafts
          </p>

          {loading ? (
            <div className="px-2 py-2 space-y-4 skeleton-shimmer">
              {[78, 60, 88, 52].map((w, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div
                    className="h-3.5 rounded-sm bg-[var(--bg-tertiary)]"
                    style={{ width: `${w}%` }}
                  />
                  <div className="h-2.5 w-1/2 rounded-sm bg-[var(--bg-secondary)]" />
                </div>
              ))}
            </div>
          ) : activeDrafts.length === 0 ? (
            <p className="px-2 py-3 text-xs text-[var(--text-muted)] font-literary italic">
              No active drafts in this view.
            </p>
          ) : (
            <div className="space-y-1">{activeDrafts.map(renderDraftItem)}</div>
          )}
        </section>

        {/* Archived Group */}
        {archivedDrafts.length > 0 ? (
          <section className="space-y-1.5 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => setArchivedExpanded((prev) => !prev)}
              className="w-full px-2 py-1 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span>Archived ({archivedDrafts.length})</span>
              {archivedExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            {archivedExpanded ? (
              <div className="space-y-1">{archivedDrafts.map(renderDraftItem)}</div>
            ) : null}
          </section>
        ) : null}
      </div>
    </aside>
  );
}
