import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface UseGlobalShortcutsOptions {
  onTogglePalette: () => void;
  onOpenShortcuts: () => void;
  isPaletteOpen: boolean;
  isShortcutsOpen: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true;
  }
  return target.isContentEditable || Boolean(target.closest('[contenteditable="true"]'));
}

export function useGlobalShortcuts({
  onTogglePalette,
  onOpenShortcuts,
  isPaletteOpen,
  isShortcutsOpen,
}: UseGlobalShortcutsOptions) {
  const navigate = useNavigate();
  const [pendingChord, setPendingChord] = useState<'g' | null>(null);
  const chordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearChord = () => {
      if (chordTimerRef.current !== null) {
        window.clearTimeout(chordTimerRef.current);
        chordTimerRef.current = null;
      }
      setPendingChord(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K -> Command Palette (works anywhere)
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        clearChord();
        onTogglePalette();
        return;
      }

      // Skip navigation/help shortcuts while palette/help modal is open or inside inputs
      if (isPaletteOpen || isShortcutsOpen || isEditableElement(e.target)) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        clearChord();
        onOpenShortcuts();
        return;
      }

      const lower = e.key.toLowerCase();

      if (pendingChord === 'g') {
        clearChord();
        if (lower === 'h') {
          e.preventDefault();
          navigate('/dashboard');
        } else if (lower === 'w') {
          e.preventDefault();
          navigate('/studio/writing');
        } else if (lower === 'c') {
          e.preventDefault();
          navigate('/studio/carousel');
        }
        return;
      }

      if (lower === 'g' && !e.shiftKey) {
        setPendingChord('g');
        if (chordTimerRef.current !== null) {
          window.clearTimeout(chordTimerRef.current);
        }
        chordTimerRef.current = window.setTimeout(() => {
          setPendingChord(null);
          chordTimerRef.current = null;
        }, 1200);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (chordTimerRef.current !== null) {
        window.clearTimeout(chordTimerRef.current);
      }
    };
  }, [
    isPaletteOpen,
    isShortcutsOpen,
    navigate,
    onOpenShortcuts,
    onTogglePalette,
    pendingChord,
  ]);

  return { pendingChord };
}
