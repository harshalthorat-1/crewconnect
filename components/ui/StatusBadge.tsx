'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/utils/format';
import type { OfferStatus, RequirementStatus } from '@/types/crewconnect';

export function StatusBadge({
  status,
  compact = false,
}: {
  status: RequirementStatus | OfferStatus | 'Active' | 'Inactive' | 'Received' | 'Shared';
  compact?: boolean;
}) {
  if (status === 'Fulfilled') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full border border-[#BCE3CE] bg-[#E5F5EC] font-medium text-[#087A4B] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <Check className="h-3 w-3 stroke-[2.5]" />
        Fulfilled
      </span>
    );
  }

  if (status === 'Open') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] font-medium text-[#1D4ED8] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
        Open
      </span>
    );
  }

  if (status === 'Partially Fulfilled') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] font-medium text-[#C2410C] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" />
        Partially Fulfilled
      </span>
    );
  }

  if (status === 'Accepted' || status === 'Active' || status === 'Shared') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#BCE3CE] bg-[#E5F5EC] font-medium text-[#087A4B] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#087A4B]" />
        {status}
      </span>
    );
  }

  if (status === 'Received') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] font-medium text-[#1D4ED8] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
        Received
      </span>
    );
  }

  if (status === 'Pending') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] font-medium text-[#C2410C] whitespace-nowrap',
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" />
        Pending
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[#DCE3E8] bg-[#F7F9F8] font-medium text-[#667085] whitespace-nowrap',
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#98A2B3]" />
      {status}
    </span>
  );
}
