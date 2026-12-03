'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Headphones,
  LogOut,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/format';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export function Sidebar({
  navItems,
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}: {
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { currentProfile, currentCompany, isAdmin, isHR, signOut } = useCrewConnectStore();
  const [helpOpen, setHelpOpen] = useState(false);

  const currentLabel = isAdmin
    ? currentProfile?.fullName ?? 'Platform Admin'
    : isHR
      ? currentProfile?.fullName ?? 'Corporate HR'
      : currentCompany?.name ?? 'Company';
  const currentSub = isAdmin
    ? currentProfile?.email ?? 'Admin'
    : isHR
      ? 'Talent Acquisition · Close Only'
      : `${currentCompany?.location ?? ''} · ${currentProfile?.fullName ?? 'Manager'}`;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#FBFDFC]">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087A4B] text-white shadow-2xs">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[17px] font-bold tracking-tight text-[#101828] leading-tight">
              CrewConnect
            </p>
            <p className="text-[11px] font-medium text-[#667085]">
              Need Workers? Share Workers.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#667085] hover:bg-[#E5F5EC] lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Authenticated Company / Role Card */}
      <div className="px-4 pb-4">
        <div className="flex w-full items-center justify-between rounded-xl border border-[#DCE3E8] bg-white px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#E5F5EC] text-[#087A4B]">
              {isAdmin ? (
                <Shield className="h-4 w-4" />
              ) : isHR ? (
                <UserCheck className="h-4 w-4" />
              ) : (
                <Building2 className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#101828] leading-tight">
                {currentLabel}
              </p>
              <p className="truncate text-xs text-[#667085]">{currentSub}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors',
                active
                  ? 'bg-[#E5F5EC] font-semibold text-[#075C3C]'
                  : 'font-medium text-[#475467] hover:bg-[#F2F4F3] hover:text-[#101828]'
              )}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={cn(
                    'h-[18px] w-[18px]',
                    active ? 'text-[#087A4B]' : 'text-[#667085]'
                  )}
                />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                    active
                      ? 'bg-[#087A4B] text-white'
                      : 'bg-[#E5F5EC] text-[#087A4B]'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Support + Sign Out */}
      <div className="space-y-2 p-4">
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="flex w-full items-center justify-between rounded-xl bg-[#EAF6EF] px-4 py-3.5 text-left transition-colors hover:bg-[#DDF1E5]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#087A4B] shadow-2xs">
              <Headphones className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#101828]">Need Help?</p>
              <p className="text-[11px] text-[#667085]">Get support anytime.</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#087A4B]" />
        </button>

        <button
          type="button"
          onClick={() => void signOut()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-xs font-medium text-[#475467] transition-colors hover:bg-[#F7F9F8] hover:text-[#101828]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="CrewConnect Guide"
        subtitle="Need Workers? Share Workers."
        size="sm"
      >
        <div className="space-y-3 text-xs text-[#475467]">
          <div className="space-y-2 rounded-lg border border-[#DCE3E8] bg-[#F7F9F8] p-3.5">
            <p className="font-semibold text-[#101828]">How workforce sharing works:</p>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                <strong>Publish a requirement</strong> from <em>Requirements</em> when you need
                workers.
              </li>
              <li>
                <strong>Share workers</strong> from any card under{' '}
                <em>Requirements from Other Companies</em>.
              </li>
              <li>
                <strong>Accept or Reject</strong> incoming offers in <em>My Offers</em>. Accepting
                atomically updates Supabase availability and shared history.
              </li>
            </ol>
          </div>
        </div>
      </Modal>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[290px] xl:w-[316px] shrink-0 border-r border-[#DCE3E8] bg-[#FBFDFC] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#101828]/35" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-[300px] border-r border-[#DCE3E8] bg-[#FBFDFC] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
