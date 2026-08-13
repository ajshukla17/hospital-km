'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi, clearStoredTokens } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { Select } from '@/components/ui/Select';
import {
  LayoutGrid, Bed, Stethoscope, Building2, UserPlus,
  Search, Phone, Mail, CheckCircle2, Clock, Trash2,
  Share2, LogOut, ArrowLeft, X, Copy, ExternalLink,
  ShieldCheck, AlertCircle, RefreshCw, Filter, UserCheck, Power
} from 'lucide-react';

const SPECIALIZATIONS = [
  "All Specializations",
  "General Physician",
  "Cardiologist",
  "Dermatologist",
  "Neurologist",
  "Orthopedist",
  "Pediatrician",
  "Psychiatrist",
  "Gynecologist",
  "Ophthalmologist",
  "ENT Specialist",
  "Urologist",
  "Oncologist",
  "Endocrinologist",
  "Pulmonologist",
  "Gastroenterologist",
  "Nephrologist",
  "Radiologist",
  "Anesthesiologist",
  "Surgeon",
  "Emergency Medicine",
];

interface LinkedDoctor {
  _id: string;
  name: string;
  specialization: string;
  experience?: number;
  phone?: string;
  email?: string;
  profilePhoto?: string;
  medicalRegistrationNumber?: string;
  isActive?: boolean;
  affiliationStatus: 'pending' | 'active' | 'inactive';
  isPendingInvite?: boolean;
  inviteCode?: string;
  addedAt?: string;
}

export default function DoctorManagementPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [doctors, setDoctors] = useState<LinkedDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All Specializations');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'inactive'>('all');

  // Modal States
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    phone: '',
    email: '',
    specialization: 'General Physician',
  });
  const [submittingInvite, setSubmittingInvite] = useState(false);
  const [inviteResult, setInviteResult] = useState<{
    inviteCode: string;
    whatsappLink: string;
    shareableText: string;
    message: string;
  } | null>(null);

  const [doctorToRemove, setDoctorToRemove] = useState<LinkedDoctor | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Load doctors & profile
  const loadData = async () => {
    setLoading(true);
    const [meRes, docRes] = await Promise.all([
      fetchApi('/hospitals/me'),
      fetchApi('/hospitals/doctors'),
    ]);

    if (meRes.success && meRes.data?.hospital) {
      setHospital(meRes.data.hospital);
    }
    if (docRes.success && docRes.data?.doctors) {
      const uniqueDocs: LinkedDoctor[] = [];
      const seenKeys = new Set<string>();
      for (const d of docRes.data.doctors) {
        const key = d._id ? String(d._id) : (d.phone || d.email || Math.random().toString());
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          uniqueDocs.push(d);
        }
      }
      setDoctors(uniqueDocs);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Invite Doctor Submission
  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingInvite(true);

    try {
      const res = await fetchApi('/hospitals/doctors/invite', {
        method: 'POST',
        body: JSON.stringify(inviteForm),
      });

      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to send doctor invitation.');
      }

      setInviteResult({
        inviteCode: res.data.inviteCode,
        whatsappLink: res.data.whatsappLink,
        shareableText: res.data.shareableText,
        message: res.message || 'Invitation sent successfully',
      });

      // Reload list
      loadData();
    } catch (err: any) {
      alert(err.message || 'Invitation failed');
    } finally {
      setSubmittingInvite(false);
    }
  };

  // Toggle Doctor Active / Inactive Status
  const handleToggleStatus = async (doctor: LinkedDoctor) => {
    const newStatus = doctor.affiliationStatus === 'active' ? 'inactive' : 'active';
    setActionLoading(doctor._id);

    try {
      const res = await fetchApi(`/hospitals/doctors/${doctor._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.success) {
        setDoctors((prev) =>
          prev.map((d) => (d._id === doctor._id ? { ...d, affiliationStatus: newStatus } : d))
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  // Remove / Unlink Doctor Affiliation
  const handleConfirmRemove = async () => {
    if (!doctorToRemove) return;
    setActionLoading(doctorToRemove._id);

    try {
      const res = await fetchApi(`/hospitals/doctors/${doctorToRemove._id}`, {
        method: 'DELETE',
      });

      if (res.success) {
        setDoctors((prev) => prev.filter((d) => d._id !== doctorToRemove._id));
        setDoctorToRemove(null);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove doctor');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => {
    clearStoredTokens();
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Doctor Roster...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const adminName = hospital.contactPerson || hospital.name || 'Hospital Admin';

  // Filtered Doctors List
  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(search.toLowerCase()) ||
      (doc.specialization && doc.specialization.toLowerCase().includes(search.toLowerCase())) ||
      (doc.phone && doc.phone.includes(search)) ||
      (doc.medicalRegistrationNumber && doc.medicalRegistrationNumber.toLowerCase().includes(search.toLowerCase()));

    const matchesSpecialty =
      selectedSpecialty === 'All Specializations' || doc.specialization === selectedSpecialty;

    const matchesStatus =
      statusFilter === 'all' || doc.affiliationStatus === statusFilter;

    return matchesSearch && matchesSpecialty && matchesStatus;
  });

  const totalDoctors = doctors.length;
  const activeDoctors = doctors.filter((d) => d.affiliationStatus === 'active').length;
  const pendingInvites = doctors.filter((d) => d.affiliationStatus === 'pending' || d.isPendingInvite).length;

  return (
    <>
      {/* Doctor Roster Content Area */}
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          
          {/* Header Banner & Action */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Practicing Doctors Roster</h1>
              <p className="text-xs text-slate-500 font-medium">
                Invite, manage, and toggle practicing specialist affiliations for {hospital.name}.
              </p>
            </div>

            <button
              onClick={() => {
                setInviteResult(null);
                setInviteForm({ name: '', phone: '', email: '', specialization: 'General Physician' });
                setShowInviteModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition flex items-center space-x-2 shadow-md shadow-indigo-600/20 shrink-0 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite Doctor</span>
            </button>
          </div>

          {/* 3 Metric Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{totalDoctors}</p>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Linked Doctors</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{activeDoctors}</p>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Practicing</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{pendingInvites}</p>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Invites</p>
              </div>
            </div>
          </div>

          {/* Search & Filtering Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, reg no..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="w-full sm:w-56">
                <Select
                  value={selectedSpecialty}
                  onChange={setSelectedSpecialty}
                  options={SPECIALIZATIONS}
                  searchable
                  size="sm"
                />
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                {(['all', 'active', 'pending', 'inactive'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg capitalize transition ${
                      statusFilter === st ? 'bg-white text-indigo-600 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Doctor Cards Grid */}
          {filteredDoctors.length === 0 ? (
            <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
              <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No doctors match your filters</p>
              <p className="text-xs text-slate-400">Click "Invite Doctor" above to link new specialists to this hospital.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDoctors.map((doc) => {
                const isPending = doc.affiliationStatus === 'pending' || doc.isPendingInvite;
                const isActive = doc.affiliationStatus === 'active';

                return (
                  <div key={doc._id} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      {/* Top Row: Photo & Status Badge */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          {doc.profilePhoto ? (
                            <img src={doc.profilePhoto} alt={doc.name} className="w-12 h-12 rounded-2xl object-cover border border-slate-200" />
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 font-black flex items-center justify-center text-base">
                              {doc.name.replace(/^Dr\.\s*/i, '').charAt(0)}
                            </div>
                          )}
                          <div>
                            <h3 className="font-extrabold text-slate-900 text-sm">{doc.name}</h3>
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {doc.specialization}
                            </span>
                          </div>
                        </div>

                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isPending
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {isPending ? 'Pending Invite' : doc.affiliationStatus}
                        </span>
                      </div>

                      {/* Doctor Meta Details */}
                      <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100 font-medium">
                        {doc.phone && (
                          <div className="flex items-center space-x-2">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{doc.phone}</span>
                          </div>
                        )}
                        {doc.email && (
                          <div className="flex items-center space-x-2">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate">{doc.email}</span>
                          </div>
                        )}
                        {doc.medicalRegistrationNumber && (
                          <div className="flex items-center space-x-2">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-mono text-[11px] text-slate-700">Reg: {doc.medicalRegistrationNumber}</span>
                          </div>
                        )}
                        {doc.experience !== undefined && doc.experience > 0 && (
                          <p className="text-[11px] text-slate-500">{doc.experience} Years Clinical Experience</p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Actions: Set Active, Share Invite, and Unlink */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(doc)}
                          disabled={actionLoading === doc._id}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            isActive
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{isActive ? 'Active' : 'Set Active'}</span>
                        </button>

                        {doc.inviteCode && (
                          <a
                            href={`https://wa.me/${(doc.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello Dr. ${doc.name}, ${hospital.name} invited you to join KnockMedic. Invite Token: ${doc.inviteCode} | Link: https://knockmedic.com/doctor/onboarding?invite=${doc.inviteCode}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold transition flex items-center space-x-1 shadow-xs"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Share Invite</span>
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setDoctorToRemove(doc)}
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition"
                        title="Remove Doctor Affiliation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </main>

      {/* ─── INVITE DOCTOR MODAL ────────────────────────────────────────── */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Invite Doctor to Hospital Network</h2>
              <p className="text-xs text-slate-500 mt-1">Enter doctor contact details to issue an affiliation invitation link.</p>
            </div>

            {!inviteResult ? (
              <form onSubmit={handleInviteSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Doctor Full Name *
                  </label>
                  <input
                    type="text"
                    value={inviteForm.name}
                    onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                    placeholder="Dr. Rajesh Sharma"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Mobile Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    placeholder="doctor@hospital.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <Select
                    label="Specialization"
                    value={inviteForm.specialization}
                    onChange={(val) => setInviteForm({ ...inviteForm, specialization: val })}
                    options={SPECIALIZATIONS.filter((s) => s !== 'All Specializations')}
                    searchable
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submittingInvite}
                    className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-indigo-700 transition flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
                  >
                    {submittingInvite ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Generate & Send Doctor Invite</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  {inviteResult.message}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Invitation Code
                  </label>
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 font-mono text-sm font-bold text-slate-900 text-center">
                    {inviteResult.inviteCode}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <a
                    href={inviteResult.whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share via WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(inviteResult.shareableText);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center justify-center space-x-2 border border-slate-200"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copied ? 'Copied to Clipboard!' : 'Copy Invite Text'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── CONFIRM REMOVE MODAL ────────────────────────────────────────── */}
      {doctorToRemove && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Remove Doctor Affiliation?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to un-link <strong className="text-slate-800">{doctorToRemove.name}</strong> from {hospital.name}? This will remove them from your facility roster without deleting their doctor account.
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDoctorToRemove(null)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition border border-slate-200"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmRemove}
                disabled={actionLoading === doctorToRemove._id}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-md shadow-rose-600/20 disabled:opacity-50"
              >
                {actionLoading === doctorToRemove._id ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
