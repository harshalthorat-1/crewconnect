'use client';

import React from 'react';
import { Users } from 'lucide-react';
import { useCrewConnectStore } from '@/hooks/useCrewConnectStore';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { CompanyManagerDashboard } from '@/dashboards/CompanyManagerDashboard';
import { SuperAdminDashboard } from '@/dashboards/SuperAdminDashboard';
import { ToastContainer } from '@/components/ui/ToastContainer';

export default function HomePage() {
  const { loading, currentProfile, currentCompany, isAdmin } = useCrewConnectStore();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9F8] text-[#667085]">
        <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-xl bg-[#087A4B] text-white">
          <Users className="h-5 w-5" />
        </div>
        <p className="mt-3 text-xs font-medium">Connecting to CrewConnect...</p>
      </div>
    );
  }

  return (
    <>
      {!currentProfile ? (
        <AuthScreen />
      ) : isAdmin ? (
        <SuperAdminDashboard />
      ) : currentCompany ? (
        <CompanyManagerDashboard key={currentProfile.id} />
      ) : (
        <AuthScreen />
      )}
      <ToastContainer />
    </>
  );
}
