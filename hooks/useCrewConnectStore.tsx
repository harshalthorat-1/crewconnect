'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  Company,
  CrewConnectState,
  Profile,
} from '@/types/crewconnect';
import { pluralizeRole } from '@/utils/format';

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface BackendStatus {
  checked: boolean;
  configured: boolean;
  hasServiceKey: boolean;
  schemaReady: boolean;
  seededCount: number;
}

interface CrewConnectContextValue {
  state: CrewConnectState;
  loading: boolean;
  backendStatus: BackendStatus;
  currentProfile: Profile | null;
  currentCompany: Company | null;
  isAdmin: boolean;
  isHR: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  refreshBackendStatus: () => Promise<void>;
  provisionSeededAccounts: () => Promise<ActionResult>;
  refreshData: () => Promise<void>;
  // Auth
  signIn: (email: string, password: string) => Promise<ActionResult>;
  registerManager: (input: {
    email: string;
    password: string;
    fullName: string;
    companyName: string;
    location: string;
  }) => Promise<ActionResult>;
  signOut: () => Promise<void>;
  // Requirements
  createRequirement: (input: {
    designationId: string;
    requiredQty: number;
    location: string;
    requiredDate?: string;
  }) => Promise<ActionResult>;
  removeRequirement: (requirementId: string) => Promise<ActionResult>;
  // Offers & Fulfillment
  submitOffer: (requirementId: string, offeredQty: number) => Promise<ActionResult>;
  acceptOffer: (offerId: string) => Promise<ActionResult>;
  rejectOffer: (offerId: string) => Promise<ActionResult>;
  // Availability
  addAvailability: (input: {
    designationId: string;
    availableQty: number;
    location?: string;
  }) => Promise<ActionResult>;
  updateAvailabilityQty: (id: string, availableQty: number) => Promise<ActionResult>;
  removeAvailability: (id: string) => Promise<void>;
  // Admin
  toggleCompanyActive: (companyId: string) => Promise<void>;
  addDesignation: (name: string) => Promise<ActionResult>;
  removeDesignation: (id: string) => Promise<ActionResult>;
  // HR Close Hiring Action
  hrClosePosition: (input: {
    companyId: string;
    designationName: string;
    closeQty: number;
    note?: string;
  }) => Promise<ActionResult>;
  // Notifications
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const EMPTY_STATE: CrewConnectState = {
  companies: [],
  designations: [],
  requirements: [],
  availability: [],
  offers: [],
  fulfillments: [],
  notifications: [],
  activities: [],
};

const CrewConnectContext = createContext<CrewConnectContextValue | null>(null);

function makeToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CrewConnectProvider({ children }: { children: React.ReactNode }) {
  const { isConfigured } = getSupabaseConfig();
  const [state, setState] = useState<CrewConnectState>(EMPTY_STATE);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isConfigured);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    checked: false,
    configured: isConfigured,
    hasServiceKey: false,
    schemaReady: false,
    seededCount: 0,
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = makeToastId();
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => dismissToast(id), 3800);
    },
    [dismissToast]
  );

  const refreshBackendStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/setup/seed-accounts', { cache: 'no-store' });
      const data = (await res.json()) as {
        configured: boolean;
        hasServiceKey: boolean;
        schemaReady: boolean;
        seededCount: number;
      };
      setBackendStatus({
        checked: true,
        configured: Boolean(data.configured),
        hasServiceKey: Boolean(data.hasServiceKey),
        schemaReady: Boolean(data.schemaReady),
        seededCount: Number(data.seededCount ?? 0),
      });
    } catch {
      setBackendStatus((prev) => ({ ...prev, checked: true }));
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setCurrentProfile(null);
      setState(EMPTY_STATE);
      setLoading(false);
      return;
    }

    const [
      profRes,
      compRes,
      desRes,
      reqRes,
      availRes,
      offerRes,
      fulRes,
      notifRes,
      actRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('companies').select('*').order('name', { ascending: true }),
      supabase.from('designations').select('*').order('name', { ascending: true }),
      supabase.from('requirements').select('*').order('created_at', { ascending: false }),
      supabase.from('availability').select('*').order('updated_at', { ascending: false }),
      supabase.from('offers').select('*').order('created_at', { ascending: false }),
      supabase.from('fulfillments').select('*').order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      supabase.from('activities').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    if (profRes.data) {
      const metaType = String(user.user_metadata?.account_type ?? '').toLowerCase();
      const emailLower = String(profRes.data.email ?? '').toLowerCase();
      const accountType: Profile['accountType'] =
        metaType === 'hr' || emailLower === 'hr.cc@gmail.com'
          ? 'hr'
          : profRes.data.role === 'admin'
            ? 'admin'
            : 'manager';
      setCurrentProfile({
        id: profRes.data.id,
        email: profRes.data.email,
        fullName: profRes.data.full_name,
        role: profRes.data.role,
        accountType,
        companyId: profRes.data.company_id,
      });
    } else {
      setCurrentProfile(null);
    }

    setState({
      companies: (compRes.data ?? []).map((c: Record<string, unknown>) => ({
        id: String(c.id),
        code: String(c.code),
        name: String(c.name),
        location: String(c.location),
        isActive: Boolean(c.is_active),
      })),
      designations: (desRes.data ?? []).map((d: Record<string, unknown>) => ({
        id: String(d.id),
        name: String(d.name),
      })),
      requirements: (reqRes.data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        requesterCompanyId: String(r.requester_company_id),
        designationId: String(r.designation_id),
        designationName: String(r.designation_name),
        requiredQty: Number(r.required_qty),
        fulfilledQty: Number(r.fulfilled_qty),
        location: String(r.location),
        requiredDate: r.required_date ? String(r.required_date) : '',
        status: r.status as CrewConnectState['requirements'][number]['status'],
        createdAt: String(r.created_at),
      })),
      availability: (availRes.data ?? []).map((a: Record<string, unknown>) => ({
        id: String(a.id),
        companyId: String(a.company_id),
        designationId: String(a.designation_id),
        designationName: String(a.designation_name),
        availableQty: Number(a.available_qty),
        location: String(a.location),
        updatedAt: String(a.updated_at),
      })),
      offers: (offerRes.data ?? []).map((o: Record<string, unknown>) => ({
        id: String(o.id),
        requirementId: String(o.requirement_id),
        supplierCompanyId: String(o.supplier_company_id),
        offeredQty: Number(o.offered_qty),
        status: o.status as CrewConnectState['offers'][number]['status'],
        createdAt: String(o.created_at),
        respondedAt: o.responded_at ? String(o.responded_at) : undefined,
      })),
      fulfillments: (fulRes.data ?? []).map((f: Record<string, unknown>) => ({
        id: String(f.id),
        requirementId: String(f.requirement_id),
        offerId: String(f.offer_id),
        requesterCompanyId: String(f.requester_company_id),
        supplierCompanyId: String(f.supplier_company_id),
        designationName: String(f.designation_name),
        quantity: Number(f.quantity),
        location: String(f.location),
        date: String(f.created_at),
        status: 'Fulfilled',
      })),
      notifications: (notifRes.data ?? []).map((n: Record<string, unknown>) => ({
        id: String(n.id),
        companyId: n.company_id ? String(n.company_id) : null,
        forAdmin: Boolean(n.for_admin),
        title: String(n.title),
        message: String(n.message),
        isRead: Boolean(n.is_read),
        createdAt: String(n.created_at),
      })),
      activities: (actRes.data ?? []).map((a: Record<string, unknown>) => ({
        id: String(a.id),
        actor: String(a.actor),
        summary: String(a.summary),
        createdAt: String(a.created_at),
      })),
    });

    setLoading(false);
  }, [isConfigured]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/setup/seed-accounts', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: {
        configured?: boolean;
        hasServiceKey?: boolean;
        schemaReady?: boolean;
        seededCount?: number;
      }) => {
        if (cancelled) return;
        setBackendStatus({
          checked: true,
          configured: Boolean(data.configured),
          hasServiceKey: Boolean(data.hasServiceKey),
          schemaReady: Boolean(data.schemaReady),
          seededCount: Number(data.seededCount ?? 0),
        });
      })
      .catch(() => {
        if (!cancelled) {
          setBackendStatus((prev) => ({ ...prev, checked: true }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isConfigured) return;

    const supabase = createSupabaseBrowserClient();
    const timer = window.setTimeout(() => {
      void refreshData();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshData();
    });

    const channel = supabase
      .channel('crewconnect-live')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        void refreshData();
      })
      .subscribe();

    return () => {
      window.clearTimeout(timer);
      subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, refreshData]);

  const isHR = currentProfile?.accountType === 'hr';
  const isAdmin = currentProfile?.role === 'admin' && !isHR;

  const currentCompany = useMemo(() => {
    if (!currentProfile?.companyId) return null;
    return state.companies.find((c) => c.id === currentProfile.companyId) ?? null;
  }, [state.companies, currentProfile]);

  const provisionSeededAccounts = useCallback(async (): Promise<ActionResult> => {
    try {
      const res = await fetch('/api/setup/seed-accounts', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        const msg = data.error ?? 'Could not provision accounts.';
        pushToast({ type: 'error', title: 'Setup Failed', description: msg });
        return { ok: false, message: msg };
      }
      await refreshBackendStatus();
      pushToast({
        type: 'success',
        title: 'Accounts Provisioned',
        description: 'Admin and Manager A–D logins are ready in Supabase Auth.',
      });
      return { ok: true, message: 'Provisioned.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Provisioning failed.';
      pushToast({ type: 'error', title: 'Setup Failed', description: msg });
      return { ok: false, message: msg };
    }
  }, [refreshBackendStatus, pushToast]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      if (!isConfigured) {
        return { ok: false, message: 'Supabase is not configured in .env.local.' };
      }
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        pushToast({ type: 'error', title: 'Sign In Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({ type: 'success', title: 'Signed In' });
      return { ok: true, message: 'Signed in.' };
    },
    [isConfigured, refreshData, pushToast]
  );

  const registerManager = useCallback(
    async (input: {
      email: string;
      password: string;
      fullName: string;
      companyName: string;
      location: string;
    }): Promise<ActionResult> => {
      try {
        const res = await fetch('/api/auth/register-manager', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          const msg = data.error ?? 'Registration failed.';
          pushToast({ type: 'error', title: 'Registration Failed', description: msg });
          return { ok: false, message: msg };
        }
        return await signIn(input.email, input.password);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Registration failed.';
        return { ok: false, message: msg };
      }
    },
    [signIn, pushToast]
  );

  const signOut = useCallback(async () => {
    if (!isConfigured) return;
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setCurrentProfile(null);
    setState(EMPTY_STATE);
    pushToast({ type: 'info', title: 'Signed Out' });
  }, [isConfigured, pushToast]);

  const createRequirement = useCallback(
    async (input: {
      designationId: string;
      requiredQty: number;
      location: string;
      requiredDate?: string;
    }): Promise<ActionResult> => {
      if (!currentCompany || !currentProfile) {
        return { ok: false, message: 'Sign in as a company manager.' };
      }
      if (!currentCompany.isActive) {
        const msg = `${currentCompany.name} is currently deactivated by Admin.`;
        pushToast({ type: 'error', title: 'Company Inactive', description: msg });
        return { ok: false, message: msg };
      }
      const des = state.designations.find((d) => d.id === input.designationId);
      if (!des) return { ok: false, message: 'Select a valid designation.' };

      const supabase = createSupabaseBrowserClient();
      const qty = Number(input.requiredQty);
      const { error } = await supabase.from('requirements').insert({
        requester_company_id: currentCompany.id,
        designation_id: des.id,
        designation_name: des.name,
        required_qty: qty,
        fulfilled_qty: 0,
        location: input.location.trim(),
        required_date: input.requiredDate?.trim() || null,
        status: 'Open',
        created_by: currentProfile.id,
      });

      if (error) {
        pushToast({ type: 'error', title: 'Publish Failed', description: error.message });
        return { ok: false, message: error.message };
      }

      await supabase.from('activities').insert({
        actor: currentCompany.name,
        summary: `Published requirement for ${qty} ${pluralizeRole(des.name, qty)} in ${input.location.trim()}`,
      });

      await refreshData();
      pushToast({
        type: 'success',
        title: 'Requirement Published',
        description: `${qty} ${pluralizeRole(des.name, qty)} in ${input.location.trim()}.`,
      });
      return { ok: true, message: 'Requirement published.' };
    },
    [currentCompany, currentProfile, state.designations, refreshData, pushToast]
  );

  const removeRequirement = useCallback(
    async (requirementId: string): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from('requirements').delete().eq('id', requirementId);
      if (error) {
        pushToast({ type: 'error', title: 'Remove Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({ type: 'info', title: 'Requirement Removed' });
      return { ok: true, message: 'Removed.' };
    },
    [refreshData, pushToast]
  );

  const submitOffer = useCallback(
    async (requirementId: string, offeredQty: number): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.rpc('submit_workforce_offer', {
        p_requirement_id: requirementId,
        p_offered_qty: Number(offeredQty),
      });
      if (error) {
        pushToast({ type: 'error', title: 'Offer Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({
        type: 'success',
        title: 'Offer Submitted',
        description: `Offered ${offeredQty} workers.`,
      });
      return { ok: true, message: 'Offer submitted.' };
    },
    [refreshData, pushToast]
  );

  const acceptOffer = useCallback(
    async (offerId: string): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.rpc('accept_workforce_offer', {
        p_offer_id: offerId,
      });
      if (error) {
        pushToast({ type: 'error', title: 'Accept Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({
        type: 'success',
        title: 'Offer Accepted',
        description: 'Availability updated and shared fulfillment recorded.',
      });
      return { ok: true, message: 'Offer accepted.' };
    },
    [refreshData, pushToast]
  );

  const rejectOffer = useCallback(
    async (offerId: string): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.rpc('reject_workforce_offer', {
        p_offer_id: offerId,
      });
      if (error) {
        pushToast({ type: 'error', title: 'Reject Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({
        type: 'info',
        title: 'Offer Rejected',
        description: 'Worker availability remains unchanged.',
      });
      return { ok: true, message: 'Offer rejected.' };
    },
    [refreshData, pushToast]
  );

  const addAvailability = useCallback(
    async (input: {
      designationId: string;
      availableQty: number;
      location?: string;
    }): Promise<ActionResult> => {
      if (!currentCompany) return { ok: false, message: 'Sign in as a manager.' };
      const des = state.designations.find((d) => d.id === input.designationId);
      if (!des) return { ok: false, message: 'Select a valid designation.' };
      const qty = Number(input.availableQty);

      const supabase = createSupabaseBrowserClient();
      const existing = state.availability.find(
        (a) => a.companyId === currentCompany.id && a.designationId === des.id
      );

      if (existing) {
        const { error } = await supabase
          .from('availability')
          .update({
            available_qty: existing.availableQty + qty,
            location: input.location?.trim() || existing.location,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (error) {
          pushToast({ type: 'error', title: 'Update Failed', description: error.message });
          return { ok: false, message: error.message };
        }
      } else {
        const { error } = await supabase.from('availability').insert({
          company_id: currentCompany.id,
          designation_id: des.id,
          designation_name: des.name,
          available_qty: qty,
          location: input.location?.trim() || currentCompany.location,
        });
        if (error) {
          pushToast({ type: 'error', title: 'Save Failed', description: error.message });
          return { ok: false, message: error.message };
        }
      }

      await refreshData();
      pushToast({ type: 'success', title: 'Availability Saved' });
      return { ok: true, message: 'Saved.' };
    },
    [currentCompany, state.designations, state.availability, refreshData, pushToast]
  );

  const updateAvailabilityQty = useCallback(
    async (id: string, availableQty: number): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from('availability')
        .update({ available_qty: Number(availableQty), updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        pushToast({ type: 'error', title: 'Update Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({ type: 'success', title: 'Quantity Updated' });
      return { ok: true, message: 'Updated.' };
    },
    [refreshData, pushToast]
  );

  const removeAvailability = useCallback(
    async (id: string) => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from('availability').delete().eq('id', id);
      if (error) {
        pushToast({ type: 'error', title: 'Remove Failed', description: error.message });
        return;
      }
      await refreshData();
      pushToast({ type: 'info', title: 'Availability Removed' });
    },
    [refreshData, pushToast]
  );

  const toggleCompanyActive = useCallback(
    async (companyId: string) => {
      const target = state.companies.find((c) => c.id === companyId);
      if (!target) return;
      const nextActive = !target.isActive;
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from('companies')
        .update({ is_active: nextActive })
        .eq('id', companyId);

      if (error) {
        pushToast({ type: 'error', title: 'Update Failed', description: error.message });
        return;
      }

      await supabase.from('activities').insert({
        actor: 'Admin',
        summary: `${nextActive ? 'Activated' : 'Deactivated'} ${target.name}`,
      });
      await refreshData();
      pushToast({
        type: nextActive ? 'success' : 'info',
        title: `${target.name} ${nextActive ? 'Activated' : 'Deactivated'}`,
      });
    },
    [state.companies, refreshData, pushToast]
  );

  const addDesignation = useCallback(
    async (name: string): Promise<ActionResult> => {
      const clean = name.trim();
      if (!clean) return { ok: false, message: 'Enter a designation name.' };
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from('designations').insert({ name: clean });
      if (error) {
        pushToast({ type: 'error', title: 'Failed', description: error.message });
        return { ok: false, message: error.message };
      }
      await supabase.from('activities').insert({
        actor: 'Admin',
        summary: `Added designation "${clean}"`,
      });
      await refreshData();
      pushToast({ type: 'success', title: `Added "${clean}"` });
      return { ok: true, message: 'Added.' };
    },
    [refreshData, pushToast]
  );

  const removeDesignation = useCallback(
    async (id: string): Promise<ActionResult> => {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from('designations').delete().eq('id', id);
      if (error) {
        pushToast({
          type: 'error',
          title: 'Cannot Remove Designation',
          description: 'Designation is currently referenced by existing requirements or availability.',
        });
        return { ok: false, message: error.message };
      }
      await refreshData();
      pushToast({ type: 'info', title: 'Designation Removed' });
      return { ok: true, message: 'Removed.' };
    },
    [refreshData, pushToast]
  );

  const hrClosePosition = useCallback(
    async (input: {
      companyId: string;
      designationName: string;
      closeQty: number;
      note?: string;
    }): Promise<ActionResult> => {
      try {
        const res = await fetch('/api/hr/close-position', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string; closedQty?: number };
        if (!res.ok || !data.ok) {
          const msg = data.error ?? 'Could not close position.';
          pushToast({ type: 'error', title: 'HR Close Failed', description: msg });
          return { ok: false, message: msg };
        }
        await refreshData();
        pushToast({
          type: 'success',
          title: 'Position Closed',
          description: `Recorded ${input.closeQty} hire(s) for ${input.designationName}.`,
        });
        return { ok: true, message: 'Position closed.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Request failed.';
        pushToast({ type: 'error', title: 'HR Close Failed', description: msg });
        return { ok: false, message: msg };
      }
    },
    [refreshData, pushToast]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const supabase = createSupabaseBrowserClient();
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      await refreshData();
    },
    [refreshData]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (isAdmin) {
      await supabase.from('notifications').update({ is_read: true }).eq('for_admin', true);
    } else if (currentCompany) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('company_id', currentCompany.id);
    }
    await refreshData();
  }, [isAdmin, currentCompany, refreshData]);

  const value: CrewConnectContextValue = {
    state,
    loading,
    backendStatus,
    currentProfile,
    currentCompany,
    isAdmin,
    isHR,
    toasts,
    dismissToast,
    pushToast,
    refreshBackendStatus,
    provisionSeededAccounts,
    refreshData,
    signIn,
    registerManager,
    signOut,
    createRequirement,
    removeRequirement,
    submitOffer,
    acceptOffer,
    rejectOffer,
    addAvailability,
    updateAvailabilityQty,
    removeAvailability,
    toggleCompanyActive,
    addDesignation,
    removeDesignation,
    hrClosePosition,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <CrewConnectContext.Provider value={value}>{children}</CrewConnectContext.Provider>;
}

export function useCrewConnectStore() {
  const ctx = useContext(CrewConnectContext);
  if (!ctx) throw new Error('useCrewConnectStore must be used inside CrewConnectProvider');
  return ctx;
}
