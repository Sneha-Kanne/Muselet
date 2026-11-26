import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';

interface StudioStagePageProps {
  title: string;
  subtitle: string;
  description: string;
  nextStepLabel: string;
}

export function StudioStagePage({
  title,
  subtitle,
  description,
  nextStepLabel,
}: StudioStagePageProps) {
  return (
    <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-sm p-8 md:p-12 max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs text-[var(--text-muted)]">{subtitle}</p>
        <h2 className="font-display text-3xl text-[var(--text-primary)]">
          {title}
        </h2>
      </div>

      <p className="font-literary text-base leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>

      <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs text-[var(--text-muted)]">{nextStepLabel}</span>
        <Link to="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
