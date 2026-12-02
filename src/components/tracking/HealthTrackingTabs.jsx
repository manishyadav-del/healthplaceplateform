'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Tabs } from '@/components/ui/Tabs';

const TRACKING_TABS = [
  { id: '/dashboard/measurements', href: '/dashboard/measurements', label: 'Measurements' },
  { id: '/dashboard/nutrition', href: '/dashboard/nutrition', label: 'Nutrition' },
  { id: '/dashboard/hydration', href: '/dashboard/hydration', label: 'Hydration' },
  { id: '/dashboard/sleep', href: '/dashboard/sleep', label: 'Sleep' },
  { id: '/dashboard/symptoms', href: '/dashboard/symptoms', label: 'Symptoms' },
];

export function HealthTrackingTabs() {
  const pathname = usePathname();
  const activeId = pathname === '/dashboard/water' ? '/dashboard/hydration' : pathname;
  return <Tabs items={TRACKING_TABS} activeId={activeId} className="mb-6" />;
}
