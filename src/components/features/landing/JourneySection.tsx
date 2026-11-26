import React, { useState } from 'react';
import { JOURNEY_STAGES } from '@/src/data/landingSpecimens';
import { cn } from '@/src/lib/utils/cn';

export function JourneySection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStage = JOURNEY_STAGES[activeIndex];

  return (
    <section
      id="journey"
      className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/55"
    >
      <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[var(--border)]">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs tracking-wide text-[var(--text-muted)]">
              The Creative Journey
            </p>
            <h2 className="font-display text-3xl md:text-4xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
              From a half-remembered line to a published reading room.
            </h2>
          </div>
          <p className="text-sm text-[var(--text-secondary)] max-w-sm">
            Inspiration, writing, carousel design, personalization, publishing,
            and reader discovery—composed as one continuous desk.
          </p>
        </div>

        {/* Interactive 4-stage editorial row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] border-b border-[var(--border)]">
          {JOURNEY_STAGES.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.number}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'text-left p-6 md:p-7 transition-colors duration-200 cursor-pointer flex flex-col justify-between gap-6',
                  isActive
                    ? 'bg-[var(--bg-primary)]'
                    : 'bg-transparent hover:bg-[var(--bg-primary)]/60'
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-[var(--text-muted)]">
                      {item.number}
                    </span>
                    <span
                      className={cn(
                        'font-medium transition-colors',
                        isActive
                          ? 'text-[var(--accent-terracotta)]'
                          : 'text-[var(--text-muted)]'
                      )}
                    >
                      {item.stage}
                    </span>
                  </div>
                  <h3 className="font-display text-xl leading-snug text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Concise journey readout */}
        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <span>
            Selected stage: <strong className="font-medium text-[var(--text-primary)]">{activeStage.number} {activeStage.stage}</strong>
          </span>
          <span>
            Inspiration → Writing → Design → Personalization → Publishing → Sharing → Discovery
          </span>
        </div>
      </div>
    </section>
  );
}
