'use client';

import React, { useMemo, useState } from 'react';
import { Briefcase, ClipboardList, History, LayoutGrid, User } from 'lucide-react';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { CompanyWorkspace } from '@/features/company/CompanyWorkspace';
import type { CompanyTab } from '@/types/crewconnect';

export function CompanyManagerDashboard() {
  const { state, currentCompany } = useCrewConnectStore();
  const [activeTab, setActiveTab] = useState<CompanyTab>('dashboard');

  const cid = currentCompany?.id ?? '';

  const counts = useMemo(() => {
    const myReqIds = new Set(
      state.requirements.filter((r) => r.requesterCompanyId === cid).map((r) => r.id)
    );
    const pendingReceived = state.offers.filter(
      (o) => myReqIds.has(o.requirementId) && o.status === 'Pending'
    ).length;
    const totalAvailable = state.availability
      .filter((a) => a.companyId === cid)
      .reduce((sum, a) => sum + a.availableQty, 0);
    return { pendingReceived, totalAvailable };
  }, [state.requirements, state.offers, state.availability, cid]);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'requirements', label: 'Requirements', icon: ClipboardList },
    {
      id: 'availability',
      label: 'My Availability',
      icon: User,
      badge: counts.totalAvailable,
    },
    {
      id: 'offers',
      label: 'My Offers',
      icon: Briefcase,
      badge: counts.pendingReceived,
    },
    { id: 'history', label: 'History', icon: History },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as CompanyTab)}
    >
      <CompanyWorkspace activeTab={activeTab} onSelectTab={setActiveTab} />
    </DashboardShell>
  );
}
