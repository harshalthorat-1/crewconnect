'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit2,
  Inbox,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DesignationIcon } from '@/components/ui/DesignationIcon';
import { Modal } from '@/components/ui/Modal';
import { WorkforceMatrixDashboard } from '@/components/dashboard/WorkforceMatrixDashboard';
import type { AdminTab } from '@/types/crewconnect';
import { cn, formatHistoryStatement, formatRequiredDate, formatShortDate } from '@/utils/format';

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager';
  company_id: string | null;
  created_at: string;
}

export function AdminWorkspace({ activeTab }: { activeTab: AdminTab }) {
  const { state, toggleCompanyActive, addDesignation, removeDesignation, pushToast } =
    useCrewConnectStore();

  const [newDesignation, setNewDesignation] = useState('');
  const [reqSubTab, setReqSubTab] = useState<'requirements' | 'offers'>('requirements');
  const [actSubTab, setActSubTab] = useState<'history' | 'activity'>('history');

  // Admin User Logins state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [userForm, setUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'manager' as 'admin' | 'manager',
    companyId: '',
  });
  const [editUserTarget, setEditUserTarget] = useState<AdminUserRow | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    fullName: '',
    email: '',
    password: '',
  });
  const [updatingUser, setUpdatingUser] = useState(false);

  const loadAdminUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = (await res.json()) as { ok?: boolean; users?: AdminUserRow[] };
      if (data.ok && Array.isArray(data.users)) {
        setUsers(data.users);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'companies') return;
    let cancelled = false;
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { ok?: boolean; users?: AdminUserRow[] }) => {
        if (!cancelled && data.ok && Array.isArray(data.users)) {
          setUsers(data.users);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const handleAddDesignation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addDesignation(newDesignation);
    if (res.ok) setNewDesignation('');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const selectedCompanyId = userForm.companyId || state.companies[0]?.id || '';
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...userForm,
          companyId: userForm.role === 'manager' ? selectedCompanyId : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        pushToast({
          type: 'error',
          title: 'Could Not Create Login',
          description: data.error ?? 'Check Supabase service key configuration.',
        });
      } else {
        pushToast({
          type: 'success',
          title: 'Account Created',
          description: `${userForm.role === 'admin' ? 'Admin' : 'Manager'} login created for ${userForm.email}.`,
        });
        setCreateUserOpen(false);
        setUserForm({ fullName: '', email: '', password: '', role: 'manager', companyId: '' });
        await loadAdminUsers();
      }
    } finally {
      setCreatingUser(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUserTarget) return;
    setUpdatingUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editUserTarget.id,
          fullName: editUserForm.fullName,
          email: editUserForm.email,
          password: editUserForm.password || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        pushToast({
          type: 'error',
          title: 'Update Failed',
          description: data.error ?? 'Could not update credentials.',
        });
      } else {
        pushToast({
          type: 'success',
          title: 'Login Updated',
          description: `Updated credentials for ${editUserForm.email}.`,
        });
        setEditUserTarget(null);
        await loadAdminUsers();
      }
    } finally {
      setUpdatingUser(false);
    }
  };

  return (
    <>
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Admin Overview</h1>
              <p className="mt-1 text-sm text-[#667085]">
                Consolidated corporate workforce table and live exchange telemetry across Company A – Company D.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 font-semibold text-[#344054]">
                <Building2 className="h-3.5 w-3.5 text-[#087A4B]" />
                Active: {state.companies.filter((c) => c.isActive).length}/{state.companies.length}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 font-semibold text-[#344054]">
                <ClipboardList className="h-3.5 w-3.5 text-[#087A4B]" />
                Live Open Req: {state.requirements.filter((r) => r.status !== 'Fulfilled').length}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 font-semibold text-[#344054]">
                <Inbox className="h-3.5 w-3.5 text-[#087A4B]" />
                Offers: {state.offers.length}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 font-semibold text-[#344054]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#087A4B]" />
                Fulfilled: {state.fulfillments.length}
              </span>
            </div>
          </div>

          <WorkforceMatrixDashboard
            companies={state.companies}
            designations={state.designations}
            requirements={state.requirements}
            availability={state.availability}
            mode="admin"
          />

          <div className="rounded-xl border border-[#DCE3E8] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#101828]">Recent Fulfillment History</h2>
            {state.fulfillments.length === 0 ? (
              <p className="text-xs text-[#667085]">No fulfillments recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#EAECF0] text-xs">
                {state.fulfillments.slice(0, 6).map((f) => {
                  const reqComp = state.companies.find((c) => c.id === f.requesterCompanyId);
                  const supComp = state.companies.find((c) => c.id === f.supplierCompanyId);
                  return (
                    <div key={f.id} className="flex items-center justify-between py-3">
                      <span className="font-medium text-[#101828]">
                        {formatHistoryStatement(f, undefined, reqComp?.name ?? '', supComp?.name ?? '')}
                      </span>
                      <span className="text-[#667085]">{formatShortDate(f.date)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'companies' && (
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
                Companies & Logins
              </h1>
              <p className="mt-1 text-sm text-[#667085]">
                Activate or deactivate companies and provision Admin or Manager logins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateUserOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#087A4B] px-3.5 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Admin / Manager Login
            </button>
          </div>

          <DataTable
            headers={[
              { label: 'Company' },
              { label: 'Location' },
              { label: 'Status' },
              { label: 'Action', align: 'right' },
            ]}
          >
            {state.companies.map((comp) => (
              <tr key={comp.id} className="hover:bg-[#F7F9F8]">
                <td className="px-5 py-3.5 text-sm font-semibold text-[#101828]">{comp.name}</td>
                <td className="px-5 py-3.5 text-xs text-[#475467]">{comp.location}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={comp.isActive ? 'Active' : 'Inactive'} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => void toggleCompanyActive(comp.id)}
                    className="rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
                  >
                    {comp.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>

          {/* Registered Auth Accounts */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#101828]">
              Registered Accounts ({users.length})
            </h2>
            <DataTable
              headers={[
                { label: 'Name & Email' },
                { label: 'Role' },
                { label: 'Company' },
                { label: 'Created' },
                { label: 'Action', align: 'right' },
              ]}
            >
              {users.map((u) => {
                const comp = state.companies.find((c) => c.id === u.company_id);
                return (
                  <tr key={u.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#101828]">{u.full_name}</p>
                      <p className="font-mono text-[11px] text-[#667085]">{u.email}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          u.role === 'admin'
                            ? 'bg-[#E5F5EC] text-[#087A4B]'
                            : 'bg-[#EFF6FF] text-[#1D4ED8]'
                        )}
                      >
                        {u.role === 'admin' ? (
                          <Shield className="h-3 w-3" />
                        ) : (
                          <Users className="h-3 w-3" />
                        )}
                        {u.role === 'admin' ? 'Admin' : 'Manager'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#475467]">
                      {comp ? comp.name : 'Platform-wide'}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#667085]">
                      {formatShortDate(u.created_at)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditUserTarget(u);
                          setEditUserForm({
                            fullName: u.full_name,
                            email: u.email,
                            password: '',
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1 text-xs font-medium text-[#344054] hover:bg-[#F7F9F8]"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit Login
                      </button>
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          </div>
        </div>
      )}

      {activeTab === 'designations' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">Designations</h1>
            <p className="mt-1 text-sm text-[#667085]">
              Add or remove standardized worker designations available across all companies.
            </p>
          </div>

          <form
            onSubmit={handleAddDesignation}
            className="flex flex-col gap-3 rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] p-4 sm:flex-row"
          >
            <input
              type="text"
              value={newDesignation}
              onChange={(e) => setNewDesignation(e.target.value)}
              placeholder="New designation name (e.g. Carpenter)..."
              className="h-10 flex-1 rounded-lg border border-[#DCE3E8] bg-white px-3.5 text-sm text-[#101828] focus:border-[#087A4B] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white hover:bg-[#075C3C]"
            >
              <Plus className="h-4 w-4" />
              Add Designation
            </button>
          </form>

          <DataTable
            headers={[
              { label: 'Designation' },
              { label: 'Action', align: 'right' },
            ]}
          >
            {state.designations.map((des) => (
              <tr key={des.id} className="hover:bg-[#F7F9F8]">
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#101828]">
                    <DesignationIcon name={des.name} />
                    {des.name}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void removeDesignation(des.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1 text-xs font-medium text-[#667085] hover:border-[#FECDCA] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}

      {activeTab === 'requirements' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
              Requirements & Offers
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Monitor all workforce requirements and offers across companies.
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-[#EAECF0]">
            <button
              type="button"
              onClick={() => setReqSubTab('requirements')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                reqSubTab === 'requirements'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              All Requirements ({state.requirements.length})
            </button>
            <button
              type="button"
              onClick={() => setReqSubTab('offers')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                reqSubTab === 'offers'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              All Offers ({state.offers.length})
            </button>
          </div>

          {reqSubTab === 'requirements' ? (
            <DataTable
              headers={[
                { label: 'Company' },
                { label: 'Designation' },
                { label: 'Workers' },
                { label: 'Location' },
                { label: 'Date' },
                { label: 'Status' },
              ]}
            >
              {state.requirements.map((req) => {
                const comp = state.companies.find((c) => c.id === req.requesterCompanyId);
                return (
                  <tr key={req.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-5 py-3.5 font-semibold text-[#101828]">{comp?.name}</td>
                    <td className="px-5 py-3.5 text-[#344054]">
                      <span className="inline-flex items-center gap-2">
                        <DesignationIcon name={req.designationName} />
                        {req.designationName}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <ProgressBar fulfilled={req.fulfilledQty} required={req.requiredQty} />
                    </td>
                    <td className="px-5 py-3.5 text-[#475467]">{req.location}</td>
                    <td className="px-5 py-3.5 text-[#667085]">
                      {formatRequiredDate(req.requiredDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          ) : (
            <DataTable
              headers={[
                { label: 'Requesting' },
                { label: 'Offering' },
                { label: 'Designation' },
                { label: 'Quantity' },
                { label: 'Date' },
                { label: 'Status' },
              ]}
            >
              {state.offers.map((o) => {
                const req = state.requirements.find((r) => r.id === o.requirementId);
                const reqComp = req
                  ? state.companies.find((c) => c.id === req.requesterCompanyId)
                  : undefined;
                const supComp = state.companies.find((c) => c.id === o.supplierCompanyId);
                return (
                  <tr key={o.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-5 py-3.5 font-semibold text-[#101828]">{reqComp?.name}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#101828]">{supComp?.name}</td>
                    <td className="px-5 py-3.5 text-[#344054]">{req?.designationName}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#101828] tabular-nums">
                      {o.offeredQty}
                    </td>
                    <td className="px-5 py-3.5 text-[#667085]">{formatShortDate(o.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
              Fulfillment History & Activity
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Complete fulfillment ledger and chronological activity log.
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-[#EAECF0]">
            <button
              type="button"
              onClick={() => setActSubTab('history')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                actSubTab === 'history'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              Fulfillment History ({state.fulfillments.length})
            </button>
            <button
              type="button"
              onClick={() => setActSubTab('activity')}
              className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                actSubTab === 'activity'
                  ? 'border-[#087A4B] font-semibold text-[#101828]'
                  : 'border-transparent font-medium text-[#667085] hover:text-[#101828]'
              )}
            >
              Activity Log ({state.activities.length})
            </button>
          </div>

          {actSubTab === 'history' ? (
            <DataTable
              headers={[
                { label: 'Requesting' },
                { label: 'Supplying' },
                { label: 'Designation' },
                { label: 'Quantity' },
                { label: 'Location' },
                { label: 'Date' },
                { label: 'Status' },
              ]}
            >
              {state.fulfillments.map((f) => {
                const reqComp = state.companies.find((c) => c.id === f.requesterCompanyId);
                const supComp = state.companies.find((c) => c.id === f.supplierCompanyId);
                return (
                  <tr key={f.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-5 py-3.5 font-semibold text-[#101828]">{reqComp?.name}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#101828]">{supComp?.name}</td>
                    <td className="px-5 py-3.5 text-[#344054]">{f.designationName}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#101828] tabular-nums">
                      {f.quantity}
                    </td>
                    <td className="px-5 py-3.5 text-[#475467]">{f.location}</td>
                    <td className="px-5 py-3.5 text-[#667085]">{formatShortDate(f.date)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={f.status} />
                    </td>
                  </tr>
                );
              })}
            </DataTable>
          ) : (
            <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#DCE3E8] bg-white text-xs">
              {state.activities.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <Activity className="h-3.5 w-3.5 text-[#087A4B]" />
                    <span>
                      <strong className="text-[#101828]">{a.actor}</strong>{' '}
                      <span className="text-[#475467]">{a.summary}</span>
                    </span>
                  </div>
                  <span className="text-[#667085]">{formatShortDate(a.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Admin / Manager Login Modal */}
      <Modal
        open={createUserOpen}
        onClose={() => setCreateUserOpen(false)}
        title="Create Admin or Manager Login"
        subtitle="Provisions a Supabase Auth user and profile."
        size="sm"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">Full Name</label>
            <input
              required
              value={userForm.fullName}
              onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
              placeholder="e.g. Sneha Deshmukh"
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">Email</label>
            <input
              type="email"
              required
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              placeholder="manager@company.com"
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#344054]">Role</label>
              <select
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({ ...userForm, role: e.target.value as 'admin' | 'manager' })
                }
                className="h-10 w-full rounded-lg border border-[#DCE3E8] bg-white px-3 text-sm focus:border-[#087A4B] focus:outline-none"
              >
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            {userForm.role === 'manager' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#344054]">Company</label>
                <select
                  value={userForm.companyId || state.companies[0]?.id || ''}
                  onChange={(e) => setUserForm({ ...userForm, companyId: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[#DCE3E8] bg-white px-3 text-sm focus:border-[#087A4B] focus:outline-none"
                >
                  {state.companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateUserOpen(false)}
              className="rounded-lg border border-[#DCE3E8] px-4 py-2 text-xs font-medium text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C] disabled:opacity-50"
            >
              {creatingUser ? 'Creating...' : 'Create Login'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Email / Password Modal */}
      <Modal
        open={!!editUserTarget}
        onClose={() => setEditUserTarget(null)}
        title="Edit Sign-In Email & Password"
        subtitle="Updates Supabase Auth login credentials immediately."
        size="sm"
      >
        <form onSubmit={handleUpdateUser} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">Full Name</label>
            <input
              required
              value={editUserForm.fullName}
              onChange={(e) => setEditUserForm({ ...editUserForm, fullName: e.target.value })}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">Sign-In Email</label>
            <input
              type="email"
              required
              value={editUserForm.email}
              onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#344054]">
              New Password (leave blank to keep current)
            </label>
            <input
              type="password"
              minLength={6}
              value={editUserForm.password}
              onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditUserTarget(null)}
              className="rounded-lg border border-[#DCE3E8] px-4 py-2 text-xs font-medium text-[#344054]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingUser}
              className="rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C] disabled:opacity-50"
            >
              {updatingUser ? 'Saving...' : 'Save Credentials'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
