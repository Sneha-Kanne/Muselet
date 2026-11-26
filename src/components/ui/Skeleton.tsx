import React from 'react';
import { cn } from '@/src/lib/utils/cn';

interface LiterarySkeletonProps {
  lines?: number;
  className?: string;
}

export function LiterarySkeleton({ lines = 4, className }: LiterarySkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading manuscript"
      className={cn('space-y-4 animate-pulse', className)}
    >
      <div className="h-7 w-2/5 rounded-sm bg-[var(--bg-tertiary)]" />
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 rounded-sm bg-[var(--bg-secondary)]"
            style={{ width: idx === lines - 1 ? '62%' : `${92 - idx * 6}%` }}
          />
        ))}
      </div>
    </div>
  );
}
