'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  Edit2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DesignationIcon } from '@/components/ui/DesignationIcon';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import type { AvailabilityEntry, Company, Designation, Requirement } from '@/types/crewconnect';
import { cn } from '@/utils/format';

export interface MatrixManualCounts {
  total: number;
  leave: number;
  notice: number;
}

/**
 * First 5 shared corporate Designations matching both the first reference sheet
 * and seeded Supabase designations, enabling instant cross-unit requirement posting
 * and worker fulfillment across Company A – Company D.
 */
const CORE_FIVE_DESIGNATIONS: readonly string[] = [
  'Electrician',
  'Operator',
  'Plumber',
  'Supervisor',
  'Technician',
];

const DEFAULT_ROW_TOTAL = 10;

const CORE_UNIT_CODES = ['company_a', 'company_b', 'company_c', 'company_d'] as const;

export function countCoreOpenPositions(companies: Company[], requirements: Requirement[]): number {
  const coreCompanyIds = new Set(
    companies
      .filter((c) => CORE_UNIT_CODES.includes(c.code as (typeof CORE_UNIT_CODES)[number]))
      .map((c) => c.id),
  );
  const coreRoles = new Set(CORE_FIVE_DESIGNATIONS.map((d) => d.toLowerCase()));
  return requirements
    .filter(
      (r) =>
        r.status !== 'Fulfilled' &&
        coreCompanyIds.has(r.requesterCompanyId) &&
        coreRoles.has(r.designationName.toLowerCase()),
    )
    .reduce((sum, r) => sum + Math.max(0, r.requiredQty - r.fulfilledQty), 0);
}

const FALLBACK_COMPANIES: Array<{
  id: string;
  code: string;
  name: string;
  location: string;
}> = [
  { id: '11111111-1111-4111-8111-111111111101', code: 'company_a', name: 'Company A', location: 'Pune' },
  { id: '11111111-1111-4111-8111-111111111102', code: 'company_b', name: 'Company B', location: 'Pune' },
  { id: '11111111-1111-4111-8111-111111111103', code: 'company_c', name: 'Company C', location: 'Chakan' },
  { id: '11111111-1111-4111-8111-111111111104', code: 'company_d', name: 'Company D', location: 'Chakan' },
];

const OVERRIDE_STORAGE_KEY = 'crewconnect_corporate_matrix_v2';
const OVERRIDE_EVENT = 'crewconnect-corporate-matrix-v2-change';

function subscribeMatrixOverrides(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(OVERRIDE_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(OVERRIDE_EVENT, handler);
  };
}

function getMatrixOverridesSnapshot(): string {
  if (typeof window === 'undefined') return '{}';
  try {
    return window.localStorage.getItem(OVERRIDE_STORAGE_KEY) ?? '{}';
  } catch {
    return '{}';
  }
}

function getServerMatrixSnapshot(): string {
  return '{}';
}

function saveMatrixOverrides(map: Record<string, MatrixManualCounts>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(OVERRIDE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

interface MatrixCounts {
  total: number;
  openPosition: number;
  leave: number;
  notice: number;
  close: number;
}

interface MatrixRow {
  rowKey: string;
  companyId: string;
  unitCode: string;
  unitName: string;
  location: string;
  designation: string;
  designationId: string | null;
  total: number;
  openPosition: number;
  leave: number;
  notice: number;
  close: number;
  liveReq: Requirement | null;
  removableReq: Requirement | null;
  liveAvailableQty: number;
  hasOverride: boolean;
}

interface UnitGroup {
  companyId: string;
  unitCode: string;
  unitName: string;
  location: string;
  isActive: boolean;
  isOwnUnit: boolean;
  rows: MatrixRow[];
  subtotals: MatrixCounts;
}

export interface WorkforceMatrixDashboardProps {
  companies: Company[];
  designations: Designation[];
  requirements: Requirement[];
  availability: AvailabilityEntry[];
  currentCompanyId?: string | null;
  mode: 'company' | 'hr' | 'admin';
  onCreateRequirement?: (input: {
    designationId: string;
    requiredQty: number;
    location: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  onRemoveRequirement?: (requirementId: string) => Promise<{ ok: boolean; message?: string }>;
  onHrCloseRequirement?: (input: {
    companyId: string;
    designationName: string;
    closeQty: number;
    note?: string;
  }) => Promise<{ ok: boolean; message?: string }>;
}

function rowOverrideKey(unitCode: string, designation: string): string {
  return `${unitCode}::${designation.toLowerCase()}`;
}

export function WorkforceMatrixDashboard({
  companies,
  designations,
  requirements,
  availability,
  currentCompanyId,
  mode,
  onCreateRequirement,
  onRemoveRequirement,
  onHrCloseRequirement,
}: WorkforceMatrixDashboardProps) {
  const rawOverrides = useSyncExternalStore(
    subscribeMatrixOverrides,
    getMatrixOverridesSnapshot,
    getServerMatrixSnapshot,
  );

  const overrides = useMemo<Record<string, MatrixManualCounts>>(() => {
    try {
      const parsed = JSON.parse(rawOverrides);
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, MatrixManualCounts>)
        : {};
    } catch {
      return {};
    }
  }, [rawOverrides]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [onlyOpenReq, setOnlyOpenReq] = useState(false);
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});

  // Quick inline requirement entry inside own Unit row ("Open Position" = Requirement)
  const [quickReqRowKey, setQuickReqRowKey] = useState<string | null>(null);
  const [quickReqQty, setQuickReqQty] = useState<string>('1');
  const [submittingReqKey, setSubmittingReqKey] = useState<string | null>(null);

  // Manual row edit modal for Total (default 10), Leave, Notice
  const [editTarget, setEditTarget] = useState<MatrixRow | null>(null);
  const [editForm, setEditForm] = useState<MatrixManualCounts>({
    total: DEFAULT_ROW_TOTAL,
    leave: 0,
    notice: 0,
  });

  // HR Fill Close modal state
  const [hrCloseTarget, setHrCloseTarget] = useState<MatrixRow | null>(null);
  const [hrCloseQty, setHrCloseQty] = useState<number>(1);
  const [hrCloseNote, setHrCloseNote] = useState<string>('');
  const [hrSubmitting, setHrSubmitting] = useState<boolean>(false);

  // Keep Units cleanly anchored to Company A – Company D (+ logged-in custom company if applicable)
  const resolvedCompanies = useMemo(() => {
    const byCode = new Map(companies.map((c) => [c.code, c]));
    const ordered: Array<{
      id: string;
      code: string;
      name: string;
      location: string;
      isActive: boolean;
    }> = [];

    for (const fb of FALLBACK_COMPANIES) {
      const live = byCode.get(fb.code) ?? companies.find((c) => c.id === fb.id);
      ordered.push({
        id: live?.id ?? fb.id,
        code: live?.code ?? fb.code,
        name: live?.name ?? fb.name,
        location: live?.location ?? fb.location,
        isActive: live?.isActive ?? true,
      });
    }

    if (currentCompanyId) {
      const loggedIn = companies.find((c) => c.id === currentCompanyId);
      if (loggedIn && !CORE_UNIT_CODES.includes(loggedIn.code as (typeof CORE_UNIT_CODES)[number])) {
        ordered.push({
          id: loggedIn.id,
          code: loggedIn.code,
          name: loggedIn.name,
          location: loggedIn.location,
          isActive: loggedIn.isActive,
        });
      }
    }

    return ordered;
  }, [companies, currentCompanyId]);

  const designationMap = useMemo(() => {
    const map = new Map<string, Designation>();
    for (const d of designations) {
      map.set(d.name.toLowerCase(), d);
    }
    return map;
  }, [designations]);

  // Build 5-designation matrix per Unit, reading Open Position & Close live from Supabase requirements
  const unitGroups = useMemo<UnitGroup[]>(() => {
    return resolvedCompanies.map((company) => {
      const unitCode = company.code;
      const companyReqs = requirements.filter((r) => r.requesterCompanyId === company.id);
      const companyAvail = availability.filter((a) => a.companyId === company.id);

      const rows: MatrixRow[] = CORE_FIVE_DESIGNATIONS.map((designation) => {
        const lower = designation.toLowerCase();
        const dbDes = designationMap.get(lower);

        const matchingReqs = companyReqs.filter(
          (r) => r.designationName.toLowerCase() === lower,
        );

        const openPosition = matchingReqs.reduce(
          (sum, r) =>
            sum + (r.status === 'Fulfilled' ? 0 : Math.max(0, r.requiredQty - r.fulfilledQty)),
          0,
        );
        const close = matchingReqs.reduce(
          (sum, r) => sum + Math.max(0, r.fulfilledQty),
          0,
        );
        const liveAvailableQty = companyAvail
          .filter((a) => a.designationName.toLowerCase() === lower)
          .reduce((sum, a) => sum + Math.max(0, a.availableQty), 0);

        const liveReq =
          matchingReqs.find((r) => r.status !== 'Fulfilled' && r.requiredQty > r.fulfilledQty) ??
          null;
        const removableReq =
          matchingReqs.find((r) => r.fulfilledQty === 0 && r.status === 'Open') ?? null;

        const key = rowOverrideKey(unitCode, designation);
        const override = overrides[key];

        return {
          rowKey: key,
          companyId: company.id,
          unitCode,
          unitName: company.name,
          location: company.location,
          designation,
          designationId: dbDes?.id ?? null,
          total: override?.total ?? DEFAULT_ROW_TOTAL,
          openPosition,
          leave: override?.leave ?? 0,
          notice: override?.notice ?? 0,
          close,
          liveReq,
          removableReq,
          liveAvailableQty,
          hasOverride: Boolean(override),
        };
      });

      const subtotals = rows.reduce<MatrixCounts>(
        (acc, r) => ({
          total: acc.total + r.total,
          openPosition: acc.openPosition + r.openPosition,
          leave: acc.leave + r.leave,
          notice: acc.notice + r.notice,
          close: acc.close + r.close,
        }),
        { total: 0, openPosition: 0, leave: 0, notice: 0, close: 0 },
      );

      return {
        companyId: company.id,
        unitCode,
        unitName: company.name,
        location: company.location,
        isActive: company.isActive,
        isOwnUnit: Boolean(currentCompanyId && currentCompanyId === company.id),
        rows,
        subtotals,
      };
    });
  }, [resolvedCompanies, requirements, availability, overrides, currentCompanyId, designationMap]);

  // Apply search, unit filter, and Open Position filter
  const filteredGroups = useMemo<UnitGroup[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return unitGroups
      .filter((g) => selectedUnit === 'ALL' || g.unitCode === selectedUnit)
      .map((g) => {
        const unitMatches = q ? g.unitName.toLowerCase().includes(q) : true;
        const rows = g.rows.filter((r) => {
          if (onlyOpenReq && r.openPosition === 0 && r.notice === 0) return false;
          if (!q) return true;
          return unitMatches || r.designation.toLowerCase().includes(q);
        });
        const subtotals = rows.reduce<MatrixCounts>(
          (acc, r) => ({
            total: acc.total + r.total,
            openPosition: acc.openPosition + r.openPosition,
            leave: acc.leave + r.leave,
            notice: acc.notice + r.notice,
            close: acc.close + r.close,
          }),
          { total: 0, openPosition: 0, leave: 0, notice: 0, close: 0 },
        );
        return { ...g, rows, subtotals };
      })
      .filter((g) => g.rows.length > 0);
  }, [unitGroups, selectedUnit, onlyOpenReq, searchQuery]);

  const grandTotals = useMemo<MatrixCounts>(() => {
    return filteredGroups.reduce<MatrixCounts>(
      (acc, g) => ({
        total: acc.total + g.subtotals.total,
        openPosition: acc.openPosition + g.subtotals.openPosition,
        leave: acc.leave + g.subtotals.leave,
        notice: acc.notice + g.subtotals.notice,
        close: acc.close + g.subtotals.close,
      }),
      { total: 0, openPosition: 0, leave: 0, notice: 0, close: 0 },
    );
  }, [filteredGroups]);

  const overrideCount = Object.keys(overrides).length;
  const allCollapsed =
    filteredGroups.length > 0 && filteredGroups.every((g) => collapsedUnits[g.unitCode]);

  const toggleUnit = (unitCode: string) => {
    setCollapsedUnits((prev) => ({ ...prev, [unitCode]: !prev[unitCode] }));
  };

  const toggleAllUnits = () => {
    if (allCollapsed) {
      setCollapsedUnits({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const g of filteredGroups) {
      next[g.unitCode] = true;
    }
    setCollapsedUnits(next);
  };

  const openQuickRequirement = (row: MatrixRow) => {
    setQuickReqRowKey(row.rowKey);
    setQuickReqQty('1');
  };

  const handleSubmitQuickRequirement = async (e: React.FormEvent, row: MatrixRow) => {
    e.preventDefault();
    if (!onCreateRequirement || !row.designationId) return;
    const qty = Math.max(1, Number(quickReqQty) || 0);
    if (!qty) return;
    setSubmittingReqKey(row.rowKey);
    const res = await onCreateRequirement({
      designationId: row.designationId,
      requiredQty: qty,
      location: row.location,
    });
    setSubmittingReqKey(null);
    if (res.ok) {
      setQuickReqRowKey(null);
      setQuickReqQty('1');
    }
  };

  const handleDeleteRequirement = async (row: MatrixRow) => {
    if (!onRemoveRequirement || !row.removableReq) return;
    setSubmittingReqKey(row.rowKey);
    await onRemoveRequirement(row.removableReq.id);
    setSubmittingReqKey(null);
  };

  const openEditRow = (row: MatrixRow) => {
    setEditTarget(row);
    setEditForm({
      total: row.total,
      leave: row.leave,
      notice: row.notice,
    });
  };

  const openHrCloseModal = (row: MatrixRow) => {
    setHrCloseTarget(row);
    setHrCloseQty(Math.max(1, row.openPosition));
    setHrCloseNote('');
  };

  const handleSubmitHrClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hrCloseTarget || !onHrCloseRequirement) return;
    setHrSubmitting(true);
    const res = await onHrCloseRequirement({
      companyId: hrCloseTarget.companyId,
      designationName: hrCloseTarget.designation,
      closeQty: hrCloseQty,
      note: hrCloseNote,
    });
    setHrSubmitting(false);
    if (res.ok) {
      setHrCloseTarget(null);
      setHrCloseNote('');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const next = {
      ...overrides,
      [editTarget.rowKey]: {
        total: Math.max(0, Number(editForm.total) || 0),
        leave: Math.max(0, Number(editForm.leave) || 0),
        notice: Math.max(0, Number(editForm.notice) || 0),
      },
    };
    saveMatrixOverrides(next);
    setEditTarget(null);
  };

  const handleResetRow = (rowKey: string) => {
    const next = { ...overrides };
    delete next[rowKey];
    saveMatrixOverrides(next);
    setEditTarget(null);
  };

  const handleResetAllOverrides = () => {
    saveMatrixOverrides({});
  };

  const handleExportCsv = () => {
    const lines: string[] = ['Unit,Total,Open Position,Leave,Notice,Close'];
    for (const group of filteredGroups) {
      lines.push(
        `"${group.unitName}",${group.subtotals.total},${group.subtotals.openPosition},${group.subtotals.leave},${group.subtotals.notice},${group.subtotals.close}`,
      );
      for (const row of group.rows) {
        lines.push(
          `"${row.designation}",${row.total},${row.openPosition},${row.leave},${row.notice},${row.close}`,
        );
      }
    }
    lines.push(
      `"Grand Total",${grandTotals.total},${grandTotals.openPosition},${grandTotals.leave},${grandTotals.notice},${grandTotals.close}`,
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'crewconnect-unit-matrix.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 5 Summary Stat Cards aligned to Sheet1 columns */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Total Strength"
          value={grandTotals.total}
          sublabel="Default 10 per designation"
          icon={Users}
        />
        <StatCard
          label="Open Position"
          value={grandTotals.openPosition}
          sublabel="Live open requirements"
          icon={UserPlus}
        />
        <StatCard label="On Leave" value={grandTotals.leave} sublabel="Planned & medical" icon={UserMinus} />
        <StatCard label="Notice Period" value={grandTotals.notice} sublabel="Serving notice" icon={ClipboardList} />
        <StatCard label="Close" value={grandTotals.close} sublabel="Fulfilled requirements" icon={UserCheck} />
      </div>

      {/* Controls Bar */}
      <div className="rounded-xl border border-[#DCE3E8] bg-white p-4">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Unit Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedUnit('ALL')}
              className={cn(
                'inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold transition-colors',
                selectedUnit === 'ALL'
                  ? 'bg-[#087A4B] text-white'
                  : 'border border-[#DCE3E8] bg-[#F7F9F8] text-[#344054] hover:border-[#087A4B]/50',
              )}
            >
              All Units ({unitGroups.length})
            </button>
            {unitGroups.map((group) => (
              <button
                key={group.unitCode}
                type="button"
                onClick={() => setSelectedUnit(group.unitCode)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                  selectedUnit === group.unitCode
                    ? 'bg-[#087A4B] text-white'
                    : 'border border-[#DCE3E8] bg-white text-[#344054] hover:bg-[#F7F9F8]',
                )}
              >
                <span className="whitespace-nowrap">{group.unitName}</span>
                {group.isOwnUnit && (
                  <span
                    className={cn(
                      'rounded px-1 py-0.5 text-[10px] font-bold',
                      selectedUnit === group.unitCode
                        ? 'bg-white/20 text-white'
                        : 'bg-[#E5F5EC] text-[#087A4B]',
                    )}
                  >
                    You
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Right Search & Filter Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search unit or designation..."
                className="h-8 w-full rounded-lg border border-[#DCE3E8] bg-[#F7F9F8] pl-8 pr-3 text-xs text-[#101828] outline-none placeholder:text-[#667085] focus:border-[#087A4B] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyOpenReq((v) => !v)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors',
                onlyOpenReq
                  ? 'border-[#087A4B] bg-[#E5F5EC] text-[#087A4B]'
                  : 'border-[#DCE3E8] bg-white text-[#344054] hover:bg-[#F7F9F8]',
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Only Open / Notice
            </button>

            <button
              type="button"
              onClick={toggleAllUnits}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-3 text-xs font-semibold text-[#344054] hover:bg-[#F7F9F8]"
            >
              {allCollapsed ? 'Expand All' : 'Collapse All'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 text-xs font-semibold text-[#344054] hover:bg-[#F7F9F8]"
            >
              <Download className="h-3.5 w-3.5 text-[#087A4B]" />
              Export CSV
            </button>

            {overrideCount > 0 && (
              <button
                type="button"
                onClick={handleResetAllOverrides}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 text-xs font-semibold text-[#B42318] hover:bg-[#FFE4E6]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({overrideCount})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Corporate Sheet-Format Grouped Summary Table */}
      <div className="overflow-hidden rounded-xl border border-[#DCE3E8] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3E8] bg-[#F7F9F8] px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-[#101828]">
              Unit &amp; Designation Live Exchange Sheet
            </h2>
            <p className="text-xs text-[#667085]">
              {mode === 'hr'
                ? 'Read-only across all units — click Fill Close on any open position after hiring.'
                : mode === 'company'
                  ? 'Post open positions (+ Req) and update counts on your unit only. Partner units are read-only.'
                  : 'Consolidated headcount & live open/close requirement sheet across Company A – Company D.'}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-[#DCE3E8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#475467]">
            {CORE_FIVE_DESIGNATIONS.length} core designations &middot; Total default {DEFAULT_ROW_TOTAL}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE3E8] bg-[#F7F9F8] text-[11px] font-bold uppercase tracking-wider text-[#475467]">
                <th className="px-3 py-3">Unit / Designation</th>
                <th className="w-14 px-2.5 py-3 text-right">Total</th>
                <th className="w-32 px-2.5 py-3 text-right">Open Pos.</th>
                <th className="w-14 px-2.5 py-3 text-right">Leave</th>
                <th className="w-14 px-2.5 py-3 text-right">Notice</th>
                <th className="w-14 px-2.5 py-3 text-right">Close</th>
                <th className="w-28 px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EAECF0]">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-[#667085]">
                    No unit or designation rows match your current search or filters.
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group) => {
                  const isCollapsed = Boolean(collapsedUnits[group.unitCode]);
                  return (
                    <React.Fragment key={group.unitCode}>
                      {/* Parent Unit Subtotal Row */}
                      <tr
                        onClick={() => toggleUnit(group.unitCode)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          group.isOwnUnit
                            ? 'bg-[#E5F5EC] hover:bg-[#D7F0E2]'
                            : 'bg-[#E5F5EC]/60 hover:bg-[#E5F5EC]',
                        )}
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#087A4B]/20 bg-white text-[#087A4B]">
                              {isCollapsed ? (
                                <ChevronRight className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <Building2 className="h-4 w-4 shrink-0 text-[#087A4B]" />
                            <span className="whitespace-nowrap font-bold text-[#101828]">
                              {group.unitName}
                            </span>
                            <span className="whitespace-nowrap rounded-md border border-[#DCE3E8] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                              {group.location}
                            </span>
                            <span className="whitespace-nowrap text-[11px] font-medium text-[#075C3C]">
                              {group.rows.length} roles
                            </span>
                            {group.isOwnUnit && (
                              <span className="whitespace-nowrap rounded-full bg-[#087A4B] px-2 py-0.5 text-[10px] font-bold text-white">
                                Your Unit
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold tabular-nums text-[#101828]">
                          {group.subtotals.total}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold tabular-nums">
                          <span
                            className={cn(
                              'inline-flex min-w-[2rem] justify-center rounded-md px-2 py-0.5 text-xs font-bold',
                              group.subtotals.openPosition > 0
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-white text-[#475467]',
                            )}
                          >
                            {group.subtotals.openPosition}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold tabular-nums text-[#344054]">
                          {group.subtotals.leave}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold tabular-nums">
                          <span
                            className={cn(
                              'inline-flex min-w-[2rem] justify-center rounded-md px-2 py-0.5 text-xs font-bold',
                              group.subtotals.notice > 0
                                ? 'bg-[#FFE4E6] text-[#B42318]'
                                : 'bg-white text-[#475467]',
                            )}
                          >
                            {group.subtotals.notice}
                          </span>
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-bold tabular-nums text-[#087A4B]">
                          {group.subtotals.close}
                        </td>
                        <td
                          className="px-3 py-2.5 text-right text-[11px] font-semibold text-[#087A4B]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => toggleUnit(group.unitCode)}
                            className="hover:underline"
                          >
                            {isCollapsed ? 'Expand' : 'Collapse'}
                          </button>
                        </td>
                      </tr>

                      {/* Indented 5 Designation Rows */}
                      {!isCollapsed &&
                        group.rows.map((row) => {
                          const canCreateHere =
                            mode === 'company' &&
                            group.isOwnUnit &&
                            Boolean(onCreateRequirement) &&
                            Boolean(row.designationId);
                          const canEditOwnRow =
                            (mode === 'company' && group.isOwnUnit) || mode === 'admin';
                          const canRemoveOwnReq =
                            mode === 'company' &&
                            group.isOwnUnit &&
                            Boolean(row.removableReq) &&
                            Boolean(onRemoveRequirement);
                          const canHrClose =
                            mode === 'hr' &&
                            row.openPosition > 0 &&
                            Boolean(onHrCloseRequirement);
                          const isQuickEditing = quickReqRowKey === row.rowKey;
                          const isBusy = submittingReqKey === row.rowKey;

                          return (
                            <tr
                              key={row.rowKey}
                              className="bg-white transition-colors hover:bg-[#F7F9F8]"
                            >
                              <td className="py-2.5 pl-9 pr-2">
                                <div className="flex items-center gap-2">
                                  <DesignationIcon name={row.designation} className="h-3.5 w-3.5" />
                                  <span className="whitespace-nowrap font-medium text-[#101828]">
                                    {row.designation}
                                  </span>
                                  {row.openPosition > 0 && (
                                    <span className="whitespace-nowrap rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
                                      Open Req
                                    </span>
                                  )}
                                  {row.hasOverride && canEditOwnRow && (
                                    <span className="whitespace-nowrap rounded-full bg-[#EFF8FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#175CD3]">
                                      Edited
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="px-2.5 py-2.5 text-right font-medium tabular-nums text-[#101828]">
                                {row.total}
                              </td>

                              {/* Open Position (= Live Requirement) Cell */}
                              <td className="px-2.5 py-2.5 text-right tabular-nums">
                                {isQuickEditing ? (
                                  <form
                                    onSubmit={(e) => handleSubmitQuickRequirement(e, row)}
                                    className="inline-flex items-center justify-end gap-1"
                                  >
                                    <input
                                      type="number"
                                      min={1}
                                      max={99}
                                      autoFocus
                                      aria-label={`Open position requirement quantity for ${row.designation}`}
                                      value={quickReqQty}
                                      onChange={(e) => setQuickReqQty(e.target.value)}
                                      className="h-7 w-12 rounded-md border border-[#087A4B] bg-white px-1.5 text-right text-xs font-semibold text-[#101828] outline-none"
                                    />
                                    <button
                                      type="submit"
                                      disabled={isBusy}
                                      className="inline-flex h-7 items-center gap-0.5 rounded-md bg-[#087A4B] px-2 text-[11px] font-semibold text-white hover:bg-[#075C3C] disabled:opacity-50"
                                    >
                                      <Check className="h-3 w-3" />
                                      Post
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setQuickReqRowKey(null)}
                                      className="inline-flex h-7 w-6 items-center justify-center rounded-md border border-[#DCE3E8] bg-white text-[#667085] hover:text-[#101828]"
                                      aria-label="Cancel requirement entry"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </form>
                                ) : (
                                  <div className="inline-flex items-center justify-end gap-1">
                                    <span
                                      className={cn(
                                        'inline-flex min-w-[1.75rem] justify-center rounded px-1.5 py-0.5 text-xs font-semibold',
                                        row.openPosition > 0
                                          ? 'bg-[#FEF3C7] text-[#92400E]'
                                          : 'text-[#667085]',
                                      )}
                                    >
                                      {row.openPosition}
                                    </span>
                                    {canCreateHere && (
                                      <button
                                        type="button"
                                        onClick={() => openQuickRequirement(row)}
                                        className="inline-flex h-6 items-center gap-0.5 rounded border border-[#087A4B]/30 bg-[#E5F5EC] px-1.5 text-[10px] font-bold text-[#087A4B] hover:bg-[#087A4B] hover:text-white"
                                        title={`Enter open requirement for ${row.designation}`}
                                      >
                                        <Plus className="h-3 w-3" />
                                        Req
                                      </button>
                                    )}
                                  </div>
                                )}
                              </td>

                              <td className="px-2.5 py-2.5 text-right tabular-nums text-[#475467]">
                                {row.leave}
                              </td>

                              <td className="px-2.5 py-2.5 text-right tabular-nums">
                                <span
                                  className={cn(
                                    'inline-flex min-w-[1.75rem] justify-center rounded px-1.5 py-0.5 text-xs font-semibold',
                                    row.notice > 0
                                      ? 'bg-[#FFE4E6] text-[#B42318]'
                                      : 'text-[#667085]',
                                  )}
                                >
                                  {row.notice}
                                </span>
                              </td>

                              <td className="px-2.5 py-2.5 text-right font-semibold tabular-nums text-[#087A4B]">
                                {row.close}
                              </td>

                              <td className="px-3 py-2.5 text-right">
                                {canHrClose ? (
                                  <button
                                    type="button"
                                    onClick={() => openHrCloseModal(row)}
                                    className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md bg-[#087A4B] px-2.5 text-[11px] font-semibold text-white hover:bg-[#075C3C]"
                                    title="Record HR hire and fill Close"
                                  >
                                    <UserCheck className="h-3 w-3" />
                                    Fill Close
                                  </button>
                                ) : canEditOwnRow || canRemoveOwnReq ? (
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {canRemoveOwnReq && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleDeleteRequirement(row)}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#FECDD3] bg-[#FFF1F2] text-[#B42318] hover:bg-[#FFE4E6] disabled:opacity-50"
                                        aria-label={`Cancel requirement for ${row.designation}`}
                                        title="Remove open requirement"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                    {canEditOwnRow && (
                                      <button
                                        type="button"
                                        onClick={() => openEditRow(row)}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#DCE3E8] bg-white text-[#475467] hover:border-[#087A4B] hover:text-[#087A4B]"
                                        aria-label={`Edit ${row.unitName} ${row.designation}`}
                                        title="Edit Total / Leave / Notice"
                                      >
                                        <Edit2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-[#98A2B3]">&mdash;</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>

            {/* Grand Total Footer */}
            {filteredGroups.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-[#087A4B]/30 bg-[#087A4B] text-xs font-bold uppercase tracking-wider text-white">
                  <td className="px-3 py-3.5">
                    Grand Total ({filteredGroups.length}{' '}
                    {filteredGroups.length === 1 ? 'Unit' : 'Units'})
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-sm tabular-nums">
                    {grandTotals.total}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-sm tabular-nums">
                    {grandTotals.openPosition}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-sm tabular-nums">
                    {grandTotals.leave}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-sm tabular-nums">
                    {grandTotals.notice}
                  </td>
                  <td className="px-2.5 py-3.5 text-right text-sm tabular-nums">
                    {grandTotals.close}
                  </td>
                  <td className="px-3 py-3.5 text-right" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Inline Row Edit Modal (Total, Leave, Notice; Open Position & Close are live Requirements) */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `Edit ${editTarget.unitName} — ${editTarget.designation}` : 'Edit Row'}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <p className="text-xs text-[#667085]">
            Total defaults to {DEFAULT_ROW_TOTAL}. Open Position and Close are updated live from
            CrewConnect Requirements &amp; Fulfillments.
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">Total</label>
              <input
                type="number"
                min={0}
                value={editForm.total}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, total: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm text-[#101828] outline-none focus:border-[#087A4B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">Leave</label>
              <input
                type="number"
                min={0}
                value={editForm.leave}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, leave: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm text-[#101828] outline-none focus:border-[#087A4B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#344054]">Notice</label>
              <input
                type="number"
                min={0}
                value={editForm.notice}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, notice: Number(e.target.value) || 0 }))
                }
                className="h-9 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm text-[#101828] outline-none focus:border-[#087A4B]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editTarget?.hasOverride ? (
              <button
                type="button"
                onClick={() => handleResetRow(editTarget.rowKey)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 text-xs font-semibold text-[#B42318] hover:bg-[#FFE4E6]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Default ({DEFAULT_ROW_TOTAL})
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="h-9 rounded-lg border border-[#DCE3E8] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F7F9F8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white hover:bg-[#075C3C]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* HR Fill Close (Hiring Closure) Modal */}
      <Modal
        open={Boolean(hrCloseTarget)}
        onClose={() => setHrCloseTarget(null)}
        title={
          hrCloseTarget
            ? `Fill Close — ${hrCloseTarget.unitName} (${hrCloseTarget.designation})`
            : 'Fill Close'
        }
      >
        <form onSubmit={handleSubmitHrClose} className="space-y-4">
          <div className="rounded-lg border border-[#DCE3E8] bg-[#F7F9F8] p-3 text-xs text-[#344054]">
            <div className="flex items-center justify-between">
              <span>Remaining Open Position:</span>
              <strong className="text-[#92400E] tabular-nums">
                {hrCloseTarget?.openPosition ?? 0}
              </strong>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Already Closed:</span>
              <strong className="text-[#087A4B] tabular-nums">{hrCloseTarget?.close ?? 0}</strong>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#344054]">
              Hired / Close Quantity
            </label>
            <input
              type="number"
              min={1}
              max={hrCloseTarget?.openPosition ?? 1}
              required
              value={hrCloseQty}
              onChange={(e) => setHrCloseQty(Math.max(1, Number(e.target.value) || 1))}
              className="h-9 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm tabular-nums text-[#101828] outline-none focus:border-[#087A4B]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#344054]">
              Hiring Remark (Optional)
            </label>
            <input
              type="text"
              value={hrCloseNote}
              onChange={(e) => setHrCloseNote(e.target.value)}
              placeholder="e.g. Offer accepted · Joining Monday"
              className="h-9 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm text-[#101828] outline-none focus:border-[#087A4B]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHrCloseTarget(null)}
              className="h-9 rounded-lg border border-[#DCE3E8] bg-white px-4 text-xs font-semibold text-[#344054] hover:bg-[#F7F9F8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={hrSubmitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white hover:bg-[#075C3C] disabled:opacity-60"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {hrSubmitting ? 'Closing...' : 'Confirm & Fill Close'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
