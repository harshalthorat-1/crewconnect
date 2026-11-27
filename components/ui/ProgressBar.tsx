'use client';

import React from 'react';
import { cn } from '@/utils/format';

export function ProgressBar({
  fulfilled,
  required,
}: {
  fulfilled: number;
  required: number;
}) {
  const pct = required > 0 ? Math.min(100, Math.round((fulfilled / required) * 100)) : 0;
  const isFulfilled = fulfilled >= required && required > 0;
  const isPartial = fulfilled > 0 && fulfilled < required;

  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          'inline-flex min-w-[44px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums',
          isFulfilled
            ? 'bg-[#E5F5EC] text-[#087A4B]'
            : isPartial
              ? 'bg-[#FFF7ED] text-[#C2410C]'
              : 'bg-[#FEF2F2] text-[#B42318]'
        )}
      >
        {fulfilled} / {required}
      </span>
      <div className="h-2 w-24 overflow-hidden rounded-full bg-[#EAECF0]">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            isFulfilled ? 'bg-[#087A4B]' : isPartial ? 'bg-[#F59E0B]' : 'bg-[#EAECF0]'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
