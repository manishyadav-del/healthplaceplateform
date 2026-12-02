import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LoadingSpinner({ text = 'Loading health records...', className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center p-12 text-slate-500', className)}>
      <Loader2 className="w-8 h-8 animate-spin text-teal-600 mb-3" />
      <span className="text-sm font-medium text-slate-600">{text}</span>
    </div>
  );
}
