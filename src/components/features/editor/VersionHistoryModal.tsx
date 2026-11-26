import React, { useRef, useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import type { DraftVersionRow } from '@/src/lib/supabase/database.types';

interface VersionHistoryModalProps {
  isOpen: boolean;
  versions: DraftVersionRow[];
  onClose: () => void;
  onRestore: (version: DraftVersionRow) => Promise<void>;
}

function formatVersionDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function VersionHistoryModal({
  isOpen,
  versions,
  onClose,
  onRestore,
}: VersionHistoryModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!restoringId) onClose();
  });

  if (!isOpen) return null;

  const handleRestoreClick = async (version: DraftVersionRow) => {
    if (restoringId) return;
    setRestoringId(version.id);
    try {
      await onRestore(version);
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-history-title"
      onClick={() => {
        if (!restoringId) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[80vh] flex flex-col border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-xl shadow-xl focus:outline-none"
      >
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--text-muted)]" />
            <h2 id="version-history-title" className="font-display text-xl">
              Version History
            </h2>
          </div>
          <button
            type="button"
            disabled={Boolean(restoringId)}
            onClick={onClose}
            aria-label="Close version history"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {versions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="font-display text-lg text-[var(--text-primary)]">
                No snapshots saved yet
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
                Click “Save Version” to capture a milestone, or Muselet will
                automatically snapshot every 3 minutes of continuous writing.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-lg">
              {versions.map((ver) => {
                const isRestoring = restoringId === ver.id;
                return (
                  <div key={ver.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-base text-[var(--text-primary)] truncate">
                          {ver.title || 'Untitled'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          Saved {formatVersionDate(ver.saved_at)}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={isRestoring}
                        disabled={Boolean(restoringId) && !isRestoring}
                        onClick={() => void handleRestoreClick(ver)}
                      >
                        {!isRestoring ? <RotateCcw className="w-3.5 h-3.5" /> : null}
                        <span>{isRestoring ? 'Restoring...' : 'Restore'}</span>
                      </Button>
                    </div>
                    <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3 whitespace-pre-line">
                      {ver.content.trim() || '(Empty content)'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
