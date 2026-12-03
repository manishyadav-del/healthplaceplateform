import React from 'react';
import { cn } from '@/lib/utils';

export function PageHeading({
  title,
  description,
  eyebrow,
  actions,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-4',
        className
      )}
    >
      <div className="space-y-1">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D7650]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl md:text-3xl font-bold text-[#17251E] tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#718078] max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
    </div>
  );
}
