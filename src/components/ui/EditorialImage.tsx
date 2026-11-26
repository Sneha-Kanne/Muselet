import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from '@/src/lib/utils/cn';

interface EditorialImageProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  imgClassName?: string;
}

export function EditorialImage({
  src,
  alt,
  caption,
  className,
  imgClassName,
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <figure className={cn('relative overflow-hidden bg-[var(--bg-secondary)]', className)}>
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className={cn('w-full h-full object-cover block', imgClassName)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[var(--bg-secondary)] to-[var(--bg-tertiary)] border border-[var(--border)]"
        >
          <BookOpen className="w-6 h-6 text-[var(--text-muted)] mb-3" strokeWidth={1.5} />
          <p className="font-editorial italic text-base text-[var(--text-secondary)] max-w-xs">
            {alt}
          </p>
        </div>
      )}
      {caption ? (
        <figcaption className="mt-2.5 text-xs text-[var(--text-muted)] tracking-wide">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
