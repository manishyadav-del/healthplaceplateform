import React from 'react';
import { cn } from '@/lib/utils';

export function Badge({ children, variant = 'default', className }) {
  const variants = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    primary: 'bg-teal-50 text-teal-700 border-teal-200',
    care: 'bg-blue-50 text-blue-700 border-blue-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    critical: 'bg-red-100 text-red-800 border-red-300 font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
        variants[variant] || variants.default,
        className
      )}
    >
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const map = {
    MILD: { variant: 'success', label: 'Mild' },
    MODERATE: { variant: 'warning', label: 'Moderate' },
    SEVERE: { variant: 'danger', label: 'Severe' },
    CRITICAL: { variant: 'critical', label: 'Critical' },
  };

  const item = map[severity] || { variant: 'default', label: severity };

  return <Badge variant={item.variant}>{item.label}</Badge>;
}

export function StatusBadge({ status }) {
  const map = {
    SCHEDULED: { variant: 'care', label: 'Scheduled' },
    COMPLETED: { variant: 'success', label: 'Completed' },
    CANCELLED: { variant: 'default', label: 'Cancelled' },
    FOLLOW_UP_REQUIRED: { variant: 'warning', label: 'Follow-up Req.' },
  };

  const item = map[status] || { variant: 'default', label: status };

  return <Badge variant={item.variant}>{item.label}</Badge>;
}
