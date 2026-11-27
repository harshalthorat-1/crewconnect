'use client';

import React, { useState } from 'react';
import { Activity, Building2, ClipboardList, LayoutGrid, Tag } from 'lucide-react';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';
import { AdminWorkspace } from '@/features/admin/AdminWorkspace';
import type { AdminTab } from '@/types/crewconnect';

export function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'designations', label: 'Designations', icon: Tag },
    { id: 'requirements', label: 'Requirements', icon: ClipboardList },
    { id: 'activity', label: 'Activity', icon: Activity },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as AdminTab)}
    >
      <AdminWorkspace activeTab={activeTab} />
    </DashboardShell>
  );
}
