'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import {
  Clock, AlertTriangle, XCircle, CheckCircle2, ArrowRight,
  RefreshCw, Building2, ShieldCheck, Mail
} from 'lucide-react';

export default function StatusPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchStatus() {
    setLoading(true);
    const res = await fetchApi('/hospitals/me');
    if (res.success && res.data?.hospital) {
      setHospital(res.data.hospital);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchStatus();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f17] text-white">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hospital) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0f17] text-white p-4">
        <p className="text-slate-400">Hospital profile not found.</p>
        <button
          onClick={() => router.push('/onboarding')}
          className="mt-4 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm"
        >
          Go to Onboarding Form
        </button>
      </div>
    );
  }

  const status = hospital.status;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex items-center justify-center p-4 sm:p-6 selection:bg-indigo-500/20">
      <div className="w-full max-w-xl bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <Image
              src="/knockmedic_logo.jpg"
              alt="KnockMedic"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl object-contain border border-slate-200 shadow-xs"
              priority
            />
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">{hospital.name || 'Hospital Profile'}</h1>
              <p className="text-xs text-slate-500 font-medium">Verification & Operational Status</p>
            </div>
          </div>

          <button
            onClick={fetchStatus}
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-900 transition"
            title="Refresh Status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Pending Review State */}
        {status === 'pending_review' && (
          <div className="space-y-6 text-center py-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-600 animate-pulse">
              <Clock className="w-8 h-8" />
            </div>

            <div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider mb-2 border border-amber-200">
                Status: Pending Ops Review
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">Application Under Verification</h2>
              <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
                Your hospital profile and legal establishment documents have been submitted. KnockMedic Ops team is verifying registration details and bed capacity.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left text-xs text-slate-600 space-y-2 font-medium">
              <div className="flex items-center justify-between">
                <span>Submitted Registration No:</span>
                <span className="font-mono text-slate-900 font-bold">{hospital.registrationNumber || 'Pending'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Est. Review SLA:</span>
                <span className="text-indigo-600 font-bold">Within 24 Hours</span>
              </div>
            </div>
          </div>
        )}

        {/* Changes Requested State */}
        {status === 'changes_requested' && (
          <div className="space-y-6 py-2">
            <div className="flex items-center space-x-3 text-amber-600">
              <AlertTriangle className="w-7 h-7" />
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wider border border-amber-200">
                  Status: Changes Requested
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 mt-1">Updates Required Before Approval</h2>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Ops Reviewer Note:</p>
              <p className="text-slate-800">{hospital.rejectionReason || 'Please review contact details and re-upload clinical establishment license.'}</p>
            </div>

            <button
              onClick={() => router.push('/onboarding')}
              className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-indigo-700 transition flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20"
            >
              <span>Update Application & Resubmit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Rejected State */}
        {status === 'rejected' && (
          <div className="space-y-6 py-2">
            <div className="flex items-center space-x-3 text-rose-600">
              <XCircle className="w-7 h-7" />
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold uppercase tracking-wider border border-rose-200">
                  Status: Application Rejected
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 mt-1">Application Declined</h2>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Rejection Reason:</p>
              <p className="text-slate-800">{hospital.rejectionReason || 'Hospital establishment registration could not be verified with local medical council records.'}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between font-medium">
              <span>Need clarification? Contact Ops support:</span>
              <a href="mailto:ops@knockmedic.com" className="text-indigo-600 font-bold hover:underline flex items-center space-x-1">
                <Mail className="w-3.5 h-3.5" />
                <span>ops@knockmedic.com</span>
              </a>
            </div>
          </div>
        )}

        {/* Active State */}
        {status === 'active' && (
          <div className="space-y-6 text-center py-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2 border border-emerald-200">
                Status: Active Partner
              </span>
              <h2 className="text-xl font-extrabold text-slate-900">Hospital Verified & Activated!</h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Your hospital panel is active. You can now manage beds, linked doctors, and emergency referrals.
              </p>
            </div>

            <button
              onClick={() => router.push('/dashboard')}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-emerald-700 transition flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20"
            >
              <span>Go to Executive Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
