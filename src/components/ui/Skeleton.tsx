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
      className={cn('space-y-4', className)}
    >
      <div className="h-7 w-2/5 rounded-sm skeleton-shimmer" />
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-4 rounded-sm skeleton-shimmer"
            style={{
              width: idx === lines - 1 ? '62%' : `${92 - idx * 6}%`,
              animationDelay: `${idx * 80}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

interface SkeletonCardProps {
  className?: string;
}

export function SkeletonCard({ className }: SkeletonCardProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'border border-[var(--border)] rounded-xl p-6 space-y-4',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded-sm skeleton-shimmer" />
        <div className="h-4 w-4 rounded-sm skeleton-shimmer" />
      </div>
      <div className="h-8 w-16 rounded-sm skeleton-shimmer" />
      <div className="h-3 w-3/4 rounded-sm skeleton-shimmer" />
    </div>
  );
}
