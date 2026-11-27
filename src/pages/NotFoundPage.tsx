import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Feather, Home, PenTool } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { AppIcon } from '@/src/components/brand/AppIcon';

export function NotFoundPage() {
  return (
    <div className="paper-grain min-h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] p-8">
      <div className="max-w-lg w-full space-y-8 text-center">
        {/* Brand */}
        <div className="inline-flex items-center gap-2 text-[var(--text-muted)] text-sm mx-auto">
          <AppIcon size={18} />
          <span className="font-display">Muselet</span>
        </div>

        {/* Error display */}
        <div className="space-y-3">
          <p className="font-mono text-xs tracking-widest text-[var(--text-muted)] uppercase">
            404 · Unnumbered Folio
          </p>
          <h1 className="font-display text-3xl md:text-4xl leading-tight text-balance">
            This page has not been written yet.
          </h1>
          <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)] max-w-md mx-auto">
            The route you followed does not exist in this studio. Perhaps it was
            unpublished, moved, or the address was misspelled. Return to your desk
            and continue writing.
          </p>
        </div>

        {/* Navigation actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/">
            <Button variant="primary">
              <Home className="w-4 h-4" />
              Return to Muselet
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="secondary">
              <Feather className="w-4 h-4" />
              Open Dashboard
            </Button>
          </Link>
          <Link to="/studio/writing">
            <Button variant="outline">
              <PenTool className="w-4 h-4" />
              Writing Studio
            </Button>
          </Link>
        </div>

        {/* Back link */}
        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Go back to previous page
        </button>
      </div>
    </div>
  );
}
