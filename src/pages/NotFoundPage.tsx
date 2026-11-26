import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/src/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="paper-grain min-h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] p-8 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-xs text-[var(--text-muted)]">404 · Unnumbered Folio</p>
        <h1 className="font-display text-3xl md:text-4xl">
          This page has not been written yet.
        </h1>
        <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)]">
          The route you followed does not exist in this studio. Return to the main
          desk to continue.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="primary">Return to Muselet</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
