'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Forward, MapPin, Users } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import type { Requirement } from '@/types/crewconnect';
import { formatRequiredDate, formatShortDate, pluralizeRole } from '@/utils/format';

export function RequirementDetailsModal({
  requirement,
  open,
  onClose,
  onShareWorkers,
}: {
  requirement: Requirement | null;
  open: boolean;
  onClose: () => void;
  onShareWorkers?: (req: Requirement) => void;
}) {
  const { state, currentCompany } = useCrewConnectStore();

  if (!requirement) return null;

  const requester = state.companies.find((c) => c.id === requirement.requesterCompanyId);
  const remaining = Math.max(0, requirement.requiredQty - requirement.fulfilledQty);
  const canShare =
    !!currentCompany &&
    currentCompany.isActive &&
    currentCompany.id !== requirement.requesterCompanyId &&
    requirement.status !== 'Fulfilled';

  const relatedOffers = state.offers.filter((o) => o.requirementId === requirement.id);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${requirement.requiredQty} ${pluralizeRole(requirement.designationName, requirement.requiredQty)}`}
      subtitle={`Requested by ${requester?.name ?? ''}`}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCE3E8] bg-white px-4 py-2 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
          >
            Close
          </button>
          {canShare && onShareWorkers && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onShareWorkers(requirement);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              <Forward className="h-3.5 w-3.5" />
              Share Workers
            </button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] p-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#667085]">Fulfillment Progress</p>
            <ProgressBar fulfilled={requirement.fulfilledQty} required={requirement.requiredQty} />
          </div>
          <StatusBadge status={requirement.status} />
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-lg border border-[#DCE3E8] p-3">
            <span className="inline-flex items-center gap-1 text-[#667085]">
              <MapPin className="h-3.5 w-3.5" />
              Location
            </span>
            <p className="mt-1 font-semibold text-[#101828]">{requirement.location}</p>
          </div>
          <div className="rounded-lg border border-[#DCE3E8] p-3">
            <span className="inline-flex items-center gap-1 text-[#667085]">
              <Calendar className="h-3.5 w-3.5" />
              Required Date
            </span>
            <p className="mt-1 font-semibold text-[#101828]">
              {formatRequiredDate(requirement.requiredDate)}
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE3E8] p-3">
            <span className="inline-flex items-center gap-1 text-[#667085]">
              <Users className="h-3.5 w-3.5" />
              Remaining
            </span>
            <p className="mt-1 font-semibold text-[#087A4B] tabular-nums">{remaining} needed</p>
          </div>
        </div>

        {relatedOffers.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold text-[#101828]">
              Offers ({relatedOffers.length})
            </p>
            <div className="divide-y divide-[#EAECF0] rounded-lg border border-[#DCE3E8]">
              {relatedOffers.map((o) => {
                const supplier = state.companies.find((c) => c.id === o.supplierCompanyId);
                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#101828]">{supplier?.name}</span>
                      <span className="ml-2 text-[#667085]">
                        {o.offeredQty} workers · {formatShortDate(o.createdAt)}
                      </span>
                    </div>
                    <StatusBadge status={o.status} compact />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function ShareWorkersModal({
  requirement,
  open,
  onClose,
}: {
  requirement: Requirement | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!requirement) return null;
  return (
    <ShareWorkersForm
      key={`${requirement.id}-${open ? 'open' : 'closed'}`}
      requirement={requirement}
      open={open}
      onClose={onClose}
    />
  );
}

function ShareWorkersForm({
  requirement,
  open,
  onClose,
}: {
  requirement: Requirement;
  open: boolean;
  onClose: () => void;
}) {
  const { state, currentCompany, submitOffer } = useCrewConnectStore();

  const requester = state.companies.find((c) => c.id === requirement.requesterCompanyId);
  const remaining = Math.max(0, requirement.requiredQty - requirement.fulfilledQty);

  const myAvailable = useMemo(() => {
    if (!currentCompany) return 0;
    return state.availability
      .filter(
        (a) =>
          a.companyId === currentCompany.id && a.designationId === requirement.designationId
      )
      .reduce((sum, a) => sum + a.availableQty, 0);
  }, [state.availability, currentCompany, requirement.designationId]);

  const maxAllowed = Math.min(remaining, myAvailable);
  const [qty, setQty] = useState(maxAllowed > 0 ? Math.min(maxAllowed, remaining) : 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (myAvailable <= 0) {
      setError(`You have 0 available ${pluralizeRole(requirement.designationName, 2)}.`);
      return;
    }
    if (qty < 1 || qty > myAvailable) {
      setError(`You cannot provide more than your ${myAvailable} available workers.`);
      return;
    }
    if (qty > remaining) {
      setError(`Only ${remaining} workers remaining for this requirement.`);
      return;
    }
    setSubmitting(true);
    const res = await submitOffer(requirement.id, qty);
    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else {
      setError(res.message);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share Workers" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] text-xs">
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">Requesting company</span>
            <span className="font-semibold text-[#101828]">{requester?.name}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">Designation</span>
            <span className="font-semibold text-[#101828]">{requirement.designationName}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">Required quantity</span>
            <span className="font-semibold text-[#101828] tabular-nums">{requirement.requiredQty}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">Already fulfilled</span>
            <span className="font-semibold text-[#101828] tabular-nums">{requirement.fulfilledQty}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">Remaining quantity</span>
            <span className="font-semibold text-[#1D4ED8] tabular-nums">{remaining}</span>
          </div>
          <div className="flex justify-between px-4 py-2.5">
            <span className="text-[#667085]">My available quantity</span>
            <span className="font-semibold text-[#087A4B] tabular-nums">{myAvailable}</span>
          </div>
        </div>

        {myAvailable <= 0 ? (
          <div className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-xs text-[#B42318]">
            You have 0 available {pluralizeRole(requirement.designationName, 2)}. Add availability under{' '}
            <strong>My Availability</strong> first.
          </div>
        ) : (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#344054]">
              Number of workers I can provide (Max {maxAllowed})
            </label>
            <input
              type="number"
              min={1}
              max={maxAllowed}
              required
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm text-[#101828] tabular-nums focus:border-[#087A4B] focus:outline-none"
            />
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DCE3E8] bg-white px-4 py-2 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={maxAllowed <= 0 || submitting}
            className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Offer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
