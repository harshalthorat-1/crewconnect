'use client';

import React from 'react';
import { cn } from '@/utils/format';

export function DataTable({
  headers,
  children,
  className,
}: {
  headers: Array<{ label: string; align?: 'left' | 'right' | 'center' }>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-[#DCE3E8] bg-white',
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#EAECF0] bg-[#F7F9F8] text-xs font-medium text-[#667085]">
            <tr>
              {headers.map((h) => (
                <th
                  key={h.label}
                  className={cn(
                    'px-5 py-3 font-medium whitespace-nowrap',
                    h.align === 'right' && 'text-right',
                    h.align === 'center' && 'text-center'
                  )}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAECF0]">{children}</tbody>
        </table>
      </div>
    </div>
  );
}
