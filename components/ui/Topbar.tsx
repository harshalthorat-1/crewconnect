'use client';

import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, LogOut, Menu } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { NotificationPanel } from '@/components/ui/NotificationPanel';
import { Modal } from '@/components/ui/Modal';

export function Topbar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const { currentProfile, currentCompany, isAdmin, isHR, signOut, pushToast } = useCrewConnectStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = isAdmin
    ? 'AD'
    : isHR
      ? 'HR'
      : currentCompany?.name.replace('Company ', '').slice(0, 2).toUpperCase() ??
        currentProfile?.fullName.slice(0, 2).toUpperCase() ??
        'M';

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast({
        type: 'error',
        title: 'Password Too Short',
        description: 'Password must be at least 6 characters.',
      });
      return;
    }
    setSavingPw(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        pushToast({ type: 'error', title: 'Update Failed', description: error.message });
      } else {
        pushToast({
          type: 'success',
          title: 'Password Updated',
          description: 'Use your new password next time you sign in.',
        });
        setNewPassword('');
        setPwOpen(false);
      }
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#EAECF0] bg-white px-5 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-[#DCE3E8] p-2 text-[#475467] hover:bg-[#F7F9F8] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {currentCompany && !currentCompany.isActive && (
          <span className="rounded-full border border-[#FECDCA] bg-[#FEF3F2] px-2.5 py-0.5 text-xs font-medium text-[#B42318]">
            Company Inactive — Actions paused by Admin
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <NotificationPanel />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E5F5EC] text-sm font-semibold text-[#075C3C] ring-1 ring-[#BCE3CE] transition-colors hover:bg-[#D5EFE0]"
            aria-label="Profile menu"
          >
            {initials}
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-[#DCE3E8] bg-white shadow-lg">
              <div className="border-b border-[#EAECF0] px-4 py-3">
                <p className="text-xs font-semibold text-[#101828]">
                  {currentProfile?.fullName}
                </p>
                <p className="truncate text-[11px] text-[#667085]">{currentProfile?.email}</p>
                <p className="mt-1 text-[11px] font-medium text-[#087A4B]">
                  {isAdmin ? 'Admin' : `Manager · ${currentCompany?.name ?? ''}`}
                </p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setPwOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#087A4B]" />
                  Change My Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Change My Password"
        subtitle={currentProfile?.email}
        size="sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">
              New Password (minimum 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwOpen(false)}
              className="rounded-lg border border-[#DCE3E8] px-4 py-2 text-xs font-medium text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPw}
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C] disabled:opacity-50"
            >
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </header>
  );
}
