import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from './Button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function ResponsiveTable({ children, className }) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-xl border border-[#E5ECE7] bg-white', className)}>
      <table className="w-full text-left border-collapse text-sm">{children}</table>
    </div>
  );
}

export function Pagination({ page = 1, totalPages = 1, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-3 text-xs text-[#718078]">
      <span>
        Page <strong className="text-[#17251E]">{page}</strong> of{' '}
        <strong className="text-[#17251E]">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}
