import React, { useRef } from 'react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import type { DraftRow } from '@/src/lib/supabase/database.types';

interface DeleteDraftModalProps {
  draft: DraftRow | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteDraftModal({
  draft,
  deleting,
  onCancel,
  onConfirm,
}: DeleteDraftModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(Boolean(draft), modalRef, () => {
    if (!deleting) onCancel();
  });

  if (!draft) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-draft-title"
      onClick={() => {
        if (!deleting) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-xl p-6 space-y-5 shadow-xl focus:outline-none"
      >
        <div className="space-y-2">
          <p className="text-xs text-[var(--text-muted)]">Confirm Deletion</p>
          <h2 id="delete-draft-title" className="font-display text-xl">
            Delete “{draft.title || 'Untitled'}”?
          </h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            This permanently removes the manuscript and its saved version snapshots.
            Consider archiving if you may revisit these lines later.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={deleting}
            onClick={() => void onConfirm()}
          >
            {deleting ? 'Deleting...' : 'Delete permanently'}
          </Button>
        </div>
      </div>
    </div>
  );
}
