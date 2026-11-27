'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { SEEDED_ACCOUNTS } from '@/lib/auth/credentials';
import { cn } from '@/utils/format';

export function AuthScreen() {
  const {
    backendStatus,
    refreshBackendStatus,
    provisionSeededAccounts,
    signIn,
    registerManager,
  } = useCrewConnectStore();

  const [mode, setMode] = useState<'manager' | 'admin' | 'register'>('manager');
  const [email, setEmail] = useState('manager.a@gmail.com');
  const [password, setPassword] = useState('Manager@1234');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('Pune');
  const [submitting, setSubmitting] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [error, setError] = useState('');

  const handleTabChange = (next: 'manager' | 'admin' | 'register') => {
    setMode(next);
    setError('');
    if (next === 'admin') {
      setEmail('admin.cc@gmail.com');
      setPassword('Admin@1234');
    } else if (next === 'manager') {
      setEmail('manager.a@gmail.com');
      setPassword('Manager@1234');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await registerManager({
          email,
          password,
          fullName,
          companyName,
          location,
        });
        if (!res.ok) setError(res.message);
      } else {
        const res = await signIn(email, password);
        if (!res.ok) setError(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleProvision = async () => {
    setProvisioning(true);
    await provisionSeededAccounts();
    setProvisioning(false);
  };

  const handleFillAndLogin = async (accEmail: string, accPassword: string, accRole: 'admin' | 'manager') => {
    setMode(accRole);
    setEmail(accEmail);
    setPassword(accPassword);
    setError('');
    setSubmitting(true);
    const res = await signIn(accEmail, accPassword);
    if (!res.ok) setError(res.message);
    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F9F8] px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        {/* Brand Header */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087A4B] text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#101828]">CrewConnect</h1>
              <p className="text-xs text-[#667085]">Need Workers? Share Workers.</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE3E8] bg-white px-3 py-1.5 text-xs font-medium text-[#344054]">
            <Database className="h-3.5 w-3.5 text-[#087A4B]" />
            {backendStatus.configured ? (
              backendStatus.schemaReady ? (
                <span className="text-[#087A4B]">Supabase Connected</span>
              ) : (
                <span className="text-[#C2410C]">Supabase Schema Pending</span>
              )
            ) : (
              <span className="text-[#B42318]">Supabase Env Setup Required</span>
            )}
          </div>
        </div>

        {/* If .env.local not configured yet */}
        {backendStatus.checked && !backendStatus.configured ? (
          <div className="rounded-2xl border border-[#DCE3E8] bg-white p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2 className="text-base font-bold text-[#101828]">
                  Connect Your Supabase Project
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  CrewConnect is wired for live Supabase Auth and PostgreSQL. Add your project keys
                  to <code className="rounded bg-[#F7F9F8] px-1.5 py-0.5 font-mono text-[#101828]">.env.local</code>{' '}
                  in the project root and run{' '}
                  <code className="rounded bg-[#F7F9F8] px-1.5 py-0.5 font-mono text-[#101828]">
                    supabase/schema.sql
                  </code>{' '}
                  in your Supabase SQL Editor.
                </p>

                <div className="mt-4 rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] p-4 font-mono text-xs text-[#101828]">
                  <p>NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co</p>
                  <p>NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key</p>
                  <p>SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void refreshBackendStatus()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#087A4B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-check Connection
                  </button>
                  <span className="text-xs text-[#667085]">
                    Restart the Next.js server after saving <code className="font-mono">.env.local</code>.
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Sign In / Register Card */}
            <div className="rounded-2xl border border-[#DCE3E8] bg-white p-6 lg:col-span-6">
              <div className="mb-5 flex gap-2 border-b border-[#EAECF0] pb-3">
                <button
                  type="button"
                  onClick={() => handleTabChange('manager')}
                  className={cn(
                    'flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                    mode === 'manager'
                      ? 'bg-[#E5F5EC] text-[#075C3C]'
                      : 'text-[#667085] hover:bg-[#F7F9F8]'
                  )}
                >
                  Manager Login
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('admin')}
                  className={cn(
                    'flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                    mode === 'admin'
                      ? 'bg-[#E5F5EC] text-[#075C3C]'
                      : 'text-[#667085] hover:bg-[#F7F9F8]'
                  )}
                >
                  Admin Login
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('register')}
                  className={cn(
                    'flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                    mode === 'register'
                      ? 'bg-[#E5F5EC] text-[#075C3C]'
                      : 'text-[#667085] hover:bg-[#F7F9F8]'
                  )}
                >
                  New Manager
                </button>
              </div>

              {backendStatus.checked && !backendStatus.schemaReady && (
                <div className="mb-4 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3.5 text-xs text-[#9A3412]">
                  <p className="font-semibold">Database tables not found</p>
                  <p className="mt-1">
                    Run <code className="font-mono">supabase/schema.sql</code> in your Supabase SQL
                    Editor, then click{' '}
                    <button
                      type="button"
                      onClick={() => void refreshBackendStatus()}
                      className="font-semibold underline"
                    >
                      Refresh
                    </button>
                    .
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#344054]">
                        Manager Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rajesh Kulkarni"
                        className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#344054]">
                          Company Name
                        </label>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="e.g. Company E"
                          className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#344054]">
                          Location
                        </label>
                        <input
                          type="text"
                          required
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="Pune"
                          className="h-10 w-full rounded-lg border border-[#DCE3E8] px-3 text-sm focus:border-[#087A4B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#344054]">Email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="h-10 w-full rounded-lg border border-[#DCE3E8] pr-3 pl-9 text-sm focus:border-[#087A4B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#344054]">Password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-10 w-full rounded-lg border border-[#DCE3E8] pr-3 pl-9 text-sm focus:border-[#087A4B] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || !backendStatus.schemaReady}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#087A4B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#075C3C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {mode === 'register' ? (
                    <>
                      <UserPlus className="h-4 w-4" />
                      {submitting ? 'Creating Account...' : 'Create Manager Account'}
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      {submitting
                        ? 'Signing In...'
                        : mode === 'admin'
                          ? 'Sign In as Admin'
                          : 'Sign In as Manager'}
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Provisioned Admin & Manager Accounts */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3E8] bg-white p-6 lg:col-span-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#101828]">
                      Admin & Manager Logins
                    </h2>
                    <p className="mt-0.5 text-xs text-[#667085]">
                      Real Supabase Auth accounts backed by PostgreSQL & Row Level Security.
                    </p>
                  </div>
                  {backendStatus.schemaReady && backendStatus.hasServiceKey && (
                    <button
                      type="button"
                      disabled={provisioning}
                      onClick={() => void handleProvision()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#BCE3CE] bg-[#E5F5EC] px-3 py-1.5 text-[11px] font-semibold text-[#075C3C] hover:bg-[#D5EFE0] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {provisioning
                        ? 'Provisioning...'
                        : backendStatus.seededCount > 0
                          ? 'Verify Accounts'
                          : 'Provision Accounts'}
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  {SEEDED_ACCOUNTS.map((acc) => (
                    <div
                      key={acc.email}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE3E8] bg-[#F7F9F8] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {acc.role === 'admin' ? (
                            <Shield className="h-3.5 w-3.5 text-[#087A4B]" />
                          ) : (
                            <Users className="h-3.5 w-3.5 text-[#087A4B]" />
                          )}
                          <span className="text-xs font-semibold text-[#101828]">
                            {acc.label}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#475467]">
                          {acc.email} · {acc.password}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!backendStatus.schemaReady || submitting}
                        onClick={() => void handleFillAndLogin(acc.email, acc.password, acc.role)}
                        className="shrink-0 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#087A4B] hover:border-[#087A4B] hover:bg-[#E5F5EC] disabled:opacity-45"
                      >
                        Sign In
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {!backendStatus.hasServiceKey && backendStatus.configured && (
                <p className="mt-4 rounded-lg bg-[#FFF7ED] px-3 py-2 text-[11px] text-[#9A3412]">
                  Add <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to{' '}
                  <code className="font-mono">.env.local</code> to enable 1-click account
                  provisioning and Admin user creation.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
