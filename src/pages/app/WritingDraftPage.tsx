import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DeleteDraftModal } from '@/src/components/features/editor/DeleteDraftModal';
import { DraftsSidebarPane } from '@/src/components/features/editor/DraftsSidebarPane';
import { EditorCanvasPane } from '@/src/components/features/editor/EditorCanvasPane';
import { VersionHistoryModal } from '@/src/components/features/editor/VersionHistoryModal';
import { PublishWorkModal } from '@/src/components/features/publishing/PublishWorkModal';
import type { NotifyPayload } from '@/src/components/ui/Toast';
import { useAuth } from '@/src/hooks/useAuth';
import { useDebounce } from '@/src/hooks/useDebounce';
import {
  DEFAULT_DRAFT_FORMATTING,
  loadCachedDraftFormatting,
  normalizeDraftFormatting,
  saveCachedDraftFormatting,
  serializeDraftFormatting,
} from '@/src/lib/editor/draftFormatting';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow, DraftVersionRow } from '@/src/lib/supabase/database.types';
import { countWords, useWritingStore } from '@/src/stores/useWritingStore';
import type { ContentType, DraftFormatting } from '@/src/types/muselet';

interface WritingDraftPageProps {
  onNotify: (payload: NotifyPayload) => void;
}

export function WritingDraftPage({ onNotify }: WritingDraftPageProps) {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const {
    drafts,
    folders,
    currentDraft,
    versions,
    saveStatus,
    isFocusMode,
    selectedFolderFilter,
    loadingList,
    setDrafts,
    upsertDraftInList,
    removeDraftFromList,
    setFolders,
    addFolderToList,
    setCurrentDraft,
    updateCurrentDraftFields,
    setVersions,
    prependVersion,
    setSaveStatus,
    setFocusMode,
    setSelectedFolderFilter,
    setLoadingList,
  } = useWritingStore();

  const [mobilePaneOpen, setMobilePaneOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [savingVersion, setSavingVersion] = useState(false);
  const [creatingDraft, setCreatingDraft] = useState(false);
  const [draftToDelete, setDraftToDelete] = useState<DraftRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Track last saved content to avoid redundant network writes
  const lastSavedSnapshotRef = useRef<{
    id: string;
    title: string;
    content: string;
    content_type: ContentType;
    formattingKey: string;
  } | null>(null);
  const lastVersionedContentRef = useRef<string>('');

  const hydrateDraftFormatting = useCallback((row: DraftRow): DraftRow => {
    const resolved = row.formatting
      ? normalizeDraftFormatting(row.formatting)
      : loadCachedDraftFormatting(row.id) ?? { ...DEFAULT_DRAFT_FORMATTING };
    return {
      ...row,
      formatting: serializeDraftFormatting(resolved),
    };
  }, []);

  // Debounce atomic draft snapshot (2.5s after user stops typing) so switching drafts never cross-writes
  const debouncedDraftSnapshot = useDebounce(
    currentDraft
      ? {
          id: currentDraft.id,
          title: currentDraft.title,
          content: currentDraft.content,
          content_type: currentDraft.content_type,
          formatting: currentDraft.formatting ?? serializeDraftFormatting(DEFAULT_DRAFT_FORMATTING),
          formattingKey: JSON.stringify(
            normalizeDraftFormatting(currentDraft.formatting)
          ),
        }
      : null,
    2500
  );

  // Exit Focus Mode on Escape key or route unmount
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFocusMode) {
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [isFocusMode, setFocusMode]);

  useEffect(() => {
    return () => {
      setFocusMode(false);
    };
  }, [setFocusMode]);

  // Load drafts and folders on mount
  useEffect(() => {
    const client = supabase;
    if (!client || !user) {
      setLoadingList(false);
      return;
    }

    let isMounted = true;

    const loadWorkspace = async () => {
      setLoadingList(true);
      try {
        const [draftsRes, foldersRes] = await Promise.all([
          client
            .from('drafts')
            .select('*')
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false }),
          client
            .from('folders')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true }),
        ]);

        if (!isMounted) return;

        if (draftsRes.error) {
          onNotify(`Failed to load drafts: ${draftsRes.error.message}`);
        } else {
          setDrafts((draftsRes.data ?? []).map(hydrateDraftFormatting));
        }

        if (foldersRes.error) {
          onNotify(`Failed to load folders: ${foldersRes.error.message}`);
        } else {
          setFolders(foldersRes.data ?? []);
        }
      } finally {
        if (isMounted) setLoadingList(false);
      }
    };

    void loadWorkspace();

    return () => {
      isMounted = false;
    };
  }, [user, onNotify, setDrafts, setFolders, setLoadingList]);

  // Persist a draft immediately to Supabase using upsert
  const persistDraftNow = useCallback(
    async (draftToSave: DraftRow) => {
      if (!supabase || !user) return;
      setSaveStatus('saving');

      const computedWords = countWords(draftToSave.content);
      const nowIso = new Date().toISOString();
      const normalizedFormatting = normalizeDraftFormatting(draftToSave.formatting);
      const serializedFormatting = serializeDraftFormatting(normalizedFormatting);
      saveCachedDraftFormatting(draftToSave.id, normalizedFormatting);

      const basePayload = {
        id: draftToSave.id,
        user_id: user.id,
        title: draftToSave.title.trim() || 'Untitled',
        content: draftToSave.content,
        content_type: draftToSave.content_type,
        folder_id: draftToSave.folder_id,
        status: draftToSave.status,
        word_count: computedWords,
        updated_at: nowIso,
      };

      let { data, error } = await supabase
        .from('drafts')
        .upsert(
          {
            ...basePayload,
            formatting: serializedFormatting,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      // If remote Supabase hasn't applied the formatting column migration yet, retry without it
      if (error && /formatting/i.test(error.message)) {
        const retry = await supabase
          .from('drafts')
          .upsert(basePayload, { onConflict: 'id' })
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        setSaveStatus('error');
        onNotify(`Autosave failed: ${error.message}`);
        return;
      }

      if (data) {
        const hydrated = hydrateDraftFormatting({
          ...data,
          formatting: data.formatting ?? serializedFormatting,
        });
        lastSavedSnapshotRef.current = {
          id: hydrated.id,
          title: draftToSave.title,
          content: hydrated.content,
          content_type: hydrated.content_type,
          formattingKey: JSON.stringify(normalizedFormatting),
        };
        upsertDraftInList(hydrated);
        setSaveStatus('saved');
      }
    },
    [user, onNotify, setSaveStatus, upsertDraftInList, hydrateDraftFormatting]
  );

  // Gently fade out the "Saved" indicator after 3.5 seconds
  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = window.setTimeout(() => {
      if (useWritingStore.getState().saveStatus === 'saved') {
        setSaveStatus('idle');
      }
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [saveStatus, setSaveStatus]);

  // Sync URL :id -> currentDraft
  useEffect(() => {
    const client = supabase;
    if (!id) {
      setCurrentDraft(null);
      lastSavedSnapshotRef.current = null;
      return;
    }

    const fromStore = drafts.find((d) => d.id === id);
    if (fromStore) {
      if (currentDraft?.id !== fromStore.id) {
        const hydrated = hydrateDraftFormatting(fromStore);
        setCurrentDraft(hydrated);
        lastSavedSnapshotRef.current = {
          id: hydrated.id,
          title: hydrated.title,
          content: hydrated.content,
          content_type: hydrated.content_type,
          formattingKey: JSON.stringify(
            normalizeDraftFormatting(hydrated.formatting)
          ),
        };
        lastVersionedContentRef.current = hydrated.content;
      }
    } else if (client && user && !loadingList) {
      void client
        .from('drafts')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            const hydrated = hydrateDraftFormatting(data);
            setCurrentDraft(hydrated);
            upsertDraftInList(hydrated);
            lastSavedSnapshotRef.current = {
              id: hydrated.id,
              title: hydrated.title,
              content: hydrated.content,
              content_type: hydrated.content_type,
              formattingKey: JSON.stringify(
                normalizeDraftFormatting(hydrated.formatting)
              ),
            };
            lastVersionedContentRef.current = hydrated.content;
          }
        });
    }
  }, [id, drafts, user, loadingList, currentDraft?.id, setCurrentDraft, upsertDraftInList, hydrateDraftFormatting]);

  // Load version history only when switching draft id
  useEffect(() => {
    const client = supabase;
    if (!id || !client || !user) {
      setVersions([]);
      return;
    }

    let isMounted = true;
    void client
      .from('draft_versions')
      .select('*')
      .eq('draft_id', id)
      .order('saved_at', { ascending: false })
      .then(({ data }) => {
        if (isMounted) setVersions(data ?? []);
      });

    return () => {
      isMounted = false;
    };
  }, [id, user, setVersions]);

  // Flush unsaved draft when page becomes hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const state = useWritingStore.getState();
        if (state.currentDraft && state.saveStatus === 'unsaved') {
          void persistDraftNow(state.currentDraft);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [persistDraftNow]);

  // Debounced autosave effect (2.5s after user stops typing)
  useEffect(() => {
    if (!debouncedDraftSnapshot || !currentDraft || !id) return;
    if (debouncedDraftSnapshot.id !== id || currentDraft.id !== id) return;

    const prev = lastSavedSnapshotRef.current;
    if (
      prev &&
      prev.id === debouncedDraftSnapshot.id &&
      prev.title === debouncedDraftSnapshot.title &&
      prev.content === debouncedDraftSnapshot.content &&
      prev.content_type === debouncedDraftSnapshot.content_type &&
      prev.formattingKey === debouncedDraftSnapshot.formattingKey
    ) {
      return;
    }

    void persistDraftNow({
      ...currentDraft,
      title: debouncedDraftSnapshot.title,
      content: debouncedDraftSnapshot.content,
      content_type: debouncedDraftSnapshot.content_type,
      formatting: debouncedDraftSnapshot.formatting,
    });
  }, [debouncedDraftSnapshot, currentDraft, id, persistDraftNow]);

  // Save a snapshot into draft_versions
  const saveVersionSnapshot = useCallback(
    async (silent = false) => {
      if (!supabase || !currentDraft) return;
      if (!silent) setSavingVersion(true);

      try {
        // Ensure latest draft edits are persisted first
        await persistDraftNow(currentDraft);

        const { data, error } = await supabase
          .from('draft_versions')
          .insert({
            draft_id: currentDraft.id,
            title: currentDraft.title.trim() || 'Untitled',
            content: currentDraft.content,
          })
          .select('*')
          .single();

        if (error) {
          if (!silent) onNotify(`Failed to save version: ${error.message}`);
          return;
        }

        if (data) {
          lastVersionedContentRef.current = currentDraft.content;
          prependVersion(data);
          if (!silent) onNotify('Version snapshot saved');
        }
      } finally {
        if (!silent) setSavingVersion(false);
      }
    },
    [currentDraft, persistDraftNow, prependVersion, onNotify]
  );

  // Automatic version snapshot every 3 minutes of active changes
  useEffect(() => {
    if (!currentDraft) return;
    const intervalId = window.setInterval(() => {
      const latest = useWritingStore.getState().currentDraft;
      if (
        latest &&
        latest.content.trim().length > 0 &&
        latest.content !== lastVersionedContentRef.current
      ) {
        void saveVersionSnapshot(true);
      }
    }, 180_000);

    return () => window.clearInterval(intervalId);
  }, [currentDraft?.id, saveVersionSnapshot]);

  // Switch drafts safely (flushes unsaved edits first)
  const handleSelectDraft = async (nextId: string) => {
    if (currentDraft && currentDraft.id !== nextId && saveStatus === 'unsaved') {
      await persistDraftNow(currentDraft);
    }
    navigate(`/studio/writing/${nextId}`);
  };

  const handleCreateDraft = async () => {
    if (!supabase || !user || creatingDraft) return;
    setCreatingDraft(true);
    try {
      if (currentDraft && saveStatus === 'unsaved') {
        await persistDraftNow(currentDraft);
      }

      const activeFolderId =
        selectedFolderFilter !== 'all' && selectedFolderFilter !== 'unfiled'
          ? selectedFolderFilter
          : null;

      const defaultFormattingJson = serializeDraftFormatting(DEFAULT_DRAFT_FORMATTING);
      const baseInsert = {
        user_id: user.id,
        title: 'Untitled',
        content: '',
        content_type: 'poem' as const,
        folder_id: activeFolderId,
        word_count: 0,
        status: 'draft' as const,
      };

      let { data, error } = await supabase
        .from('drafts')
        .insert({
          ...baseInsert,
          formatting: defaultFormattingJson,
        })
        .select('*')
        .single();

      if (error && /formatting/i.test(error.message)) {
        const retry = await supabase
          .from('drafts')
          .insert(baseInsert)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        console.error('[WritingDraftPage] Failed to create draft:', error);
        onNotify(error?.message || 'Unable to create draft.');
        return;
      }

      const hydrated = hydrateDraftFormatting({
        ...data,
        formatting: data.formatting ?? defaultFormattingJson,
      });
      upsertDraftInList(hydrated);
      setCurrentDraft(hydrated);
      navigate(`/studio/writing/${hydrated.id}`);
    } finally {
      setCreatingDraft(false);
    }
  };

  const handleCreateFolder = async (name: string) => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('folders')
      .insert({ user_id: user.id, name })
      .select('*')
      .single();

    if (error || !data) {
      onNotify(error?.message || 'Could not create folder.');
      return;
    }

    addFolderToList(data);
    onNotify(`Folder “${name}” created`);
  };

  const handleRenameDraft = async (draftId: string, newTitle: string) => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('drafts')
      .update({ title: newTitle, updated_at: new Date().toISOString() })
      .eq('id', draftId)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) {
      onNotify(`Rename failed: ${error.message}`);
      return;
    }

    if (data) {
      upsertDraftInList(data);
      if (currentDraft?.id === draftId) {
        updateCurrentDraftFields({ title: newTitle });
        setSaveStatus('saved');
      }
      onNotify('Draft renamed');
    }
  };

  const handleAssignFolder = async (
    draftId: string,
    folderId: string | null
  ) => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('drafts')
      .update({ folder_id: folderId, updated_at: new Date().toISOString() })
      .eq('id', draftId)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) {
      onNotify(`Could not move draft: ${error.message}`);
      return;
    }

    if (data) {
      upsertDraftInList(data);
      if (currentDraft?.id === draftId) {
        setCurrentDraft(data);
      }
      onNotify('Moved draft');
    }
  };

  const handleToggleArchive = async (draft: DraftRow) => {
    if (!supabase || !user) return;
    const nextStatus = draft.status === 'archived' ? 'draft' : 'archived';
    const { data, error } = await supabase
      .from('drafts')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', draft.id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) {
      onNotify(`Action failed: ${error.message}`);
      return;
    }

    if (data) {
      upsertDraftInList(data);
      if (currentDraft?.id === draft.id) {
        setCurrentDraft(data);
      }
      onNotify(nextStatus === 'archived' ? 'Moved to Archived' : 'Restored to Drafts');
    }
  };

  const handleConfirmDelete = async () => {
    if (!supabase || !user || !draftToDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('drafts')
        .delete()
        .eq('id', draftToDelete.id)
        .eq('user_id', user.id);

      if (error) {
        onNotify(`Delete failed: ${error.message}`);
        return;
      }

      const deletedId = draftToDelete.id;
      removeDraftFromList(deletedId);
      setDraftToDelete(null);
      onNotify('Draft deleted');
      if (id === deletedId) {
        navigate('/studio/writing', { replace: true });
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreVersion = async (version: DraftVersionRow) => {
    if (!currentDraft) return;
    const restoredTitle = version.title || currentDraft.title;
    updateCurrentDraftFields({
      title: restoredTitle,
      content: version.content,
    });
    await persistDraftNow({
      ...currentDraft,
      title: restoredTitle,
      content: version.content,
    });
    setHistoryOpen(false);
    onNotify('Restored version snapshot');
  };

  const handleExportTxt = () => {
    if (!currentDraft) return;
    const safeTitle = (currentDraft.title || 'untitled')
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u0d7f]+/gi, '-')
      .replace(/^-|-$/g, '') || 'manuscript';
    const textPayload = `${currentDraft.title || 'Untitled'}\n\n${currentDraft.content}`;
    const blob = new Blob([textPayload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeTitle}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Exported ${safeTitle}.txt`);
  };

  const handleAnalyzeDraft = async () => {
    if (!currentDraft) return;
    if (saveStatus === 'unsaved') {
      await persistDraftNow(currentDraft);
    }
    navigate(`/studio/analysis/${currentDraft.id}`);
  };

  const handleDesignCarousel = async () => {
    if (!currentDraft) return;
    if (saveStatus === 'unsaved') {
      await persistDraftNow(currentDraft);
    }
    navigate(`/studio/carousel/${currentDraft.id}`);
  };

  const handleOpenPublish = useCallback(async () => {
    if (!currentDraft) return;
    if (!currentDraft.content.trim()) {
      onNotify('Write a few lines before publishing.');
      return;
    }
    if (saveStatus === 'unsaved') {
      await persistDraftNow(currentDraft);
    }
    setPublishOpen(true);
  }, [currentDraft, onNotify, persistDraftNow, saveStatus]);

  // Writing Studio Keyboard Shortcuts: Cmd/Ctrl+S (Save), Cmd/Ctrl+Shift+F (Focus Mode), Cmd/Ctrl+E (Export .txt)
  useEffect(() => {
    const handleWritingShortcuts = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const lower = e.key.toLowerCase();

      if (lower === 's' && !e.shiftKey) {
        e.preventDefault();
        if (!currentDraft) return;
        void persistDraftNow(currentDraft).then(() => {
          onNotify('Saved');
        });
      } else if (lower === 'f' && e.shiftKey) {
        e.preventDefault();
        setFocusMode(!isFocusMode);
      } else if (lower === 'e' && !e.shiftKey) {
        e.preventDefault();
        if (!currentDraft) return;
        handleExportTxt();
      }
    };

    const handleCommandPublish = () => {
      void handleOpenPublish();
    };

    window.addEventListener('keydown', handleWritingShortcuts);
    window.addEventListener('muselet:open-publish', handleCommandPublish);
    return () => {
      window.removeEventListener('keydown', handleWritingShortcuts);
      window.removeEventListener('muselet:open-publish', handleCommandPublish);
    };
  }, [currentDraft, handleOpenPublish, isFocusMode, onNotify, persistDraftNow, setFocusMode]);

  const handlePublished = (result: {
    slug: string;
    urlPath: string;
    updated: boolean;
  }) => {
    setPublishOpen(false);
    onNotify({
      text: `Published! Your reading page is live at ${result.urlPath}`,
      durationMs: 7000,
      action: {
        label: 'View Reading Page',
        to: result.urlPath,
      },
    });
  };

  const handleChangeFormatting = useCallback(
    (nextFormatting: DraftFormatting) => {
      if (!currentDraft) return;
      saveCachedDraftFormatting(currentDraft.id, nextFormatting);
      updateCurrentDraftFields({
        formatting: serializeDraftFormatting(nextFormatting),
      });
    },
    [currentDraft, updateCurrentDraftFields]
  );

  if (isFocusMode) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] surface-paper">
        <EditorCanvasPane
          draft={currentDraft}
          saveStatus={saveStatus}
          isFocusMode={true}
          versionsCount={versions.length}
          savingVersion={savingVersion}
          creatingDraft={creatingDraft}
          onOpenMobileList={() => setMobilePaneOpen(true)}
          onBackToDrafts={() => navigate('/studio/writing')}
          onCreateDraft={() => void handleCreateDraft()}
          onChangeTitle={(title) => updateCurrentDraftFields({ title })}
          onChangeContent={(content) => updateCurrentDraftFields({ content })}
          onChangeType={(content_type) => updateCurrentDraftFields({ content_type })}
          onChangeFormatting={handleChangeFormatting}
          onSaveVersion={() => saveVersionSnapshot(false)}
          onOpenHistory={() => setHistoryOpen(true)}
          onExportTxt={handleExportTxt}
          onAnalyzeDraft={() => void handleAnalyzeDraft()}
          onDesignCarousel={() => void handleDesignCarousel()}
          onPublishDraft={() => void handleOpenPublish()}
          onToggleFocus={() => setFocusMode(false)}
        />
      </div>
    );
  }

  const showMobileDraftListFirst = !id && !currentDraft;

  return (
    <>
      <div className="-mx-5 -my-8 md:-mx-10 md:-my-10 min-h-[calc(100vh-4rem)] flex">
        {/* Desktop Left Pane (and full-screen on mobile when no draft is selected) */}
        <div
          className={
            showMobileDraftListFirst
              ? 'w-full lg:w-72 shrink-0 min-h-[calc(100vh-4rem)]'
              : 'hidden lg:block w-72 shrink-0 min-h-[calc(100vh-4rem)]'
          }
        >
          <DraftsSidebarPane
            drafts={drafts}
            folders={folders}
            currentDraftId={currentDraft?.id ?? id ?? null}
            selectedFolderFilter={selectedFolderFilter}
            loading={loadingList}
            onSelectFilter={setSelectedFolderFilter}
            onSelectDraft={(draftId) => void handleSelectDraft(draftId)}
            onCreateDraft={() => void handleCreateDraft()}
            onCreateFolder={handleCreateFolder}
            onRenameDraft={handleRenameDraft}
            onAssignFolder={handleAssignFolder}
            onToggleArchive={handleToggleArchive}
            onRequestDelete={setDraftToDelete}
          />
        </div>

        {/* Mobile / Tablet Collapsible Drafts Drawer */}
        {mobilePaneOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Drafts list"
            className="fixed inset-0 z-40 lg:hidden flex"
          >
            <div
              className="fixed inset-0 bg-black/45"
              onClick={() => setMobilePaneOpen(false)}
            />
            <div className="relative z-10 w-80 max-w-[85vw] h-full bg-[var(--bg-primary)]">
              <DraftsSidebarPane
                drafts={drafts}
                folders={folders}
                currentDraftId={currentDraft?.id ?? id ?? null}
                selectedFolderFilter={selectedFolderFilter}
                loading={loadingList}
                onSelectFilter={setSelectedFolderFilter}
                onSelectDraft={(draftId) => void handleSelectDraft(draftId)}
                onCreateDraft={() => void handleCreateDraft()}
                onCreateFolder={handleCreateFolder}
                onRenameDraft={handleRenameDraft}
                onAssignFolder={handleAssignFolder}
                onToggleArchive={handleToggleArchive}
                onRequestDelete={setDraftToDelete}
                onCloseMobile={() => setMobilePaneOpen(false)}
              />
            </div>
          </div>
        ) : null}

        {/* Right Editor Canvas */}
        <div
          className={
            showMobileDraftListFirst
              ? 'hidden lg:block flex-1 min-w-0 bg-[var(--bg-primary)] surface-paper'
              : 'flex-1 min-w-0 bg-[var(--bg-primary)] surface-paper'
          }
        >
          <EditorCanvasPane
            draft={currentDraft}
            saveStatus={saveStatus}
            isFocusMode={false}
            versionsCount={versions.length}
            savingVersion={savingVersion}
            creatingDraft={creatingDraft}
            onOpenMobileList={() => setMobilePaneOpen(true)}
            onBackToDrafts={() => navigate('/studio/writing')}
            onCreateDraft={() => void handleCreateDraft()}
            onChangeTitle={(title) => updateCurrentDraftFields({ title })}
            onChangeContent={(content) => updateCurrentDraftFields({ content })}
            onChangeType={(content_type) => updateCurrentDraftFields({ content_type })}
            onChangeFormatting={handleChangeFormatting}
            onSaveVersion={() => saveVersionSnapshot(false)}
            onOpenHistory={() => setHistoryOpen(true)}
            onExportTxt={handleExportTxt}
            onAnalyzeDraft={() => void handleAnalyzeDraft()}
            onDesignCarousel={() => void handleDesignCarousel()}
            onPublishDraft={() => void handleOpenPublish()}
            onToggleFocus={() => setFocusMode(true)}
          />
        </div>
      </div>

      <VersionHistoryModal
        isOpen={historyOpen}
        versions={versions}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestoreVersion}
      />

      <PublishWorkModal
        isOpen={publishOpen}
        draft={currentDraft}
        authorUsername={profile?.username || user?.email?.split('@')[0] || 'writer'}
        onClose={() => setPublishOpen(false)}
        onPublished={handlePublished}
      />

      <DeleteDraftModal
        draft={draftToDelete}
        deleting={deleting}
        onCancel={() => setDraftToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
