'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Check,
  ClipboardList,
  Edit2,
  Eye,
  History,
  Inbox,
  MapPin,
  MoreVertical,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { DesignationCombobox } from '@/components/ui/DesignationCombobox';
import { DesignationIcon } from '@/components/ui/DesignationIcon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatCard } from '@/components/ui/StatCard';
import { RequirementForm } from '@/components/ui/RequirementForm';
import { RequirementCard } from '@/components/ui/RequirementCard';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmationDialog, Modal } from '@/components/ui/Modal';
import { RequirementDetailsModal, ShareWorkersModal } from '@/features/company/ShareWorkersModal';
import type { AvailabilityEntry, CompanyTab, Requirement } from '@/types/crewconnect';
import {
  cn,
  formatCompactDate,
  formatHistoryStatement,
  formatShortDate,
} from '@/utils/format';

export function CompanyWorkspace({
  activeTab,
  onSelectTab,
}: {
  activeTab: CompanyTab;
  onSelectTab: (tab: CompanyTab) => void;
}) {
  const {
    state,
    currentCompany,
    removeRequirement,
    acceptOffer,
    rejectOffer,
    addAvailability,
    updateAvailabilityQty,
    removeAvailability,
  } = useCrewConnectStore();

  const [shareTarget, setShareTarget] = useState<Requirement | null>(null);
  const [detailTarget, setDetailTarget] = useState<Requirement | null>(null);
  const [addAvailOpen, setAddAvailOpen] = useState(false);
  const [editAvailTarget, setEditAvailTarget] = useState<AvailabilityEntry | null>(null);
  const [editQty, setEditQty] = useState(0);
  const [reqSubTab, setReqSubTab] = useState<'my' | 'shared'>('my');
  const [showAllOtherReqs, setShowAllOtherReqs] = useState(false);
  const [openMenuReqId, setOpenMenuReqId] = useState<string | null>(null);
  const [deleteReqTarget, setDeleteReqTarget] = useState<Requirement | null>(null);
  const [offersTab, setOffersTab] = useState<'received' | 'sent'>('received');

  const [availForm, setAvailForm] = useState({
    designationId: '',
    availableQty: 2,
    location: currentCompany?.location ?? 'Pune',
  });

  const selectedAvailDesId = availForm.designationId || state.designations[0]?.id || '';

  const otherReqsRef = useRef<HTMLDivElement>(null);

  const cid = currentCompany?.id ?? '';

  const otherRequirements = useMemo(() => {
    const activeIds = new Set(state.companies.filter((c) => c.isActive).map((c) => c.id));
    return state.requirements.filter(
      (r) =>
        r.requesterCompanyId !== cid &&
        activeIds.has(r.requesterCompanyId) &&
        r.status !== 'Fulfilled'
    );
  }, [state.requirements, state.companies, cid]);

  const myRequirements = useMemo(
    () => state.requirements.filter((r) => r.requesterCompanyId === cid),
    [state.requirements, cid]
  );

  // Requirements from other companies that this company has sent an offer on
  const sharedRequirements = useMemo(() => {
    const offeredReqIds = new Set(
      state.offers.filter((o) => o.supplierCompanyId === cid).map((o) => o.requirementId)
    );
    return state.requirements.filter(
      (r) => r.requesterCompanyId !== cid && offeredReqIds.has(r.id)
    );
  }, [state.requirements, state.offers, cid]);

  const myAvailability = useMemo(
    () => state.availability.filter((a) => a.companyId === cid),
    [state.availability, cid]
  );

  const totalAvailableWorkers = useMemo(
    () => myAvailability.reduce((sum, a) => sum + a.availableQty, 0),
    [myAvailability]
  );

  const myReqIds = useMemo(() => new Set(myRequirements.map((r) => r.id)), [myRequirements]);

  const offersReceived = useMemo(
    () => state.offers.filter((o) => myReqIds.has(o.requirementId)),
    [state.offers, myReqIds]
  );

  const offersSent = useMemo(
    () => state.offers.filter((o) => o.supplierCompanyId === cid),
    [state.offers, cid]
  );

  const pendingOffersCount = useMemo(
    () =>
      offersReceived.filter((o) => o.status === 'Pending').length +
      offersSent.filter((o) => o.status === 'Pending').length,
    [offersReceived, offersSent]
  );

  const myHistory = useMemo(
    () =>
      state.fulfillments.filter(
        (f) => f.requesterCompanyId === cid || f.supplierCompanyId === cid
      ),
    [state.fulfillments, cid]
  );

  const workersReceivedCount = useMemo(
    () =>
      state.fulfillments
        .filter((f) => f.requesterCompanyId === cid)
        .reduce((s, f) => s + f.quantity, 0),
    [state.fulfillments, cid]
  );

  const workersSharedCount = useMemo(
    () =>
      state.fulfillments
        .filter((f) => f.supplierCompanyId === cid)
        .reduce((s, f) => s + f.quantity, 0),
    [state.fulfillments, cid]
  );

  const handleAddAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addAvailability({
      ...availForm,
      designationId: selectedAvailDesId,
    });
    if (res.ok) setAddAvailOpen(false);
  };

  const handleSaveEditQty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAvailTarget) return;
    const res = await updateAvailabilityQty(editAvailTarget.id, editQty);
    if (res.ok) setEditAvailTarget(null);
  };

  const visibleOtherReqs = showAllOtherReqs
    ? otherRequirements
    : otherRequirements.slice(0, 4);

  const renderAvailabilityTable = () => (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#101828]">My Available Workforce</h2>
          <p className="text-xs text-[#667085]">
            Total available workers:{' '}
            <strong className="text-[#087A4B] tabular-nums">{totalAvailableWorkers}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddAvailOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#087A4B] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#075C3C]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Availability
        </button>
      </div>

      {myAvailability.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No available workers listed"
          description="Add your available workers by designation so other companies can request support."
          action={
            <button
              type="button"
              onClick={() => setAddAvailOpen(true)}
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              Add Availability
            </button>
          }
        />
      ) : (
        <DataTable
          headers={[
            { label: 'Designation' },
            { label: 'Available' },
            { label: 'Location' },
            { label: 'Actions', align: 'right' },
          ]}
        >
          {myAvailability.map((row) => (
            <tr key={row.id} className="hover:bg-[#F7F9F8]">
              <td className="px-5 py-3.5">
                <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#101828]">
                  <DesignationIcon name={row.designationName} />
                  {row.designationName}
                </span>
              </td>
              <td className="px-5 py-3.5">
                <span className="inline-flex min-w-8 items-center justify-center rounded-md bg-[#E5F5EC] px-2.5 py-0.5 text-xs font-bold text-[#087A4B] tabular-nums">
                  {row.availableQty}
                </span>
              </td>
              <td className="px-5 py-3.5 text-xs text-[#475467]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#667085]" />
                  {row.location}
                </span>
              </td>
              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditAvailTarget(row);
                      setEditQty(row.availableQty);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
                  >
                    <Edit2 className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAvailability(row.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#667085] hover:border-[#FECDCA] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  );

  return (
    <>
      {/* 1. DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
                Welcome, {currentCompany?.name}
              </h1>
              <p className="mt-1 text-sm text-[#667085]">
                Need workers or ready to share? Manage your workforce exchange in one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectTab('availability')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#DCE3E8] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F7F9F8]"
              >
                <Users className="h-4 w-4 text-[#087A4B]" />
                Manage Availability
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('requirements')}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white hover:bg-[#075C3C]"
              >
                <Plus className="h-4 w-4" />
                Create Requirement
              </button>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Open Requirements"
              value={otherRequirements.length}
              sublabel="From partner companies"
              icon={ClipboardList}
              onClick={() => onSelectTab('requirements')}
            />
            <StatCard
              label="Available Workers"
              value={totalAvailableWorkers}
              sublabel="Ready to share"
              icon={Users}
              onClick={() => onSelectTab('availability')}
            />
            <StatCard
              label="Pending Offers"
              value={pendingOffersCount}
              sublabel="Received & sent"
              icon={Inbox}
              onClick={() => onSelectTab('offers')}
            />
          </div>

          {/* Requirements from Other Companies */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#101828]">
                Requirements from Other Companies
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab('requirements')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#087A4B] hover:underline"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {otherRequirements.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No open requirements right now"
                description="Published requirements from other active companies will appear here immediately."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {otherRequirements.slice(0, 4).map((req) => {
                  const requester = state.companies.find((c) => c.id === req.requesterCompanyId);
                  return (
                    <RequirementCard
                      key={req.id}
                      requirement={req}
                      companyName={requester?.name ?? ''}
                      disabled={!currentCompany?.isActive}
                      onViewDetails={setDetailTarget}
                      onShareWorkers={setShareTarget}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* My Available Workforce + Recent Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">{renderAvailabilityTable()}</div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#101828]">Recent Activity</h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('history')}
                  className="text-xs font-semibold text-[#087A4B] hover:underline"
                >
                  History
                </button>
              </div>
              <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#DCE3E8] bg-white">
                {state.activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="px-4 py-3 text-xs">
                    <p className="font-medium text-[#101828]">
                      <span className="font-semibold text-[#087A4B]">{act.actor}</span>{' '}
                      {act.summary}
                    </p>
                    <p className="mt-1 text-[11px] text-[#667085]">
                      {formatShortDate(act.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. REQUIREMENTS PAGE (MATCHES SCREENSHOT REFERENCE) */}
      {activeTab === 'requirements' && (
        <div className="space-y-7">
          {/* Top Page Header + Right Action Pills */}
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Requirements</h1>
              <p className="mt-1 text-sm text-[#667085]">
                Create your worker requirement or share workers with other companies.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  otherReqsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="flex items-center gap-3 rounded-xl border border-[#DCE3E8] bg-white px-4 py-2.5 text-left transition-colors hover:border-[#087A4B]/50 hover:bg-[#F7F9F8]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5F5EC] text-[#087A4B]">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#101828]">Find Workers</p>
                  <p className="text-[11px] text-[#667085]">From other companies</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  otherReqsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="flex items-center gap-3 rounded-xl border border-[#DCE3E8] bg-white px-4 py-2.5 text-left transition-colors hover:border-[#087A4B]/50 hover:bg-[#F7F9F8]"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E5F5EC] text-[#087A4B]">
                  <ArrowLeftRight className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#101828]">Share Workers</p>
                  <p className="text-[11px] text-[#667085]">To other companies</p>
                </div>
              </button>
            </div>
          </div>

          {/* Horizontal Light-Green Create Requirement Panel */}
          <RequirementForm />

          {/* My Requirements / Shared Requirements Tabs + Table */}
          <div className="space-y-4">
            <div className="flex items-center gap-6 border-b border-[#EAECF0]">
              <button
                type="button"
                onClick={() => setReqSubTab('my')}
                className={cn(
                  '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                  reqSubTab === 'my'
                    ? 'border-[#087A4B] font-semibold text-[#101828]'
                    : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
                )}
              >
                My Requirements
              </button>
              <button
                type="button"
                onClick={() => setReqSubTab('shared')}
                className={cn(
                  '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                  reqSubTab === 'shared'
                    ? 'border-[#087A4B] font-semibold text-[#101828]'
                    : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
                )}
              >
                Shared Requirements
              </button>
            </div>

            {(() => {
              const rows = reqSubTab === 'my' ? myRequirements : sharedRequirements;
              if (rows.length === 0) {
                return (
                  <EmptyState
                    icon={ClipboardList}
                    title={
                      reqSubTab === 'my'
                        ? 'No requirements published yet'
                        : 'No shared requirements yet'
                    }
                    description={
                      reqSubTab === 'my'
                        ? 'Use the Create a Requirement panel above to post your worker need.'
                        : 'Requirements you offer workers for will appear here.'
                    }
                  />
                );
              }
              return (
                <DataTable
                  headers={[
                    { label: 'Designation' },
                    { label: 'Workers' },
                    { label: 'Location' },
                    { label: 'Required Date' },
                    { label: 'Status' },
                    { label: 'Actions', align: 'right' },
                  ]}
                >
                  {rows.map((req) => {
                    const comp = state.companies.find((c) => c.id === req.requesterCompanyId);
                    const isMine = req.requesterCompanyId === cid;
                    return (
                      <tr key={req.id} className="hover:bg-[#F7F9F8]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <DesignationIcon name={req.designationName} />
                            <div>
                              <span className="text-sm font-medium text-[#101828]">
                                {req.designationName}
                              </span>
                              {!isMine && (
                                <span className="ml-2 text-xs text-[#667085]">
                                  · {comp?.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <ProgressBar fulfilled={req.fulfilledQty} required={req.requiredQty} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#475467]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#667085]" />
                            {req.location}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#475467] whitespace-nowrap">
                          {req.requiredDate ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-[#667085]" />
                              {formatCompactDate(req.requiredDate)}
                            </span>
                          ) : (
                            <span className="text-[#98A2B3]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="relative px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailTarget(req)}
                              className="rounded-lg p-1.5 text-[#667085] transition-colors hover:bg-[#EAECF0] hover:text-[#101828]"
                              title="View details"
                              aria-label="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenuReqId(openMenuReqId === req.id ? null : req.id)
                                }
                                className="rounded-lg p-1.5 text-[#667085] transition-colors hover:bg-[#EAECF0] hover:text-[#101828]"
                                title="More options"
                                aria-label="More options"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                              {openMenuReqId === req.id && (
                                <div className="absolute right-0 z-30 mt-1 w-40 overflow-hidden rounded-lg border border-[#DCE3E8] bg-white py-1 text-left shadow-lg">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuReqId(null);
                                      setDetailTarget(req);
                                    }}
                                    className="block w-full px-3 py-1.5 text-xs text-[#344054] hover:bg-[#F7F9F8]"
                                  >
                                    View Details
                                  </button>
                                  {isMine ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuReqId(null);
                                          onSelectTab('offers');
                                        }}
                                        className="block w-full px-3 py-1.5 text-xs text-[#344054] hover:bg-[#F7F9F8]"
                                      >
                                        Review Offers
                                      </button>
                                      {req.fulfilledQty === 0 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenMenuReqId(null);
                                            setDeleteReqTarget(req);
                                          }}
                                          className="block w-full px-3 py-1.5 text-xs text-[#B42318] hover:bg-[#FEF3F2]"
                                        >
                                          Remove Requirement
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    req.status !== 'Fulfilled' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuReqId(null);
                                          setShareTarget(req);
                                        }}
                                        className="block w-full px-3 py-1.5 text-xs font-medium text-[#087A4B] hover:bg-[#E5F5EC]"
                                      >
                                        Share Workers
                                      </button>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </DataTable>
              );
            })()}
          </div>

          {/* Requirements from Other Companies */}
          <div ref={otherReqsRef} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#101828]">
                Requirements from Other Companies
              </h2>
              {otherRequirements.length > 2 && (
                <button
                  type="button"
                  onClick={() => setShowAllOtherReqs((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#087A4B] hover:underline"
                >
                  {showAllOtherReqs ? 'Show Less' : `View All (${otherRequirements.length})`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {otherRequirements.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No open requirements from other companies"
                description="When partner companies publish requirements, they will appear here ready for sharing."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {visibleOtherReqs.map((req) => {
                  const requester = state.companies.find((c) => c.id === req.requesterCompanyId);
                  return (
                    <RequirementCard
                      key={req.id}
                      requirement={req}
                      companyName={requester?.name ?? ''}
                      disabled={!currentCompany?.isActive}
                      onViewDetails={setDetailTarget}
                      onShareWorkers={setShareTarget}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MY AVAILABILITY */}
      {activeTab === 'availability' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">My Availability</h1>
            <p className="mt-1 text-sm text-[#667085]">
              Maintain available workers by designation. Accepted offers update quantities automatically.
            </p>
          </div>
          {renderAvailabilityTable()}
        </div>
      )}

      {/* 4. MY OFFERS */}
      {activeTab === 'offers' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">My Offers</h1>
            <p className="mt-1 text-sm text-[#667085]">
              Accept or reject incoming offers on your requirements, or track offers sent to others.
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-[#EAECF0]">
            <button
              type="button"
              onClick={() => setOffersTab('received')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                offersTab === 'received'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              Offers Received ({offersReceived.length})
            </button>
            <button
              type="button"
              onClick={() => setOffersTab('sent')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                offersTab === 'sent'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              Offers Sent ({offersSent.length})
            </button>
          </div>

          {(offersTab === 'received' ? offersReceived : offersSent).length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={offersTab === 'received' ? 'No offers received yet' : 'No offers sent yet'}
              description={
                offersTab === 'received'
                  ? 'Incoming offers from partner companies for your requirements will appear here.'
                  : 'Use Share Workers on any open requirement to send an offer.'
              }
            />
          ) : (
            <DataTable
              headers={
                offersTab === 'received'
                  ? [
                      { label: 'Company' },
                      { label: 'Designation' },
                      { label: 'Quantity' },
                      { label: 'Location' },
                      { label: 'Status' },
                      { label: 'Date' },
                      { label: 'Actions', align: 'right' },
                    ]
                  : [
                      { label: 'Company' },
                      { label: 'Designation' },
                      { label: 'Quantity' },
                      { label: 'Location' },
                      { label: 'Status' },
                      { label: 'Date' },
                    ]
              }
            >
              {(offersTab === 'received' ? offersReceived : offersSent).map((offer) => {
                const req = state.requirements.find((r) => r.id === offer.requirementId);
                const partner =
                  offersTab === 'received'
                    ? state.companies.find((c) => c.id === offer.supplierCompanyId)
                    : req
                      ? state.companies.find((c) => c.id === req.requesterCompanyId)
                      : undefined;

                return (
                  <tr key={offer.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-5 py-3.5 font-semibold text-[#101828] whitespace-nowrap">
                      {partner?.name}
                    </td>
                    <td className="px-5 py-3.5 text-[#344054]">
                      <span className="inline-flex items-center gap-2">
                        <DesignationIcon name={req?.designationName ?? ''} />
                        {req?.designationName}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#101828] tabular-nums">
                      {offer.offeredQty}
                    </td>
                    <td className="px-5 py-3.5 text-[#475467]">{req?.location}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={offer.status} />
                    </td>
                    <td className="px-5 py-3.5 text-[#667085] whitespace-nowrap">
                      {formatShortDate(offer.createdAt)}
                    </td>
                    {offersTab === 'received' && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {offer.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => acceptOffer(offer.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#087A4B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#075C3C]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectOffer(offer.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#98A2B3]">Processed</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </DataTable>
          )}
        </div>
      )}

      {/* 5. HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Workforce History</h1>
            <p className="mt-1 text-sm text-[#667085]">
              Shared ledger of workers received from and shared with partner companies.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              label="Workers Received"
              value={workersReceivedCount}
              sublabel="Supplied by partner companies"
              icon={Users}
            />
            <StatCard
              label="Workers Shared"
              value={workersSharedCount}
              sublabel="Provided to partner companies"
              icon={History}
            />
          </div>

          {myHistory.length === 0 ? (
            <EmptyState
              icon={History}
              title="No workforce history yet"
              description="Fulfillment records appear automatically when an offer is accepted."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {myHistory.map((item) => {
                  const reqComp = state.companies.find((c) => c.id === item.requesterCompanyId);
                  const supComp = state.companies.find((c) => c.id === item.supplierCompanyId);
                  const statement = formatHistoryStatement(
                    item,
                    cid,
                    reqComp?.name ?? '',
                    supComp?.name ?? ''
                  );
                  return (
                    <div
                      key={`stmt-${item.id}`}
                      className="rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] px-4 py-3.5 text-xs"
                    >
                      <p className="font-semibold text-[#101828]">{statement}</p>
                      <p className="mt-1 text-[11px] text-[#667085]">
                        {item.location} · {formatShortDate(item.date)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <DataTable
                headers={[
                  { label: 'Company Name' },
                  { label: 'Designation' },
                  { label: 'Quantity' },
                  { label: 'Location' },
                  { label: 'Date' },
                  { label: 'Status' },
                ]}
              >
                {myHistory.map((item) => {
                  const isReceived = item.requesterCompanyId === cid;
                  const partner = state.companies.find(
                    (c) => c.id === (isReceived ? item.supplierCompanyId : item.requesterCompanyId)
                  );
                  return (
                    <tr key={item.id} className="hover:bg-[#F7F9F8]">
                      <td className="px-5 py-3.5 font-semibold text-[#101828]">{partner?.name}</td>
                      <td className="px-5 py-3.5 text-[#344054]">
                        <span className="inline-flex items-center gap-2">
                          <DesignationIcon name={item.designationName} />
                          {item.designationName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#101828] tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="px-5 py-3.5 text-[#475467]">{item.location}</td>
                      <td className="px-5 py-3.5 text-[#667085] whitespace-nowrap">
                        {formatShortDate(item.date)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={isReceived ? 'Received' : 'Shared'} />
                      </td>
                    </tr>
                  );
                })}
              </DataTable>
            </>
          )}
        </div>
      )}

      {/* Modals */}
      <RequirementDetailsModal
        requirement={detailTarget}
        open={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        onShareWorkers={setShareTarget}
      />

      <ShareWorkersModal
        requirement={shareTarget}
        open={!!shareTarget}
        onClose={() => setShareTarget(null)}
      />

      <Modal
        open={addAvailOpen}
        onClose={() => setAddAvailOpen(false)}
        title="Add Availability"
        size="sm"
      >
        <form onSubmit={handleAddAvailability} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">Designation</label>
            <DesignationCombobox
              value={selectedAvailDesId}
              onChange={(id) => setAvailForm({ ...availForm, designationId: id })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">
              Available Quantity
            </label>
            <input
              type="number"
              min={1}
              required
              value={availForm.availableQty}
              onChange={(e) => setAvailForm({ ...availForm, availableQty: Number(e.target.value) })}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm tabular-nums focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">Location</label>
            <input
              type="text"
              required
              value={availForm.location}
              onChange={(e) => setAvailForm({ ...availForm, location: e.target.value })}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddAvailOpen(false)}
              className="rounded-lg border border-[#DCE3E8] px-4 py-2 text-xs font-medium text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              Save Availability
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editAvailTarget}
        onClose={() => setEditAvailTarget(null)}
        title={`Edit ${editAvailTarget?.designationName ?? ''} Quantity`}
        size="sm"
      >
        <form onSubmit={handleSaveEditQty} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">
              Available Quantity
            </label>
            <input
              type="number"
              min={0}
              required
              value={editQty}
              onChange={(e) => setEditQty(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm tabular-nums focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditAvailTarget(null)}
              className="rounded-lg border border-[#DCE3E8] px-4 py-2 text-xs font-medium text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              Update Quantity
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={!!deleteReqTarget}
        onClose={() => setDeleteReqTarget(null)}
        onConfirm={() => {
          if (deleteReqTarget) removeRequirement(deleteReqTarget.id);
        }}
        title="Remove Requirement?"
        description={`Remove your ${deleteReqTarget?.designationName ?? ''} requirement in ${deleteReqTarget?.location ?? ''}?`}
        confirmLabel="Remove"
        variant="danger"
      />
    </>
  );
}
