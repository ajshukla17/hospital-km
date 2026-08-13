'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { fetchApi, getStoredTokens } from '@/lib/api';

export interface HospitalProfile {
  id: string;
  name: string;
  type: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  status: 'draft' | 'pending_review' | 'changes_requested' | 'rejected' | 'active' | 'suspended';
  profileSubmitted: boolean;
  rejectionReason?: string | null;
  documents?: {
    registrationCertificate?: string;
    pan?: string;
    gst?: string;
    clinicalEstablishmentLicense?: string;
  };
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  bedCount?: number;
  icuBeds?: number;
  ambulanceCount?: number;
  emergencyAvailable?: boolean;
  ambulanceAvailable?: boolean;
  timings?: {
    is24x7?: boolean;
    open?: string;
    close?: string;
  };
  registrationNumber?: string;
  offersLabServices?: boolean;
  labServices?: string[];
  documentsMeta?: Array<{
    type: string;
    url: string;
    uploadedAt?: string;
    expiryDate?: string | null;
    status?: string;
    rejectionReason?: string | null;
  }>;
  pendingChanges?: {
    registrationNumber?: string | null;
    documents?: Record<string, string>;
    submittedAt?: string;
    status?: 'pending' | 'approved' | 'rejected';
    rejectionReason?: string | null;
  } | null;
  facilities?: string[];
}

interface AuthStatusGateProps {
  children: React.ReactNode;
}

export default function AuthStatusGate({ children }: AuthStatusGateProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);

  useEffect(() => {
    // Unprotected paths
    if (pathname === '/login') {
      setLoading(false);
      return;
    }

    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      router.replace('/login');
      return;
    }

    let isMounted = true;

    async function checkStatus() {
      const res = await fetchApi('/hospitals/me');
      if (!isMounted) return;

      if (!res.success || !res.data?.hospital) {
        router.replace('/login');
        return;
      }

      const hosp: HospitalProfile = res.data.hospital;
      setHospital(hosp);
      setLoading(false);

      const status = hosp.status;

      // Status-based route gate
      if (status === 'draft') {
        if (pathname !== '/onboarding') {
          router.replace('/onboarding');
        }
      } else if (status === 'pending_review' || status === 'changes_requested' || status === 'rejected') {
        if (pathname !== '/status' && pathname !== '/onboarding') {
          router.replace('/status');
        }
      } else if (status === 'active') {
        if (pathname === '/status' || pathname === '/onboarding') {
          router.replace('/dashboard');
        }
      }
    }

    checkStatus();

    return () => {
      isMounted = false;
    };
  }, [pathname, router]);

  if (loading && pathname !== '/login') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0f17] text-white space-y-4">
        <Image
          src="/knockmedic_logo.jpg"
          alt="KnockMedic"
          width={64}
          height={64}
          className="w-16 h-16 rounded-2xl object-contain shadow-lg border border-slate-800"
          priority
        />
        <div className="w-8 h-8 border-3 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 font-medium animate-pulse text-sm">Verifying hospital status...</p>
      </div>
    );
  }

  return <>{children}</>;
}
