'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Database,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { cn } from '@/utils/format';

export function AuthScreen() {
  const { backendStatus, refreshBackendStatus, signIn, registerManager } =
    useCrewConnectStore();

  const [mode, setMode] = useState<'manager' | 'hr' | 'admin' | 'register'>('manager');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('Pune');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleTabChange = (next: 'manager' | 'hr' | 'admin' | 'register') => {
    setMode(next);
    setError('');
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

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F7F9F8] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087A4B] text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#101828]">CrewConnect</h1>
              <p className="text-xs text-[#667085]">Need Workers? Share Workers.</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3E8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#344054]">
            <Database className="h-3 w-3 text-[#087A4B]" />
            {backendStatus.configured ? (
              backendStatus.schemaReady ? (
                <span className="text-[#087A4B]">Connected</span>
              ) : (
                <span className="text-[#C2410C]">Schema Pending</span>
              )
            ) : (
              <span className="text-[#B42318]">Setup Required</span>
            )}
          </div>
        </div>

        {/* If .env.local not configured yet */}
        {backendStatus.checked && !backendStatus.configured ? (
          <div className="rounded-2xl border border-[#DCE3E8] bg-white p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2 className="text-sm font-bold text-[#101828]">
                  Connect Your Supabase Project
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475467]">
                  Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{' '}
                  <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to your environment
                  settings, then restart the server.
                </p>
                <button
                  type="button"
                  onClick={() => void refreshBackendStatus()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#087A4B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#075C3C]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Re-check Connection
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#DCE3E8] bg-white p-6">
            <div className="mb-5 grid grid-cols-4 gap-1.5 border-b border-[#EAECF0] pb-3">
              <button
                type="button"
                onClick={() => handleTabChange('manager')}
                className={cn(
                  'rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                  mode === 'manager'
                    ? 'bg-[#E5F5EC] text-[#075C3C]'
                    : 'text-[#667085] hover:bg-[#F7F9F8]'
                )}
              >
                Manager
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('hr')}
                className={cn(
                  'rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                  mode === 'hr'
                    ? 'bg-[#E5F5EC] text-[#075C3C]'
                    : 'text-[#667085] hover:bg-[#F7F9F8]'
                )}
              >
                HR Login
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('admin')}
                className={cn(
                  'rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                  mode === 'admin'
                    ? 'bg-[#E5F5EC] text-[#075C3C]'
                    : 'text-[#667085] hover:bg-[#F7F9F8]'
                )}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('register')}
                className={cn(
                  'rounded-lg px-2 py-2 text-xs font-semibold transition-colors',
                  mode === 'register'
                    ? 'bg-[#E5F5EC] text-[#075C3C]'
                    : 'text-[#667085] hover:bg-[#F7F9F8]'
                )}
              >
                Register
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
                    placeholder={
                      mode === 'admin'
                        ? 'admin.cc@gmail.com'
                        : mode === 'hr'
                          ? 'hr.cc@gmail.com'
                          : 'manager.a@gmail.com'
                    }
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
                    placeholder="Enter your password"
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
                        : mode === 'hr'
                          ? 'Sign In as HR'
                          : 'Sign In as Manager'}
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
