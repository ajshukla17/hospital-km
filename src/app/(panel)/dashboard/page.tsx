'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi, clearStoredTokens } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import {
  LayoutGrid, Bed, Stethoscope, Truck, Radio, Calendar,
  Share2, LogOut, CheckCircle2, ShieldCheck, PhoneCall,
  Activity, Zap, User, Clock, ChevronRight, RefreshCw, ExternalLink
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState('Executive View');

  useEffect(() => {
    async function loadProfile() {
      const res = await fetchApi('/hospitals/me');
      if (res.success && res.data?.hospital) {
        setHospital(res.data.hospital);
      }
      setLoading(false);
    }
    loadProfile();
  }, []);

  const handleLogout = () => {
    clearStoredTokens();
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-900 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Executive Control Panel...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const bedCount = hospital.bedCount !== undefined ? String(hospital.bedCount).padStart(2, '0') : '00';
  const icuBeds = hospital.icuBeds !== undefined ? String(hospital.icuBeds).padStart(2, '0') : '00';
  const ambulanceCount = hospital.ambulanceCount !== undefined ? String(hospital.ambulanceCount).padStart(2, '0') : '00';
  const doctorsCount = (hospital as any).linkedDoctors?.length !== undefined 
    ? String((hospital as any).linkedDoctors.length).padStart(2, '0') 
    : '00';

  // Greeting based on time of day
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const adminName = hospital.contactPerson || hospital.name || 'Hospital Admin';
  
  // Initials for avatar
  const initials = adminName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // Navigation Items
  const navItems = [
    { title: 'Executive View', icon: LayoutGrid, path: '/dashboard' },
    { title: 'Appointments Stream', icon: Calendar, path: '/appointments' },
    { title: 'Doctor Roster', icon: Stethoscope, path: '/doctors' },
    { title: 'Inpatient Units', icon: Bed, path: '/dashboard' },
    { title: 'Logistics Hub', icon: Truck, path: '/dashboard' },
  ];

  return (
    <>
      {/* Dashboard Main Scrollable Area */}
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">

          {/* ─── HERO NAVY BANNER CARD ──────────────────────────────────── */}
          <div className="bg-[#0e1726] rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
            {/* Background Ambient Glow */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              
              {/* Left Welcome Details */}
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-emerald-400 text-xs font-bold tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>ACCREDITED PROVIDER · REG #{hospital.registrationNumber || 'HOSP-2026-8892'}</span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  {timeGreeting}, <span className="text-white">{adminName}</span>
                </h1>

                <p className="text-slate-400 text-sm font-normal">
                  {hospital.type || 'Multispecialty'} healthcare facility · {[hospital.address?.line1, hospital.address?.city, hospital.address?.state].filter(Boolean).join(', ') || 'Facility Address Unspecified.'}
                </p>
              </div>

              {/* Right Metric Pills (Matching Reference Image) */}
              <div className="flex items-center space-x-3 shrink-0">
                <div className="px-5 py-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center min-w-[100px] shadow-lg">
                  <p className="text-xl font-black text-white">24/7</p>
                  <p className="text-[9px] font-bold tracking-wider text-slate-400 uppercase mt-0.5">TRAUMA UNIT</p>
                </div>

                <div className="px-5 py-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center min-w-[100px] shadow-lg">
                  <p className="text-xl font-black text-white">00</p>
                  <p className="text-[9px] font-bold tracking-wider text-slate-400 uppercase mt-0.5">EMERGENCIES</p>
                </div>
              </div>

            </div>
          </div>

          {/* ─── 4 STAT CARDS ROW ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            
            {/* Stat Card 1: Total Inpatient Beds */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                  <Bed className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold tracking-wider text-emerald-600 uppercase">
                  OPERATIONAL
                </span>
              </div>
              <div>
                <p className="text-3xl font-black text-slate-900 tracking-tight">{bedCount}</p>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-1">
                  TOTAL INPATIENT BEDS
                </p>
              </div>
            </div>

            {/* Stat Card 2: ICU & Critical Care */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold tracking-wider text-indigo-600 uppercase">
                  MONITORED
                </span>
              </div>
              <div>
                <p className="text-3xl font-black text-slate-900 tracking-tight">{icuBeds}</p>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-1">
                  ICU & CRITICAL CARE
                </p>
              </div>
            </div>

            {/* Stat Card 3: Ambulance Fleet (Highlighted Indigo Border as in Reference) */}
            <div className="bg-white rounded-2xl border-2 border-indigo-600 p-6 shadow-sm hover:shadow-md transition space-y-4 relative">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold tracking-wider text-indigo-600 uppercase">
                  STANDBY
                </span>
              </div>
              <div>
                <p className="text-3xl font-black text-slate-900 tracking-tight">{ambulanceCount}</p>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-1">
                  AMBULANCE FLEET
                </p>
              </div>
            </div>

            {/* Stat Card 4: Active Specialists */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                  <User className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold tracking-wider text-purple-600 uppercase">
                  SYNCED
                </span>
              </div>
              <div>
                <p className="text-3xl font-black text-slate-900 tracking-tight">{doctorsCount}</p>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase mt-1">
                  ACTIVE SPECIALISTS
                </p>
              </div>
            </div>

          </div>

          {/* ─── TWO COLUMN SECTION: OPERATIONS STREAM & FACILITY NETWORK ─── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            
            {/* Left Wider Column: Operations Stream */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">Operations Stream</h2>
                <button
                  type="button"
                  onClick={() => alert('Expanding operations stream...')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
                >
                  Expand view
                </button>
              </div>

              {/* White Container Card matching reference */}
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-xs overflow-hidden">
                
                {/* Row 1: Emergency SOS Dispatch */}
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-11 h-11 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0">
                      <Radio className="w-5 h-5 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-slate-900 text-sm">Emergency SOS Dispatch</h3>
                        <span className="text-[10px] font-semibold text-slate-400">Live</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Standby active — listening for SOS broadcasts and live ambulance GPS telemetry.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => alert('Emergency dispatch roster active.')}
                    className="px-5 py-2.5 rounded-full bg-[#0e1726] text-white hover:bg-slate-800 text-xs font-semibold transition shrink-0 self-start sm:self-center"
                  >
                    Dispatch roster
                  </button>
                </div>

                {/* Row 2: OPD & Patient Flow */}
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-slate-900 text-sm">OPD & Patient Flow</h3>
                        <span className="text-[10px] font-semibold text-slate-400">Today</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Bookings and OPD consultations broadcast here the moment a patient confirms.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => alert('OPD roster active.')}
                    className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shrink-0 self-start sm:self-center"
                  >
                    View roster
                  </button>
                </div>

                {/* Row 3: Referral & Transfer Network */}
                <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-11 h-11 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-500 shrink-0">
                      <Share2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-slate-900 text-sm">Referral & Transfer Network</h3>
                        <span className="text-[10px] font-semibold text-slate-400">Active</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Inter-hospital patient transfers and specialist referral ledger.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => alert('Referral network tracking active.')}
                    className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shrink-0 self-start sm:self-center"
                  >
                    Network log
                  </button>
                </div>

              </div>
            </div>

            {/* Right Narrower Column: Facility Network Illustration */}
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Facility Network</h2>
              
              <div className="bg-slate-900 rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs relative group h-[360px] flex items-center justify-center">
                <img
                  src="/facility_network_map.png"
                  alt="Facility Network Blueprint"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none"></div>
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs font-bold tracking-wide">Digital Twin Blueprint</p>
                  <p className="text-[10px] text-slate-300">Live Campus Infrastructure Sync</p>
                </div>
              </div>
            </div>

          </div>

        </main>
    </>
  );
}
