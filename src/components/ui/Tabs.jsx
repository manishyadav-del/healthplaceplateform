'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Tabs({ items, activeId, onChange, className }) {
  return (
    <div
      role="tablist"
      className={cn('flex items-center gap-1.5 overflow-x-auto border-b border-[#E5ECE7] pb-2', className)}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        const baseCls = cn(
          'px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors',
          isActive
            ? 'bg-[#124B35] text-white shadow-sm'
            : 'text-[#718078] hover:text-[#124B35] hover:bg-[#E8F5E9]/70'
        );

        if (item.href) {
          return (
            <Link key={item.id} href={item.href} className={baseCls}>
              {item.label}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.id)}
            className={baseCls}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
