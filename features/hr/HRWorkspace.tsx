'use client';

import React from 'react';
import { History, ShieldCheck, UserCheck } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import {
  countCoreOpenPositions,
  WorkforceMatrixDashboard,
} from '@/components/dashboard/WorkforceMatrixDashboard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { HRTab } from '@/types/crewconnect';
import { formatShortDate } from '@/utils/format';

export function HRWorkspace({ activeTab }: { activeTab: HRTab }) {
  const { state, hrClosePosition } = useCrewConnectStore();

  const totalOpenPositions = countCoreOpenPositions(state.companies, state.requirements);

  return (
    <>
      {activeTab === 'hiring' && (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
                HR Hiring &amp; Closure Board
              </h1>
              <p className="mt-1 text-sm text-[#667085]">
                View live requirements across all units (read-only) and record hires in{' '}
                <strong className="text-[#087A4B]">Close</strong> when candidates are onboarded.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-[#F7F9F8] px-3 py-1.5 font-semibold text-[#344054]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#087A4B]" />
                Read-Only Site Data
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#087A4B]/20 bg-[#E5F5EC] px-3 py-1.5 font-semibold text-[#075C3C]">
                <UserCheck className="h-3.5 w-3.5 text-[#087A4B]" />
                {totalOpenPositions} Open to Close
              </span>
            </div>
          </div>

          <WorkforceMatrixDashboard
            companies={state.companies}
            designations={state.designations}
            requirements={state.requirements}
            availability={state.availability}
            mode="hr"
            onHrCloseRequirement={hrClosePosition}
          />
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Hiring Closure Log</h1>
            <p className="mt-1 text-sm text-[#667085]">
              Audit trail of positions closed by HR and workforce fulfillments across Company A – Company D.
            </p>
          </div>

          {state.activities.length === 0 ? (
            <EmptyState
              icon={History}
              title="No hiring closures logged yet"
              description="Closures recorded from the Hiring Board will appear here immediately."
            />
          ) : (
            <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#DCE3E8] bg-white">
              {state.activities.map((act) => (
                <div key={act.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
                  <p className="font-medium text-[#101828]">
                    <span className="font-semibold text-[#087A4B]">{act.actor}</span>{' '}
                    {act.summary}
                  </p>
                  <span className="shrink-0 text-[#667085]">{formatShortDate(act.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
