'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import {
  Truck, ShieldAlert, CheckCircle2, Clock, X, Search,
  Phone, MapPin, Activity, ArrowLeft, RefreshCw, Power, Navigation,
  AlertCircle, Building2, ChevronRight, UserCheck, Plus, Trash2,
  DollarSign, Tag, Check, Zap, AlertTriangle
} from 'lucide-react';

export interface AmbulanceUnit {
  _id: string;
  name: string;
  vehicleNumber: string;
  type: string;
  driverName: string;
  driverPhone: string;
  dispatchPhone?: string;
  city?: string;
  equipment?: string[];
  baseFare?: number;
  perKmRate?: number;
  registrationNumber?: string;
  isAvailable: boolean;
  isActive: boolean;
}

export interface SOSRequestItem {
  _id: string;
  providerId?: string;
  providerName?: string;
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  emergencyType: string;
  pickup: {
    address?: string;
    coordinates?: [number, number];
  };
  drop?: {
    address?: string;
  };
  patient?: {
    name?: string;
    phone?: string;
    notes?: string;
  };
  status: 'pending' | 'sent_to_hospitals' | 'searching' | 'accepted' | 'assigned' | 'dispatched' | 'en-route' | 'arrived' | 'completed' | 'cancelled';
  estimatedFare?: number;
  estimatedArrivalSeconds?: number;
  createdAt: string;
}

const AMBULANCE_TYPES = [
  { value: 'Basic Life Support', label: 'Basic Life Support (BLS)', defaultBase: 500, defaultPerKm: 20 },
  { value: 'Advanced Life Support', label: 'Advanced Life Support (ALS)', defaultBase: 1000, defaultPerKm: 30 },
  { value: 'ICU', label: 'Mobile ICU Unit', defaultBase: 1500, defaultPerKm: 40 },
  { value: 'Patient Transport', label: 'Patient Transport Vehicle', defaultBase: 400, defaultPerKm: 15 },
  { value: 'Neonatal', label: 'Neonatal Care Ambulance', defaultBase: 1800, defaultPerKm: 50 },
];

const STANDARD_EQUIPMENT = [
  'Oxygen Cylinder',
  'ECG Monitor',
  'Stretcher',
  'Defibrillator',
  'Ventilator',
  'First Aid Kit',
  'Suction Machine',
  'Syringe Pump',
  'Wheelchair Support',
  'Infant Incubator',
];

export default function HospitalAmbulancePanelPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [ambulances, setAmbulances] = useState<AmbulanceUnit[]>([]);
  const [sosRequests, setSosRequests] = useState<SOSRequestItem[]>([]);
  const [ambulanceCount, setAmbulanceCount] = useState<number>(8);

  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Add Ambulance Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    vehicleNumber: '',
    type: 'Basic Life Support',
    driverName: '',
    driverPhone: '',
    dispatchPhone: '',
    equipment: ['Oxygen Cylinder', 'First Aid Kit', 'Stretcher'],
    baseFare: 500,
    perKmRate: 20,
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Load Real Fleet & SOS Requests
  const loadData = async () => {
    setInitialLoading(true);
    const [meRes, ambRes, sosRes] = await Promise.all([
      fetchApi('/hospitals/me'),
      fetchApi('/hospitals/ambulances'),
      fetchApi('/hospitals/sos-requests'),
    ]);

    if (meRes.success && meRes.data?.hospital) {
      setHospital(meRes.data.hospital);
    }
    if (ambRes.success && ambRes.data) {
      setAmbulances(ambRes.data.ambulances || []);
      setAmbulanceCount(ambRes.data.ambulanceCount || meRes.data?.hospital?.ambulanceCount || 8);
    }
    if (sosRes.success && sosRes.data?.sosRequests) {
      setSosRequests(sosRes.data.sosRequests);
    }
    setInitialLoading(false);
  };

  const refreshData = async () => {
    setIsRefreshing(true);
    const [ambRes, sosRes] = await Promise.all([
      fetchApi('/hospitals/ambulances'),
      fetchApi('/hospitals/sos-requests'),
    ]);

    if (ambRes.success && ambRes.data) {
      setAmbulances(ambRes.data.ambulances || []);
      setAmbulanceCount(ambRes.data.ambulanceCount || 8);
    }
    if (sosRes.success && sosRes.data?.sosRequests) {
      setSosRequests(sosRes.data.sosRequests);
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update default pricing when type changes
  const handleTypeChange = (selectedType: string) => {
    const meta = AMBULANCE_TYPES.find((t) => t.value === selectedType);
    setFormData((prev) => ({
      ...prev,
      type: selectedType,
      baseFare: meta ? meta.defaultBase : prev.baseFare,
      perKmRate: meta ? meta.defaultPerKm : prev.perKmRate,
    }));
  };

  // Toggle Equipment item
  const handleToggleEquipment = (item: string) => {
    setFormData((prev) => {
      const exists = prev.equipment.includes(item);
      return {
        ...prev,
        equipment: exists ? prev.equipment.filter((e) => e !== item) : [...prev.equipment, item],
      };
    });
  };

  // Add Ambulance Submit Handler
  const handleAddAmbulance = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate client capacity
    if (ambulances.length >= ambulanceCount) {
      setFormError(`Facility capacity limit reached (${ambulanceCount} vehicles). Please increase capacity in Facility Settings.`);
      return;
    }

    if (!formData.vehicleNumber.trim() || !formData.driverName.trim() || !formData.driverPhone.trim()) {
      setFormError('Please fill in vehicle number, driver name, and driver phone number.');
      return;
    }

    setFormSubmitting(true);

    try {
      const res = await fetchApi('/hospitals/ambulance/create', {
        method: 'POST',
        body: JSON.stringify({
          vehicleNumber: formData.vehicleNumber.trim().toUpperCase(),
          type: formData.type,
          driverName: formData.driverName.trim(),
          driverPhone: formData.driverPhone.trim(),
          dispatchPhone: formData.dispatchPhone.trim() || hospital?.phone || '108',
          equipment: formData.equipment,
          baseFare: Number(formData.baseFare),
          perKmRate: Number(formData.perKmRate),
        }),
      });

      if (!res.success) {
        throw new Error(res.message || 'Failed to add ambulance');
      }

      // Add to fleet list & reset form
      if (res.data?.ambulance) {
        setAmbulances((prev) => [res.data.ambulance, ...prev]);
      }
      setShowAddModal(false);
      setFormData({
        vehicleNumber: '',
        type: 'Basic Life Support',
        driverName: '',
        driverPhone: '',
        dispatchPhone: '',
        equipment: ['Oxygen Cylinder', 'First Aid Kit', 'Stretcher'],
        baseFare: 500,
        perKmRate: 20,
      });
      await refreshData();
    } catch (err: any) {
      setFormError(err.message || 'Failed to register ambulance unit.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Toggle Ambulance Availability
  const handleToggleAvailability = async (amb: AmbulanceUnit) => {
    const nextState = !amb.isAvailable;
    setActionLoading(amb._id);

    try {
      const res = await fetchApi(`/hospitals/ambulances/${amb._id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: nextState }),
      });

      if (res.success) {
        setAmbulances((prev) =>
          prev.map((a) => (a._id === amb._id ? { ...a, isAvailable: nextState } : a))
        );
      }
    } catch (err: any) {
      alert(err.message || 'Failed to toggle ambulance status');
    } finally {
      setActionLoading(null);
    }
  };

  // Delete / Retire Ambulance Unit
  const handleDeleteAmbulance = async (ambId: string) => {
    if (!confirm('Are you sure you want to remove this ambulance unit from your facility fleet?')) {
      return;
    }

    setActionLoading(ambId);
    try {
      const res = await fetchApi(`/hospitals/ambulances/${ambId}`, {
        method: 'DELETE',
      });

      if (res.success) {
        setAmbulances((prev) => prev.filter((a) => a._id !== ambId));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove ambulance unit');
    } finally {
      setActionLoading(null);
    }
  };

  // Update SOS Dispatch Request Status
  const handleUpdateSOSStatus = async (requestId: string, newStatus: string) => {
    setActionLoading(requestId);
    try {
      const res = await fetchApi(`/hospitals/sos-requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.success) {
        setSosRequests((prev) =>
          prev.map((r) => (r._id === requestId ? { ...r, status: newStatus as any } : r))
        );
        if (newStatus === 'completed' || newStatus === 'cancelled') {
          refreshData();
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update SOS dispatch status');
    } finally {
      setActionLoading(null);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Fleet & SOS Dispatch Hub...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const availableUnits = ambulances.filter((a) => a.isAvailable).length;
  const busyUnits = ambulances.filter((a) => !a.isAvailable).length;
  const activeSOS = sosRequests.filter((r) =>
    ['pending', 'sent_to_hospitals', 'accepted', 'dispatched', 'en-route', 'arrived'].includes(r.status)
  ).length;
  const isAtCapacity = ambulances.length >= ambulanceCount;

  return (
    <>
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
        
        {/* Banner Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Ambulance Fleet & Live Emergency SOS Dispatch
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage facility-owned ambulance units, custom per-km fares, driver telemetry, and live SOS dispatches for {hospital.name}.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={refreshData}
              disabled={isRefreshing}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 border border-slate-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh Telemetry</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAddModal(true);
                setFormError(null);
              }}
              disabled={isAtCapacity}
              className={`px-4 py-2.5 rounded-xl font-extrabold text-xs tracking-wider uppercase transition flex items-center space-x-2 shadow-md ${
                isAtCapacity
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Ambulance</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{ambulances.length}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Owned Vehicles</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-emerald-600">{availableUnits}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available Fleet Units</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-amber-600">{busyUnits}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Busy / Dispatched</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-rose-600">{activeSOS}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active SOS Dispatches</p>
            </div>
          </div>
        </div>

        {/* ─── SECTION 1: FACILITY AMBULANCE FLEET CONTROL ────────────────── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Truck className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-extrabold text-slate-900">Facility Owned Ambulance Fleet</h2>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className={`font-bold px-2.5 py-1 rounded-full ${
                isAtCapacity ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-600'
              }`}>
                Capacity: {ambulances.length} / {ambulanceCount} Vehicles
              </span>
              {isAtCapacity && (
                <button
                  type="button"
                  onClick={() => router.push('/profile')}
                  className="text-indigo-600 font-bold hover:underline"
                >
                  Upgrade Capacity
                </button>
              )}
            </div>
          </div>

          {ambulances.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Truck className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">No Ambulances Added Yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Register your hospital's emergency response vehicles, driver details, and custom fare rates to start receiving emergency dispatches.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center space-x-1.5 shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Register First Ambulance</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ambulances.map((amb) => (
                <div
                  key={amb._id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 transition hover:border-slate-300"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 border border-slate-200">
                          {amb.vehicleNumber}
                        </span>
                        <h3 className="font-extrabold text-slate-900 text-sm mt-2">{amb.name}</h3>
                      </div>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          amb.type === 'ICU'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : amb.type === 'Advanced Life Support'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : amb.type === 'Neonatal'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}
                      >
                        {amb.type}
                      </span>
                    </div>

                    {/* Driver & Fares info */}
                    <div className="space-y-1.5 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center space-x-1 text-slate-400 text-[11px]">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Driver:</span>
                        </span>
                        <strong className="text-slate-900">{amb.driverName}</strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="flex items-center space-x-1 text-slate-400 text-[11px]">
                          <Phone className="w-3.5 h-3.5" />
                          <span>Contact:</span>
                        </span>
                        <span className="font-mono text-slate-700">{amb.driverPhone}</span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-50">
                        <span className="text-[11px] text-slate-400">Custom Fare:</span>
                        <span className="font-bold text-indigo-600">
                          ₹{amb.baseFare ?? 500} base · ₹{amb.perKmRate ?? 20}/km
                        </span>
                      </div>
                    </div>

                    {/* Equipment tags */}
                    {amb.equipment && amb.equipment.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {amb.equipment.map((eq, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                          >
                            {eq}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status Toggle Switch & Actions */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(amb)}
                      disabled={actionLoading === amb._id}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        amb.isAvailable
                          ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{amb.isAvailable ? '🟢 Ready for SOS' : '🟡 Busy / Offline'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteAmbulance(amb._id)}
                      disabled={actionLoading === amb._id}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Remove Vehicle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ─── SECTION 2: LIVE EMERGENCY SOS DISPATCH STREAM ──────────────── */}
        <section className="space-y-4 pt-4 border-t border-slate-200/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <h2 className="text-lg font-extrabold text-slate-900">Live Emergency SOS Dispatches</h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Live Real-Time SOS Requests
            </span>
          </div>

          {sosRequests.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-2">
              <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No active SOS emergency requests</p>
              <p className="text-[11px] text-slate-400">
                Emergency patient SOS calls routed to your hospital fleet will stream here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sosRequests.map((req) => {
                const isAccepted = req.status === 'accepted';
                const isEnRoute = req.status === 'en-route' || req.status === 'dispatched';
                const isArrived = req.status === 'arrived';
                const isCompleted = req.status === 'completed';
                const isCancelled = req.status === 'cancelled';

                return (
                  <div
                    key={req._id}
                    className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-3 max-w-2xl">
                      <div className="flex items-center space-x-2 text-xs">
                        <span
                          className={`px-3 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] ${
                            isArrived
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isEnRoute || isAccepted
                              ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                              : isCompleted
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          Status: {req.status}
                        </span>

                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold uppercase flex items-center space-x-1">
                          <ShieldAlert className="w-3 h-3 text-rose-600" />
                          <span>{req.emergencyType} SOS</span>
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-extrabold text-slate-900 text-sm">
                          Patient: {req.patient?.name || 'Emergency Patient'}
                        </h3>
                        {req.patient?.phone && (
                          <p className="text-xs text-slate-500 font-mono flex items-center space-x-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{req.patient.phone}</span>
                          </p>
                        )}
                        {req.pickup?.address && (
                          <p className="text-xs text-slate-600 font-medium flex items-start space-x-1.5 pt-1">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                            <span>Pickup: {req.pickup.address}</span>
                          </p>
                        )}
                      </div>

                      {req.vehicleNumber && (
                        <p className="text-xs text-indigo-700 font-semibold bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100 w-fit">
                          Dispatched Unit: <strong>{req.providerName || req.vehicleNumber}</strong> ({req.driverName} • {req.driverPhone})
                        </p>
                      )}
                    </div>

                    {/* Status Action Buttons */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100 shrink-0">
                      <div className="text-left lg:text-right text-xs text-slate-500 font-medium space-y-0.5">
                        <p>Dispatched: {new Date(req.createdAt).toLocaleTimeString()}</p>
                        {req.estimatedArrivalSeconds ? (
                          <p className="font-bold text-indigo-600">ETA ~{Math.ceil(req.estimatedArrivalSeconds / 60)} mins</p>
                        ) : null}
                      </div>

                      <div className="flex items-center space-x-2">
                        {isAccepted && (
                          <button
                            type="button"
                            onClick={() => handleUpdateSOSStatus(req._id, 'en-route')}
                            disabled={actionLoading === req._id}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-xs"
                          >
                            Mark En-Route
                          </button>
                        )}

                        {isEnRoute && (
                          <button
                            type="button"
                            onClick={() => handleUpdateSOSStatus(req._id, 'arrived')}
                            disabled={actionLoading === req._id}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition shadow-sm"
                          >
                            Mark Arrived
                          </button>
                        )}

                        {(isEnRoute || isArrived) && (
                          <button
                            type="button"
                            onClick={() => handleUpdateSOSStatus(req._id, 'completed')}
                            disabled={actionLoading === req._id}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm"
                          >
                            Complete Dispatch
                          </button>
                        )}

                        {!isCompleted && !isCancelled && (
                          <button
                            type="button"
                            onClick={() => handleUpdateSOSStatus(req._id, 'cancelled')}
                            disabled={actionLoading === req._id}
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
        </section>
      </main>

      {/* ─── ADD AMBULANCE MODAL ────────────────────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-6 relative border border-slate-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Truck className="w-4 h-4" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">Register New Ambulance</h3>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Add an emergency response unit to {hospital.name}'s fleet ({ambulances.length}/{ambulanceCount} active).
              </p>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddAmbulance} className="space-y-4">
              {/* Vehicle Number & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Vehicle Registration No. *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MH-44-AB-6596"
                    value={formData.vehicleNumber}
                    onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Ambulance Category *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:border-indigo-600"
                  >
                    {AMBULANCE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Driver Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Driver / Paramedic Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={formData.driverName}
                    onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Driver Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={formData.driverPhone}
                    onChange={(e) => setFormData({ ...formData, driverPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-semibold focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Custom Fare Pricing */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex items-center space-x-1.5 text-xs font-extrabold text-slate-900">
                  <DollarSign className="w-4 h-4 text-indigo-600" />
                  <span>Hospital Custom Fare Pricing</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Base Dispatch Fare (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formData.baseFare}
                      onChange={(e) => setFormData({ ...formData, baseFare: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Per-Kilometer Rate (₹/km) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formData.perKmRate}
                      onChange={(e) => setFormData({ ...formData, perKmRate: Number(e.target.value) })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              </div>

              {/* Equipment Multi-Select */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Equipment & Medical Capabilities</label>
                <div className="flex flex-wrap gap-2">
                  {STANDARD_EQUIPMENT.map((eq) => {
                    const isSelected = formData.equipment.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => handleToggleEquipment(eq)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                        <span>{eq}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-full py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {formSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Save & Register Vehicle</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
