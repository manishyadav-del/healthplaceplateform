import React from 'react';
import { cn } from '@/lib/utils';

export function Badge({ children, variant = 'default', className }) {
  const variants = {
    default: 'bg-[#F7F9F7] text-[#718078] border-[#E5ECE7]',
    primary: 'bg-[#E8F5E9] text-[#124B35] border-[#C5E1C8]',
    success: 'bg-[#E8F5E9] text-[#1D7650] border-[#B7DFBC]',
    warning: 'bg-[#FEF6E8] text-[#9A6311] border-[#F6D8A8]',
    danger: 'bg-[#FDECEC] text-[#A9322F] border-[#F3BABA]',
    critical: 'bg-[#D9534F] text-white border-[#D9534F] font-semibold',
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
    SCHEDULED: { variant: 'primary', label: 'Scheduled' },
    COMPLETED: { variant: 'success', label: 'Completed' },
    CANCELLED: { variant: 'default', label: 'Cancelled' },
    FOLLOW_UP_REQUIRED: { variant: 'warning', label: 'Follow-up Req.' },
    ACTIVE: { variant: 'warning', label: 'Active' },
    IMPROVING: { variant: 'primary', label: 'Improving' },
    RESOLVED: { variant: 'success', label: 'Resolved' },
  };
  const item = map[status] || { variant: 'default', label: status };
  return <Badge variant={item.variant}>{item.label}</Badge>;
}
