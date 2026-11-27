'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { cn, formatShortDate } from '@/utils/format';

export function NotificationPanel() {
  const {
    state,
    currentCompany,
    isAdmin,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCrewConnectStore();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const notifications = useMemo(() => {
    if (isAdmin) return state.notifications.filter((n) => n.forAdmin);
    if (!currentCompany) return [];
    return state.notifications.filter((n) => n.companyId === currentCompany.id);
  }, [state.notifications, isAdmin, currentCompany]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-[#344054] transition-colors hover:border-[#DCE3E8] hover:bg-[#F7F9F8]"
        aria-label="Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#087A4B] ring-2 ring-white" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-[#DCE3E8] bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-[#EAECF0] px-4 py-3">
            <span className="text-xs font-semibold text-[#101828]">
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-[11px] font-medium text-[#087A4B] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 divide-y divide-[#EAECF0] overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-[#667085]">
                No notifications yet
              </p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={cn(
                    'block w-full px-4 py-3 text-left transition-colors hover:bg-[#F7F9F8]',
                    !n.isRead && 'bg-[#E5F5EC]/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#101828]">{n.title}</p>
                    {!n.isRead && <span className="h-1.5 w-1.5 rounded-full bg-[#087A4B]" />}
                  </div>
                  <p className="mt-0.5 text-xs text-[#475467]">{n.message}</p>
                  <p className="mt-1 text-[10px] text-[#667085]">
                    {formatShortDate(n.createdAt)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
