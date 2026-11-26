import React, { useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutRow {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  title: string;
  items: ShortcutRow[];
}

export function KeyboardShortcutsModal({
  isOpen,
  onClose,
}: KeyboardShortcutsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const isMac =
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
  const mod = isMac ? '⌘' : 'Ctrl';

  useModalFocusTrap(isOpen, modalRef, onClose);

  if (!isOpen) return null;

  const groups: ShortcutGroup[] = [
    {
      title: 'General',
      items: [
        { keys: [mod, 'K'], description: 'Open Global Command Palette' },
        { keys: ['?'], description: 'Open Keyboard Shortcuts Guide' },
        { keys: ['Esc'], description: 'Close modal or exit Focus Mode' },
      ],
    },
    {
      title: 'Navigation Chords',
      items: [
        { keys: ['G', 'then', 'H'], description: 'Go to Home Dashboard' },
        { keys: ['G', 'then', 'W'], description: 'Go to Writing Studio' },
        { keys: ['G', 'then', 'C'], description: 'Go to Carousel Studio' },
      ],
    },
    {
      title: 'Writing Studio',
      items: [
        { keys: [mod, 'S'], description: 'Force save current draft' },
        { keys: [mod, 'Shift', 'F'], description: 'Toggle Focus Mode' },
        { keys: [mod, 'E'], description: 'Export manuscript as .txt' },
        { keys: [mod, 'B'], description: 'Wrap selection in **bold**' },
        { keys: [mod, 'I'], description: 'Wrap selection in *italic*' },
        { keys: ['Tab'], description: 'Insert 2-space indent' },
      ],
    },
    {
      title: 'Carousel Studio',
      items: [
        { keys: ['←', '→'], description: 'Switch active slide' },
        { keys: [mod, 'Z'], description: 'Undo slide edit' },
        { keys: [mod, 'Shift', 'Z'], description: 'Redo slide edit' },
      ],
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div
        ref={modalRef}
        className="relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[var(--accent-terracotta)]" />
            <h2
              id="shortcuts-modal-title"
              className="font-display text-xl text-[var(--text-primary)]"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {groups.map((group) => (
            <section key={group.title} className="space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border)] pb-1.5">
                {group.title}
              </h3>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-[var(--text-secondary)]">
                      {item.description}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) =>
                        k === 'then' ? (
                          <span
                            key={`${k}-${idx}`}
                            className="text-[10px] text-[var(--text-muted)] px-0.5"
                          >
                            then
                          </span>
                        ) : (
                          <kbd
                            key={`${k}-${idx}`}
                            className="min-w-[22px] px-1.5 py-0.5 text-center font-mono text-[11px] rounded border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-2xs"
                          >
                            {k}
                          </kbd>
                        )
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-[var(--border)] bg-[var(--bg-secondary)]/35 flex items-center justify-between">
          <p className="text-[11px] text-[var(--text-muted)]">
            Navigation chords activate outside text inputs.
          </p>
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
