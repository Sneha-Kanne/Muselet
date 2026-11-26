import React, { useRef, useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { useOnlineStatus, usePWAInstall } from '@/src/hooks/usePWAInstall';
import { cn } from '@/src/lib/utils/cn';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({
  compact = false,
  className,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useModalFocusTrap(showIOSGuide, modalRef, () => setShowIOSGuide(false));

  if (isInstalled) {
    return null;
  }

  const handleInstall = async () => {
    if (installing) return;
    setInstalling(true);
    try {
      await install();
    } finally {
      setInstalling(false);
    }
  };

  if (isInstallable) {
    return (
      <Button
        variant="outline"
        size="sm"
        loading={installing}
        onClick={() => void handleInstall()}
        className={cn('text-xs', className)}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{compact ? 'Install' : 'Install Muselet'}</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowIOSGuide(true)}
          className={cn('text-xs', className)}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{compact ? 'Install' : 'Install App'}</span>
        </Button>

        {showIOSGuide ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <div
              className="fixed inset-0"
              onClick={() => setShowIOSGuide(false)}
            />
            <div
              ref={modalRef}
              className="relative z-10 w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] p-6 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-terracotta)]">
                    Install on iOS
                  </p>
                  <h3
                    id="ios-install-title"
                    className="font-display text-xl text-[var(--text-primary)]"
                  >
                    Add Muselet to Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-2.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border)] text-[11px] font-medium flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <strong className="text-[var(--text-primary)] inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border)] text-[11px] font-medium flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Scroll down and select <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowIOSGuide(false)}
                className="w-full"
              >
                Got it
              </Button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return null;
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  if (isOnline || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[65] w-[calc(100vw-2rem)] max-w-md rounded-xl border border-[var(--accent-terracotta)]/45 bg-[var(--text-primary)] text-[var(--bg-primary)] px-4 py-3 shadow-xl flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <WifiOff className="w-4 h-4 text-[var(--accent-rose)] shrink-0" />
        <p className="text-xs leading-snug">
          <strong className="font-medium">You are offline.</strong> Cached studio views remain available.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md hover:bg-white/10 transition-colors cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
