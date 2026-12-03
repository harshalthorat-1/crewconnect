'use client';

import React, { useMemo, useState } from 'react';
import { History, UserCheck } from 'lucide-react';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { countCoreOpenPositions } from '@/components/dashboard/WorkforceMatrixDashboard';
import { HRWorkspace } from '@/features/hr/HRWorkspace';
import type { HRTab } from '@/types/crewconnect';

export function HRDashboard() {
  const { state } = useCrewConnectStore();
  const [activeTab, setActiveTab] = useState<HRTab>('hiring');

  const openReqCount = useMemo(
    () => countCoreOpenPositions(state.companies, state.requirements),
    [state.companies, state.requirements]
  );

  const navItems: NavItem[] = [
    {
      id: 'hiring',
      label: 'Hiring Board',
      icon: UserCheck,
      badge: openReqCount,
    },
    {
      id: 'history',
      label: 'Hiring Log',
      icon: History,
    },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as HRTab)}
    >
      <HRWorkspace activeTab={activeTab} />
    </DashboardShell>
  );
}
