'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/format';

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-start justify-between rounded-xl border border-[#DCE3E8] bg-white p-5 transition-colors',
        onClick && 'cursor-pointer hover:border-[#087A4B]/40 hover:bg-[#F7F9F8]'
      )}
    >
      <div>
        <p className="text-xs font-medium text-[#667085]">{label}</p>
        <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
          {value}
        </p>
        {sublabel && <p className="mt-1 text-xs text-[#667085]">{sublabel}</p>}
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E5F5EC] text-[#087A4B]">
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}
