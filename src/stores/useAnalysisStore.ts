import { create } from 'zustand';
import type {
  MoodCaptionsResult,
  WritingAnalysisResult,
} from '@/src/types/muselet';

export interface AnalyzedDraftContext {
  draftId: string;
  title: string;
  excerpt: string;
  contentType: string;
  analysis: WritingAnalysisResult;
  analyzedAt: string;
}

interface AnalysisStoreState {
  analysesByDraftId: Record<string, AnalyzedDraftContext>;
  activeContext: AnalyzedDraftContext | null;
  moodCaptionsByTone: Record<string, MoodCaptionsResult>;
  setDraftAnalysis: (context: AnalyzedDraftContext) => void;
  setActiveContext: (context: AnalyzedDraftContext | null) => void;
  setMoodCaptions: (toneKey: string, result: MoodCaptionsResult) => void;
}

export const useAnalysisStore = create<AnalysisStoreState>((set) => ({
  analysesByDraftId: {},
  activeContext: null,
  moodCaptionsByTone: {},

  setDraftAnalysis: (context) =>
    set((state) => ({
      analysesByDraftId: {
        ...state.analysesByDraftId,
        [context.draftId]: context,
      },
      activeContext: context,
    })),

  setActiveContext: (context) => set({ activeContext: context }),

  setMoodCaptions: (toneKey, result) =>
    set((state) => ({
      moodCaptionsByTone: {
        ...state.moodCaptionsByTone,
        [toneKey]: result,
      },
    })),
}));
