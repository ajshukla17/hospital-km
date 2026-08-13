'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi, clearStoredTokens } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { Select } from '@/components/ui/Select';
import {
  LayoutGrid, Bed, Stethoscope, Building2, Calendar, Clock,
  CheckCircle2, XCircle, Search, Phone, User, Filter, AlertCircle,
  Video, PhoneCall, RefreshCw, LogOut, ArrowLeft, X, Check,
  ChevronRight, ShieldAlert, DollarSign, CalendarCheck
} from 'lucide-react';

interface DoctorOption {
  _id: string;
  name: string;
  specialization: string;
}

interface AppointmentItem {
  _id: string;
  doctorId: {
    _id: string;
    name: string;
    specialization: string;
    profilePhoto?: string;
  } | string;
  doctorName?: string;
  specialization?: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  scheduledAt: string;
  consultationMode: 'clinic' | 'video' | 'emergency';
  reason?: string;
  patient: {
    name?: string;
    age?: number;
    gender?: string;
    phone?: string;
  };
  fee: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  status: 'pending_payment' | 'booked' | 'confirmed' | 'completed' | 'cancelled' | 'no-show' | 'expired';
  rescheduledFrom?: {
    dateKey: string;
    startTime: string;
  };
  cancellation?: {
    reason?: string;
    by?: string;
  };
  triage?: {
    severity?: string;
    summary?: string;
  };
}

export default function HospitalAppointmentsPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  
  // Separation of initial page loading vs inline list filtering loading
  const [initialLoading, setInitialLoading] = useState(true);
  const [isFetchingAppointments, setIsFetchingAppointments] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Modals
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentItem | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    newDateKey: '',
    newStartTime: '09:00',
    newEndTime: '09:30',
  });

  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Initial Data Load (Me + Linked Doctors + Initial Appointments)
  const loadInitialData = async () => {
    setInitialLoading(true);
    let queryPath = `/hospitals/appointments?status=${statusFilter}`;

    const [meRes, docRes, apptRes] = await Promise.all([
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
    if (apptRes.success && apptRes.data?.appointments) {
      setAppointments(apptRes.data.appointments);
    }
    setInitialLoading(false);
  };

  // Fetch Filtered Appointments without wiping out page DOM shell
  const fetchAppointmentsStream = async () => {
    setIsFetchingAppointments(true);
    let queryPath = `/hospitals/appointments?status=${statusFilter}`;
    if (selectedDoctorId !== 'all') queryPath += `&doctorId=${selectedDoctorId}`;
    if (selectedDate) queryPath += `&dateKey=${selectedDate}`;
    if (search) queryPath += `&search=${encodeURIComponent(search)}`;

    const apptRes = await fetchApi(queryPath);
    if (apptRes.success && apptRes.data?.appointments) {
      setAppointments(apptRes.data.appointments);
    }
    setIsFetchingAppointments(false);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!initialLoading) {
      fetchAppointmentsStream();
    }
  }, [statusFilter, selectedDoctorId, selectedDate]);

  // Confirm Appointment Handler
  const handleConfirm = async (appointmentId: string) => {
    setActionLoading(appointmentId);
    try {
      const res = await fetchApi(`/hospitals/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'confirm' }),
      });

      if (res.success) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === appointmentId ? { ...a, status: 'confirmed' } : a))
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to confirm appointment');
    } finally {
      setActionLoading(null);
    }
  };

  // Reschedule Submission Handler
  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;

    setActionLoading(rescheduleTarget._id);
    try {
      const res = await fetchApi(`/hospitals/appointments/${rescheduleTarget._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'reschedule',
          ...rescheduleForm,
        }),
      });

      if (res.success && res.data?.appointment) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === rescheduleTarget._id ? res.data.appointment : a))
        );
        setRescheduleTarget(null);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to reschedule appointment');
    } finally {
      setActionLoading(null);
    }
  };

  // Cancel Submission Handler
  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;

    setActionLoading(cancelTarget._id);
    try {
      const res = await fetchApi(`/hospitals/appointments/${cancelTarget._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'cancel',
          cancellationReason,
        }),
      });

      if (res.success) {
        setAppointments((prev) =>
          prev.map((a) =>
            a._id === cancelTarget._id
              ? { ...a, status: 'cancelled', cancellation: { reason: cancellationReason, by: 'doctor' } }
              : a
          )
        );
        setCancelTarget(null);
        setCancellationReason('');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to cancel appointment');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => {
    clearStoredTokens();
    router.replace('/login');
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Appointments Stream...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const adminName = hospital.contactPerson || hospital.name || 'Hospital Admin';

  const totalAppts = appointments.length;
  const upcomingCount = appointments.filter((a) => a.status === 'booked' || a.status === 'confirmed').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  return (
    <>
      {/* Appointments Main Content */}
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          
          {/* Banner Header */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Hospital Appointments Stream</h1>
              <p className="text-xs text-slate-500 font-medium">
                Monitor OPD flow, confirm bookings, reschedule slots, and manage patient appointments for {hospital.name}.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchAppointmentsStream}
              disabled={isFetchingAppointments}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 shrink-0 self-start sm:self-auto border border-slate-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetchingAppointments ? 'animate-spin' : ''}`} />
              <span>Refresh Stream</span>
            </button>
          </div>

          {/* 4 Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{totalAppts}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Streamed</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{upcomingCount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Upcoming Booked</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{completedCount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed OPD</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900">{cancelledCount}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cancelled</p>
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
                      fetchAppointmentsStream();
                    }
                  }}
                  placeholder="Patient name or phone..."
                  className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition"
                />
              </div>

              {/* Doctor Filter Dropdown */}
              <div className="w-full sm:w-60">
                <Select
                  value={selectedDoctorId}
                  onChange={setSelectedDoctorId}
                  options={[
                    { value: 'all', label: `All Doctors (${doctors.length})` },
                    ...doctors.map((d) => ({
                      value: d._id,
                      label: `Dr. ${d.name} (${d.specialization})`,
                    })),
                  ]}
                  searchable={doctors.length > 5}
                  size="sm"
                />
              </div>

              {/* Specific Date Filter */}
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs font-semibold"
              />
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate('')}
                  className="text-xs text-slate-400 hover:text-slate-700 underline font-semibold"
                >
                  Clear Date
                </button>
              )}
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-lg capitalize transition ${
                    statusFilter === st ? 'bg-white text-indigo-600 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Appointments List View */}
          {isFetchingAppointments ? (
            <div className="py-12 px-4 text-center rounded-3xl bg-white border border-slate-200 space-y-3">
              <div className="w-8 h-8 border-3 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
              <p className="text-xs font-semibold text-slate-500">Updating appointments stream...</p>
            </div>
          ) : appointments.length === 0 ? (
            <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No appointments found for current filters</p>
              <p className="text-xs text-slate-400">Appointments booked by patients will automatically stream here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appt) => {
                const doctorObj = typeof appt.doctorId === 'object' ? appt.doctorId : null;
                const doctorName = appt.doctorName || doctorObj?.name || 'Doctor';
                const specialization = appt.specialization || doctorObj?.specialization || 'General Medicine';

                const isBooked = appt.status === 'booked';
                const isConfirmed = appt.status === 'confirmed';
                const isCompleted = appt.status === 'completed';
                const isCancelled = appt.status === 'cancelled';

                return (
                  <div
                    key={appt._id}
                    className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    {/* Left Details */}
                    <div className="space-y-3 max-w-2xl">
                      
                      {/* Status Badges & Consultation Mode */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`px-3 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] ${
                          isConfirmed
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isBooked
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : isCompleted
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          Status: {appt.status}
                        </span>

                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase flex items-center space-x-1 ${
                          appt.consultationMode === 'video'
                            ? 'bg-purple-100 text-purple-800'
                            : appt.consultationMode === 'emergency'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {appt.consultationMode === 'video' && <Video className="w-3 h-3" />}
                          {appt.consultationMode === 'emergency' && <ShieldAlert className="w-3 h-3 text-rose-600" />}
                          <span>{appt.consultationMode} Consult</span>
                        </span>

                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          ₹{appt.fee} • {appt.paymentStatus.toUpperCase()}
                        </span>
                      </div>

                      {/* Patient & Doctor Snapshot */}
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold flex items-center justify-center text-sm shrink-0">
                          {appt.patient.name ? appt.patient.name.charAt(0).toUpperCase() : 'P'}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-extrabold text-slate-900 text-sm">
                              Patient: {appt.patient.name || 'Patient'}
                            </h3>
                            {appt.patient.gender && (
                              <span className="text-xs text-slate-400 capitalize">
                                ({appt.patient.gender}, {appt.patient.age || 'N/A'} yrs)
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 font-medium">
                            Assigned Specialist: <strong className="text-slate-900">Dr. {doctorName}</strong> ({specialization})
                          </p>

                          {appt.patient.phone && (
                            <p className="text-xs text-slate-500 flex items-center space-x-1 font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{appt.patient.phone}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Rescheduled / Cancelled Note */}
                      {appt.rescheduledFrom && (
                        <div className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 p-2.5 rounded-xl border border-indigo-100 inline-block">
                          Rescheduled from {appt.rescheduledFrom.dateKey} at {appt.rescheduledFrom.startTime}
                        </div>
                      )}

                      {appt.cancellation && appt.cancellation.reason && (
                        <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-100">
                          Cancellation Reason: {appt.cancellation.reason}
                        </div>
                      )}
                    </div>

                    {/* Right Details & Action Buttons */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100 shrink-0">
                      
                      {/* Date & Time Pill */}
                      <div className="text-left lg:text-right space-y-0.5">
                        <div className="flex items-center lg:justify-end space-x-1.5 text-xs font-extrabold text-slate-900">
                          <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{appt.dateKey}</span>
                        </div>
                        <div className="flex items-center lg:justify-end space-x-1.5 text-xs font-bold text-indigo-600">
                          <Clock className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{appt.startTime} - {appt.endTime}</span>
                        </div>
                      </div>

                      {/* Row Action Buttons */}
                      <div className="flex items-center space-x-2">
                        {isBooked && (
                          <button
                            type="button"
                            onClick={() => handleConfirm(appt._id)}
                            disabled={actionLoading === appt._id}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition shadow-sm"
                          >
                            Confirm Booking
                          </button>
                        )}

                        {(isBooked || isConfirmed) && (
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTarget(appt);
                              setRescheduleForm({
                                newDateKey: appt.dateKey,
                                newStartTime: appt.startTime,
                                newEndTime: appt.endTime,
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-bold text-xs transition"
                          >
                            Reschedule
                          </button>
                        )}

                        {(isBooked || isConfirmed) && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTarget(appt);
                              setCancellationReason('');
                            }}
                            className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 font-bold text-xs transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </main>

      {/* ─── RESCHEDULE MODAL ───────────────────────────────────────────── */}
      {rescheduleTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Reschedule Appointment</h2>
              <p className="text-xs text-slate-500 mt-1">
                Select a new date and time slot for patient <strong className="text-slate-800">{rescheduleTarget.patient.name}</strong>.
              </p>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  New Appointment Date *
                </label>
                <input
                  type="date"
                  value={rescheduleForm.newDateKey}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, newDateKey: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 transition"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    value={rescheduleForm.newStartTime}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, newStartTime: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    End Time *
                  </label>
                  <input
                    type="time"
                    value={rescheduleForm.newEndTime}
                    onChange={(e) => setRescheduleForm({ ...rescheduleForm, newEndTime: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 transition"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={actionLoading === rescheduleTarget._id}
                  className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-indigo-700 transition flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {actionLoading === rescheduleTarget._id ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Confirm Reschedule & Notify Patient</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── CANCEL APPOINTMENT MODAL ───────────────────────────────────── */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Cancel Appointment</h2>
              <p className="text-xs text-slate-500 mt-1">
                Provide a cancellation reason to notify patient <strong className="text-slate-800">{cancelTarget.patient.name}</strong>.
              </p>
            </div>

            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Cancellation Reason *
                </label>
                <textarea
                  rows={3}
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  placeholder="Doctor on emergency leave / facility conflict..."
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 transition"
                  required
                />
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition border border-slate-200"
                >
                  Back
                </button>

                <button
                  type="submit"
                  disabled={actionLoading === cancelTarget._id}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-md shadow-rose-600/20 disabled:opacity-50"
                >
                  {actionLoading === cancelTarget._id ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
}
