import { create } from 'zustand';
import type {
  DraftRow,
  DraftVersionRow,
  FolderRow,
} from '@/src/lib/supabase/database.types';
import type { ContentType } from '@/src/types/muselet';

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

interface WritingStoreState {
  drafts: DraftRow[];
  folders: FolderRow[];
  currentDraft: DraftRow | null;
  versions: DraftVersionRow[];
  saveStatus: SaveStatus;
  isFocusMode: boolean;
  selectedFolderFilter: 'all' | 'unfiled' | string;
  loadingList: boolean;

  setDrafts: (drafts: DraftRow[]) => void;
  upsertDraftInList: (draft: DraftRow) => void;
  removeDraftFromList: (id: string) => void;
  setFolders: (folders: FolderRow[]) => void;
  addFolderToList: (folder: FolderRow) => void;
  setCurrentDraft: (draft: DraftRow | null) => void;
  updateCurrentDraftFields: (
    fields: Partial<
      Pick<
        DraftRow,
        'title' | 'content' | 'content_type' | 'folder_id' | 'status' | 'formatting'
      >
    >
  ) => void;
  setVersions: (versions: DraftVersionRow[]) => void;
  prependVersion: (version: DraftVersionRow) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setFocusMode: (enabled: boolean) => void;
  setSelectedFolderFilter: (filter: 'all' | 'unfiled' | string) => void;
  setLoadingList: (loading: boolean) => void;
}

export const useWritingStore = create<WritingStoreState>((set) => ({
  drafts: [],
  folders: [],
  currentDraft: null,
  versions: [],
  saveStatus: 'idle',
  isFocusMode: false,
  selectedFolderFilter: 'all',
  loadingList: true,

  setDrafts: (drafts) => set({ drafts }),

  upsertDraftInList: (draft) =>
    set((state) => {
      const exists = state.drafts.some((d) => d.id === draft.id);
      const next = exists
        ? state.drafts.map((d) => (d.id === draft.id ? draft : d))
        : [draft, ...state.drafts];
      next.sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
      return { drafts: next };
    }),

  removeDraftFromList: (id) =>
    set((state) => ({
      drafts: state.drafts.filter((d) => d.id !== id),
      currentDraft: state.currentDraft?.id === id ? null : state.currentDraft,
    })),

  setFolders: (folders) => set({ folders }),

  addFolderToList: (folder) =>
    set((state) => ({ folders: [...state.folders, folder] })),

  setCurrentDraft: (draft) =>
    set({
      currentDraft: draft,
      saveStatus: draft ? 'idle' : 'idle',
    }),

  updateCurrentDraftFields: (fields) =>
    set((state) => {
      if (!state.currentDraft) return state;
      const nextContent =
        fields.content !== undefined ? fields.content : state.currentDraft.content;
      const updated: DraftRow = {
        ...state.currentDraft,
        ...fields,
        word_count: countWords(nextContent),
      };
      return {
        currentDraft: updated,
        saveStatus: 'unsaved',
      };
    }),

  setVersions: (versions) => set({ versions }),

  prependVersion: (version) =>
    set((state) => ({ versions: [version, ...state.versions] })),

  setSaveStatus: (saveStatus) => set({ saveStatus }),

  setFocusMode: (isFocusMode) => set({ isFocusMode }),

  setSelectedFolderFilter: (selectedFolderFilter) =>
    set({ selectedFolderFilter }),

  setLoadingList: (loadingList) => set({ loadingList }),
}));

export function getContentTypeTypography(type: ContentType): {
  lineHeightClass: string;
  paragraphClass: string;
} {
  switch (type) {
    case 'poem':
      return {
        lineHeightClass: 'leading-[1.72] font-literary text-[17px] md:text-[18px]',
        paragraphClass: 'tracking-normal',
      };
    case 'story':
      return {
        lineHeightClass: 'leading-[1.92] font-literary text-[16px] md:text-[17px]',
        paragraphClass: 'tracking-normal',
      };
    case 'quote':
      return {
        lineHeightClass: 'leading-[1.75] font-editorial italic text-xl md:text-2xl',
        paragraphClass: 'text-center',
      };
    case 'note':
    default:
      return {
        lineHeightClass: 'leading-[1.75] font-literary text-[15px] md:text-[16px]',
        paragraphClass: 'tracking-normal',
      };
  }
}
