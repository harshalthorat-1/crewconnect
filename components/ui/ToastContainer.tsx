'use client';

import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { cn } from '@/utils/format';

export function ToastContainer() {
  const { toasts, dismissToast } = useCrewConnectStore();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-5 bottom-5 z-[60] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-md',
            toast.type === 'success'
              ? 'border-[#BCE3CE]'
              : toast.type === 'error'
                ? 'border-[#FECDCA]'
                : 'border-[#DCE3E8]'
          )}
        >
          {toast.type === 'success' && (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#087A4B]" />
          )}
          {toast.type === 'error' && (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D20]" />
          )}
          {toast.type === 'info' && (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#087A4B]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#101828]">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-[#667085]">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="rounded p-0.5 text-[#667085] hover:bg-[#F7F9F8] hover:text-[#101828]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
