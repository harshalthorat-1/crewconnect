'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3E8] bg-[#F7F9F8] px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E5F5EC] text-[#087A4B]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#101828]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#667085]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
