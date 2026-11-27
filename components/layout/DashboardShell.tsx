'use client';

import React, { useState } from 'react';
import { Sidebar, type NavItem } from '@/components/ui/Sidebar';
import { Topbar } from '@/components/ui/Topbar';

export type { NavItem };

export function DashboardShell({
  navItems,
  activeTab,
  onSelectTab,
  children,
}: {
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-white text-[#101828]">
      <Sidebar
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-6 sm:px-8 sm:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
