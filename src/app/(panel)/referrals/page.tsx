'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { Select } from '@/components/ui/Select';
import {
  Share2, UserCheck, Clock, CheckCircle2, XCircle, Search,
  Filter, FileText, ArrowLeft, RefreshCw, EyeOff, User, Building,
  Paperclip, ExternalLink, ShieldCheck
} from 'lucide-react';

interface DoctorOption {
  _id: string;
  name: string;
  specialization: string;
}

interface ReferralItem {
  _id: string;
  patient: {
    name?: string;
    age?: number;
    gender?: string;
  };
  targetType: 'doctor' | 'hospital';
  targetId: string;
  targetName?: string;
  note?: string;
  attachments?: { url: string; name?: string }[];
  status: 'pending' | 'accepted' | 'declined' | 'visit_completed' | 'expired';
  respondedAt?: string;
  visitCompletedAt?: string;
  createdAt: string;
  expiresAt: string;
  sourceHidden: boolean;
  referringDoctorName?: string | null;
  referringFacilityName?: string | null;
}

export default function HospitalReferralsPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [showReferralSource, setShowReferralSource] = useState(true);

  // Separation of initial page loading vs inline list filtering loading
  const [initialLoading, setInitialLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'visit_completed' | 'declined'>('all');

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Initial Data Load
  const loadInitialData = async () => {
    setInitialLoading(true);
    let queryPath = `/hospitals/referrals?status=${statusFilter}`;

    const [meRes, docRes, refRes] = await Promise.all([
      fetchApi('/hospitals/me'),
      fetchApi('/hospitals/doctors'),
      fetchApi(queryPath),
    ]);

    if (meRes.success && meRes.data?.hospital) {
      setHospital(meRes.data.hospital);
    }
    if (docRes.success && docRes.data?.doctors) {
      setDoctors(docRes.data.doctors);
    }
    if (refRes.success && refRes.data?.referrals) {
      setReferrals(refRes.data.referrals);
      setShowReferralSource(refRes.data.showReferralSource !== false);
    }
    setInitialLoading(false);
  };

  // Fetch Filtered Referrals
  const fetchReferralsStream = async () => {
    setIsFetching(true);
    let queryPath = `/hospitals/referrals?status=${statusFilter}`;
    if (selectedDoctorId !== 'all') queryPath += `&doctorId=${selectedDoctorId}`;
    if (search) queryPath += `&search=${encodeURIComponent(search)}`;

    const refRes = await fetchApi(queryPath);
    if (refRes.success && refRes.data?.referrals) {
      setReferrals(refRes.data.referrals);
      setShowReferralSource(refRes.data.showReferralSource !== false);
    }
    setIsFetching(false);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!initialLoading) {
      fetchReferralsStream();
    }
  }, [statusFilter, selectedDoctorId]);

  // Mark Patient Visited Handler
  const handleMarkVisited = async (referralId: string) => {
    setActionLoading(referralId);
    try {
      const res = await fetchApi(`/hospitals/referrals/${referralId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'visit_completed' }),
      });

      if (res.success) {
        setReferrals((prev) =>
          prev.map((r) =>
            r._id === referralId
              ? { ...r, status: 'visit_completed', visitCompletedAt: new Date().toISOString() }
              : r
          )
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update referral status');
    } finally {
      setActionLoading(null);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Incoming Referrals...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const adminName = hospital.contactPerson || hospital.name || 'Hospital Admin';

  const totalReferrals = referrals.length;
  const pendingCount = referrals.filter((r) => r.status === 'pending').length;
  const visitedCount = referrals.filter((r) => r.status === 'visit_completed').length;
  const acceptedCount = referrals.filter((r) => r.status === 'accepted').length;

  return (
    <>
      {/* Main Content */}
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
        
        {/* Banner Header */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Incoming Patient Referrals</h1>
            <p className="text-xs text-slate-500 font-medium">
              Track patients referred to {hospital.name} by network doctors and mark completed hospital visits.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReferralsStream}
            disabled={isFetching}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 shrink-0 self-start sm:self-auto border border-slate-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh List</span>
          </button>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{totalReferrals}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Received</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{pendingCount}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Action</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{acceptedCount}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Accepted</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{visitedCount}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Patient Visited</p>
            </div>
          </div>
        </div>

        {/* Filtering Controls Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    fetchReferralsStream();
                  }
                }}
                placeholder="Search patient name..."
                className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition"
              />
            </div>

            {/* Target Doctor Dropdown Filter */}
            <div className="w-full sm:w-64">
              <Select
                value={selectedDoctorId}
                onChange={setSelectedDoctorId}
                options={[
                  { value: 'all', label: `All Target Specialists (${doctors.length})` },
                  ...doctors.map((d) => ({
                    value: d._id,
                    label: `Dr. ${d.name} (${d.specialization})`,
                  })),
                ]}
                searchable={doctors.length > 5}
                size="sm"
              />
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {(['all', 'pending', 'accepted', 'visit_completed', 'declined'] as const).map((st) => (
              <button
                type="button"
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg capitalize transition ${
                  statusFilter === st ? 'bg-white text-indigo-600 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'visit_completed' ? 'Visited' : st}
              </button>
            ))}
          </div>
        </div>

        {/* Referrals List View */}
        {isFetching ? (
          <div className="py-12 px-4 text-center rounded-3xl bg-white border border-slate-200 space-y-3">
            <div className="w-8 h-8 border-3 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-semibold text-slate-500">Updating referrals list...</p>
          </div>
        ) : referrals.length === 0 ? (
          <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
            <Share2 className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No incoming referrals match current filters</p>
            <p className="text-xs text-slate-400">Referrals directed to this facility will appear here in real time.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {referrals.map((ref) => {
              const isPending = ref.status === 'pending';
              const isAccepted = ref.status === 'accepted';
              const isVisited = ref.status === 'visit_completed';
              const isDeclined = ref.status === 'declined';

              return (
                <div
                  key={ref._id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  {/* Left Details */}
                  <div className="space-y-3 max-w-2xl">
                    
                    {/* Status Badge & Target Info */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`px-3 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] ${
                        isVisited
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isAccepted
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : isPending
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {isVisited ? 'Patient Visited' : ref.status}
                      </span>

                      {ref.targetName && (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          Target: {ref.targetName}
                        </span>
                      )}
                    </div>

                    {/* Patient & Context Line */}
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold flex items-center justify-center text-sm shrink-0">
                        {ref.patient.name ? ref.patient.name.charAt(0).toUpperCase() : 'P'}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-extrabold text-slate-900 text-sm">
                            Patient: {ref.patient.name || 'Patient'}
                          </h3>
                          {ref.patient.gender && (
                            <span className="text-xs text-slate-400 capitalize">
                              ({ref.patient.gender}, {ref.patient.age || 'N/A'} yrs)
                            </span>
                          )}
                        </div>

                        {/* Front-Desk Context Line per PRD 7.5 */}
                        {!ref.sourceHidden && ref.referringDoctorName ? (
                          <p className="text-xs text-indigo-700 font-semibold flex items-center space-x-1.5 bg-indigo-50/80 px-2.5 py-1 rounded-xl border border-indigo-100 w-fit">
                            <Building className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>
                              Referred by <strong>Dr. {ref.referringDoctorName}</strong> ({ref.referringFacilityName || 'KnockMedic Network'})
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 font-medium flex items-center space-x-1.5 bg-slate-100 px-2.5 py-1 rounded-xl w-fit">
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            <span>Referral Source Hidden by Facility Policy</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Note & Attachments */}
                    {ref.note && (
                      <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 italic">
                        "{ref.note}"
                      </p>
                    )}

                    {ref.attachments && ref.attachments.length > 0 && (
                      <div className="flex items-center space-x-2 text-xs">
                        <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-500 font-medium">Attachments:</span>
                        {ref.attachments.map((att, i) => (
                          <a
                            key={i}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline font-bold text-xs flex items-center space-x-1"
                          >
                            <span>{att.name || `Attachment ${i + 1}`}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Details & Action */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100 shrink-0">
                    <div className="text-left lg:text-right space-y-0.5 text-xs text-slate-500 font-medium">
                      <p>Received: {new Date(ref.createdAt).toLocaleDateString()}</p>
                      {ref.visitCompletedAt && (
                        <p className="text-emerald-700 font-bold">Visited: {new Date(ref.visitCompletedAt).toLocaleDateString()}</p>
                      )}
                    </div>

                    {/* Action Button */}
                    {!isVisited && (
                      <button
                        type="button"
                        onClick={() => handleMarkVisited(ref._id)}
                        disabled={actionLoading === ref._id}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
                      >
                        {actionLoading === ref._id ? (
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <>
                            <UserCheck className="w-4 h-4" />
                            <span>Mark Patient Visited</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </>
  );
}
