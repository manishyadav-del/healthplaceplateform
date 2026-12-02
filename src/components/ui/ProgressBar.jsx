import React from 'react';
import { cn } from '@/lib/utils';

export function ProgressBar({ value = 0, max = 100, label, showPercent = true, className }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;

  return (
    <div className={cn('space-y-1.5', className)}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="font-medium text-[#17251E]">{label}</span>}
          {showPercent && <span className="font-semibold text-[#124B35]">{pct}%</span>}
        </div>
      )}
      <div className="w-full h-2.5 bg-[#E8F5E9] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#1D7650] rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
