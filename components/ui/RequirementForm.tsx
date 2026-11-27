'use client';

import React, { useState } from 'react';
import { Calendar, MapPin, Plus, Users } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { DesignationCombobox } from '@/components/ui/DesignationCombobox';

export function RequirementForm({ onPublished }: { onPublished?: () => void }) {
  const { state, currentCompany, createRequirement } = useCrewConnectStore();

  const [designationId, setDesignationId] = useState('');
  const [requiredQty, setRequiredQty] = useState(2);
  const [location, setLocation] = useState(currentCompany?.location ?? 'Pune');
  const [requiredDate, setRequiredDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedDesignationId = designationId || state.designations[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await createRequirement({
      designationId: selectedDesignationId,
      requiredQty,
      location,
      requiredDate,
    });
    setSubmitting(false);
    if (res.ok) {
      setRequiredQty(2);
      setRequiredDate('');
      onPublished?.();
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#DCE3E8] bg-white">
      <div className="flex flex-col lg:flex-row">
        {/* Left Light-Green Panel */}
        <div className="relative flex flex-col justify-center bg-gradient-to-br from-[#DDF3E6] via-[#EDF8F1] to-white px-6 py-6 lg:w-[270px] lg:shrink-0">
          {/* Minimal Clipboard + Worker Illustration */}
          <div className="mb-3">
            <svg
              width="68"
              height="60"
              viewBox="0 0 68 60"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <g transform="rotate(-8 28 30)">
                <rect
                  x="10"
                  y="8"
                  width="34"
                  height="42"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#087A4B"
                  strokeWidth="2"
                />
                <rect x="19" y="4" width="16" height="7" rx="3" fill="#087A4B" />
                <circle cx="18" cy="21" r="2" fill="#087A4B" />
                <rect x="23" y="19.5" width="14" height="3" rx="1.5" fill="#BCE3CE" />
                <circle cx="18" cy="29" r="2" fill="#087A4B" />
                <rect x="23" y="27.5" width="12" height="3" rx="1.5" fill="#BCE3CE" />
                <circle cx="18" cy="37" r="2" fill="#087A4B" />
                <rect x="23" y="35.5" width="10" height="3" rx="1.5" fill="#BCE3CE" />
              </g>
              {/* Small accent sparkles */}
              <path
                d="M52 10L55 6M56 15L61 13"
                stroke="#087A4B"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Green person badge */}
              <circle cx="46" cy="40" r="11" fill="#087A4B" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="46" cy="37" r="3" fill="#FFFFFF" />
              <path
                d="M40.5 45.5C41.4 43.2 43.5 42 46 42C48.5 42 50.6 43.2 51.5 45.5"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <h2 className="text-[17px] font-bold leading-snug text-[#101828]">
            Create a<br />
            Requirement
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#475467]">
            Post your worker need and get support from other companies.
          </p>
        </div>

        {/* Right Inline Form */}
        <form onSubmit={handleSubmit} className="flex-1 bg-white p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            {/* Row 1 */}
            <div className="sm:col-span-6">
              <label className="mb-1.5 block text-xs font-medium text-[#344054]">
                Designation <span className="text-[#D92D20]">*</span>
              </label>
              <DesignationCombobox
                value={selectedDesignationId}
                onChange={setDesignationId}
              />
            </div>

            <div className="sm:col-span-6">
              <label className="mb-1.5 block text-xs font-medium text-[#344054]">
                Workers Required <span className="text-[#D92D20]">*</span>
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                <input
                  type="number"
                  min={1}
                  required
                  value={requiredQty}
                  onChange={(e) => setRequiredQty(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#DCE3E8] bg-white pr-3 pl-9 text-sm text-[#101828] tabular-nums focus:border-[#087A4B] focus:outline-none"
                />
              </div>
            </div>

            {/* Row 2 */}
            <div className="sm:col-span-4">
              <label className="mb-1.5 block text-xs font-medium text-[#344054]">
                Location <span className="text-[#D92D20]">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Pune"
                  className="h-10 w-full rounded-lg border border-[#DCE3E8] bg-white pr-3 pl-9 text-sm text-[#101828] placeholder:text-[#98A2B3] focus:border-[#087A4B] focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1.5 block text-xs font-medium text-[#344054]">
                Required Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                <input
                  type="date"
                  value={requiredDate}
                  onChange={(e) => setRequiredDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCE3E8] bg-white pr-3 pl-9 text-sm text-[#101828] focus:border-[#087A4B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-end sm:col-span-4">
              <button
                type="submit"
                disabled={!currentCompany?.isActive || submitting}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#075C3C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {submitting ? 'Publishing...' : 'Publish Requirement'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
