'use client';

import React from 'react';
import { Building2, Calendar, Forward, MapPin, Users } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Requirement } from '@/types/crewconnect';
import { cn, formatRequiredDate, pluralizeRole } from '@/utils/format';

export function RequirementCard({
  requirement,
  companyName,
  disabled,
  onViewDetails,
  onShareWorkers,
}: {
  requirement: Requirement;
  companyName: string;
  disabled?: boolean;
  onViewDetails: (req: Requirement) => void;
  onShareWorkers: (req: Requirement) => void;
}) {
  const remaining = Math.max(0, requirement.requiredQty - requirement.fulfilledQty);

  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#DCE3E8] bg-white p-5 transition-colors hover:border-[#B8C4CC]">
      <div>
        {/* Top Row: Company + Status Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#344054]">
            <Building2 className="h-4 w-4 text-[#667085]" />
            <span>{companyName}</span>
          </div>
          <StatusBadge status={requirement.status} compact />
        </div>

        {/* Workers Needed Title */}
        <div className="mt-3 flex items-center gap-2">
          <Users className="h-4.5 w-4.5 text-[#344054]" />
          <h3 className="text-base font-bold text-[#101828]">
            {remaining} {pluralizeRole(requirement.designationName, remaining)}
          </h3>
          {requirement.fulfilledQty > 0 && (
            <span className="text-xs font-medium text-[#667085] tabular-nums">
              ({requirement.fulfilledQty}/{requirement.requiredQty} fulfilled)
            </span>
          )}
        </div>

        {/* Metadata Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#667085]" />
            {requirement.location}
          </span>
          <span className="text-[#DCE3E8]">|</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-[#667085]" />
            {formatRequiredDate(requirement.requiredDate)}
          </span>
          <span className="text-[#DCE3E8]">|</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#344054]">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                requirement.status === 'Partially Fulfilled'
                  ? 'bg-[#EA580C]'
                  : requirement.status === 'Fulfilled'
                    ? 'bg-[#087A4B]'
                    : 'bg-[#16A34A]'
              )}
            />
            {requirement.status}
          </span>
        </div>
      </div>

      {/* Bottom Action Row */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onViewDetails(requirement)}
          className="h-9 rounded-lg border border-[#DCE3E8] bg-white px-3 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F7F9F8]"
        >
          View Details
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onShareWorkers(requirement)}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#087A4B] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#075C3C] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Forward className="h-3.5 w-3.5" />
          Share Workers
        </button>
      </div>
    </div>
  );
}
