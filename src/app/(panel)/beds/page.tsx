'use client';

import React, { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import {
  Bed, Plus, Edit3, Trash2, RefreshCw, X, CheckCircle2,
  AlertTriangle, Wrench, Activity, Clock, ChevronLeft, ChevronRight,
  Filter, History, IndianRupee
} from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────────────────────────── */

interface BedWard {
  _id: string;
  wardType: string;
  totalBeds: number;
  pricePerBed?: number;
  available: number;
  occupied: number;
  maintenance: number;
  createdAt?: string;
  updatedAt?: string;
}

interface BedSummary {
  totalBeds: number;
  available: number;
  occupied: number;
  maintenance: number;
}

interface ChangeEntry {
  field: string;
  oldValue: any;
  newValue: any;
}

interface ChangeLog {
  _id: string;
  wardType: string;
  changedByName: string;
  action: 'create' | 'update' | 'delete' | 'assign' | 'release';
  changes: ChangeEntry[];
  createdAt: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const WARD_TYPES = [
  'General', 'ICU', 'Private', 'Emergency',
  'Maternity', 'Pediatric', 'Surgical', 'Other',
];

const WARD_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  General:   { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-100' },
  ICU:       { bg: 'bg-rose-50',    text: 'text-rose-700',    border: 'border-rose-100' },
  Private:   { bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-100' },
  Emergency: { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-100' },
  Maternity: { bg: 'bg-pink-50',    text: 'text-pink-700',    border: 'border-pink-100' },
  Pediatric: { bg: 'bg-teal-50',    text: 'text-teal-700',    border: 'border-teal-100' },
  Surgical:  { bg: 'bg-orange-50',  text: 'text-orange-700',  border: 'border-orange-100' },
  Other:     { bg: 'bg-slate-50',   text: 'text-slate-700',   border: 'border-slate-200' },
};

/* ─── Helpers ────────────────────────────────────────────────────────────────── */

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function actionBadge(action: string) {
  switch (action) {
    case 'create':  return { label: 'Created', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'update':  return { label: 'Updated', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 'delete':  return { label: 'Deleted', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'assign':  return { label: 'Assigned', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'release': return { label: 'Released', cls: 'bg-purple-50 text-purple-700 border-purple-200' };
    default:        return { label: action, cls: 'bg-slate-50 text-slate-700 border-slate-200' };
  }
}

/* ─── Page Component ─────────────────────────────────────────────────────────── */

export default function BedManagementPage() {
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [wards, setWards] = useState<BedWard[]>([]);
  const [summary, setSummary] = useState<BedSummary>({ totalBeds: 0, available: 0, occupied: 0, maintenance: 0 });

  const [changeLogs, setChangeLogs] = useState<ChangeLog[]>([]);
  const [logPagination, setLogPagination] = useState<Pagination | null>(null);
  const [logPage, setLogPage] = useState(1);
  const [logWardFilter, setLogWardFilter] = useState('');

  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingWard, setEditingWard] = useState<BedWard | null>(null);
  const [formData, setFormData] = useState({
    wardType: 'General',
    totalBeds: 0,
    pricePerBed: 0,
    available: 0,
    occupied: 0,
    maintenance: 0,
  });
  const [formError, setFormError] = useState('');

  /* ─── Data Loading ───────────────────────────────────────────────────────── */

  const loadBeds = async () => {
    const res = await fetchApi('/hospitals/beds');
    if (res.success && res.data) {
      setWards(res.data.wards || []);
      setSummary(res.data.summary || { totalBeds: 0, available: 0, occupied: 0, maintenance: 0 });
    }
  };

  const loadChangeLogs = async (page = 1, wardType = '') => {
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (wardType) params.set('wardType', wardType);
    const res = await fetchApi(`/hospitals/beds/change-log?${params.toString()}`);
    if (res.success && res.data) {
      setChangeLogs(res.data.logs || []);
      setLogPagination(res.data.pagination || null);
    }
  };

  const loadAll = async () => {
    setInitialLoading(true);
    const meRes = await fetchApi('/hospitals/me');
    if (meRes.success && meRes.data?.hospital) setHospital(meRes.data.hospital);
    await Promise.all([loadBeds(), loadChangeLogs(1, '')]);
    setInitialLoading(false);
  };

  const refreshAll = async () => {
    setIsRefreshing(true);
    await Promise.all([loadBeds(), loadChangeLogs(logPage, logWardFilter)]);
    setIsRefreshing(false);
  };

  useEffect(() => { loadAll(); }, []);

  useEffect(() => {
    if (!initialLoading) loadChangeLogs(logPage, logWardFilter);
  }, [logPage, logWardFilter]);

  /* ─── Modal Handlers ─────────────────────────────────────────────────────── */

  const existingWardTypes = wards.map(w => w.wardType);
  const availableWardTypes = WARD_TYPES.filter(
    wt => editingWard?.wardType === wt || !existingWardTypes.includes(wt)
  );

  const handleOpenModal = (ward?: BedWard) => {
    setFormError('');
    if (ward) {
      setEditingWard(ward);
      setFormData({
        wardType: ward.wardType,
        totalBeds: ward.totalBeds,
        pricePerBed: ward.pricePerBed ?? 0,
        available: ward.available,
        occupied: ward.occupied,
        maintenance: ward.maintenance,
      });
    } else {
      setEditingWard(null);
      setFormData({
        wardType: availableWardTypes[0] || 'General',
        totalBeds: 0,
        pricePerBed: 0,
        available: 0,
        occupied: 0,
        maintenance: 0,
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formData.pricePerBed < 0) {
      setFormError('Price per bed must be a non-negative number.');
      return;
    }

    const statusSum = formData.available + formData.occupied + formData.maintenance;
    if (statusSum > formData.totalBeds) {
      setFormError(`Status counts (${statusSum}) exceed total beds (${formData.totalBeds}).`);
      return;
    }

    setActionLoading('submit');
    try {
      if (editingWard) {
        const res = await fetchApi(`/hospitals/beds/${editingWard._id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            totalBeds: formData.totalBeds,
            pricePerBed: formData.pricePerBed,
            available: formData.available,
            occupied: formData.occupied,
            maintenance: formData.maintenance,
          }),
        });
        if (res.success) {
          setShowModal(false);
          await refreshAll();
        } else {
          setFormError(res.message || 'Failed to update ward');
        }
      } else {
        const res = await fetchApi('/hospitals/beds', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        if (res.success) {
          setShowModal(false);
          await refreshAll();
        } else {
          setFormError(res.message || 'Failed to add ward');
        }
      }
    } catch {
      setFormError('Network error saving ward');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteWard = async (ward: BedWard) => {
    if (!confirm(`Are you sure you want to remove the "${ward.wardType}" ward? This cannot be undone.`)) return;

    setActionLoading(ward._id);
    try {
      const res = await fetchApi(`/hospitals/beds/${ward._id}`, { method: 'DELETE' });
      if (res.success) {
        await refreshAll();
      } else {
        alert(res.message || 'Failed to delete ward');
      }
    } catch {
      alert('Network error deleting ward');
    } finally {
      setActionLoading(null);
    }
  };

  /* ─── Render ─────────────────────────────────────────────────────────────── */

  if (initialLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Loading Bed Inventory...</p>
      </div>
    );
  }

  return (
    <>
      <main className="p-6 sm:p-8 space-y-8 max-w-7xl w-full mx-auto">

        {/* ─── Header Banner ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
                <Bed className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Bed &amp; Ward Management</h1>
                <p className="text-xs text-slate-500 font-medium">
                  {hospital?.name || 'Hospital'} • Real-time ward breakdown, bed tariff pricing, and auditable change logs
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={refreshAll}
              disabled={isRefreshing}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              disabled={availableWardTypes.length === 0}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Ward</span>
            </button>
          </div>
        </div>

        {/* ─── 4 Summary Stat Cards ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Bed className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{summary.totalBeds}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Beds</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{summary.available}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{summary.occupied}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Occupied</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{summary.maintenance}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Under Maintenance</p>
            </div>
          </div>
        </div>

        {/* ─── Ward-wise Table ────────────────────────────────────────────── */}
        {wards.length === 0 ? (
          <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
            <Bed className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No wards configured yet</p>
            <p className="text-xs text-slate-400">Click &quot;Add Ward&quot; above to set up your first ward, tariff pricing, and bed counts.</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    <th className="py-4 px-6">Ward / Department</th>
                    <th className="py-4 px-6 text-center">Price / Bed</th>
                    <th className="py-4 px-6 text-center">Total Beds</th>
                    <th className="py-4 px-6 text-center">Available</th>
                    <th className="py-4 px-6 text-center">Occupied</th>
                    <th className="py-4 px-6 text-center">Maintenance</th>
                    <th className="py-4 px-6 text-center">Utilization</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {wards.map((ward) => {
                    const colors = WARD_COLORS[ward.wardType] || WARD_COLORS.Other;
                    const utilization = ward.totalBeds > 0 ? Math.round((ward.occupied / ward.totalBeds) * 100) : 0;
                    const utilizationColor =
                      utilization >= 90 ? 'text-rose-600' :
                      utilization >= 70 ? 'text-amber-600' :
                      'text-emerald-600';

                    return (
                      <tr key={ward._id} className="hover:bg-slate-50/50 transition">
                        <td className="py-4 px-6">
                          <span className={`inline-flex px-2.5 py-1 rounded-full ${colors.bg} ${colors.text} border ${colors.border} font-bold text-[10px] uppercase`}>
                            {ward.wardType}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          {ward.pricePerBed !== undefined && ward.pricePerBed !== null ? (
                            <span className="font-mono font-bold text-slate-900 text-xs">
                              ₹{ward.pricePerBed.toLocaleString('en-IN')}<span className="text-[10px] text-slate-400 font-normal">/day</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Not set</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-black text-slate-900 text-sm">{ward.totalBeds}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-bold text-emerald-600">{ward.available}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-bold text-amber-600">{ward.occupied}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className="font-bold text-purple-600">{ward.maintenance}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="flex flex-col items-center space-y-1">
                            <span className={`font-black text-sm ${utilizationColor}`}>{utilization}%</span>
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  utilization >= 90 ? 'bg-rose-500' :
                                  utilization >= 70 ? 'bg-amber-500' :
                                  'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(utilization, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              type="button"
                              onClick={() => handleOpenModal(ward)}
                              className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition cursor-pointer"
                              title="Edit Ward"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWard(ward)}
                              disabled={actionLoading === ward._id}
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition disabled:opacity-50 cursor-pointer"
                              title="Delete Ward"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Change Log Section ─────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Bed Inventory Change Log</h2>
                <p className="text-[11px] text-slate-400 font-medium">Audit trail of all bed inventory, capacity, and pricing modifications</p>
              </div>
            </div>

            {/* Ward Filter */}
            <div className="flex items-center space-x-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={logWardFilter}
                onChange={(e) => { setLogWardFilter(e.target.value); setLogPage(1); }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
              >
                <option value="">All Wards</option>
                {WARD_TYPES.map(wt => (
                  <option key={wt} value={wt}>{wt}</option>
                ))}
              </select>
            </div>
          </div>

          {changeLogs.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="w-8 h-8 text-slate-200 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-medium">No change history yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {changeLogs.map((log) => {
                const badge = actionBadge(log.action);
                const wardColors = WARD_COLORS[log.wardType] || WARD_COLORS.Other;
                return (
                  <div key={log._id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-slate-50/30 transition">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      {/* Action badge */}
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {/* Ward badge */}
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${wardColors.bg} ${wardColors.text} ${wardColors.border}`}>
                        {log.wardType}
                      </span>
                      {/* Changes description */}
                      <div className="text-xs text-slate-600 font-medium truncate">
                        {log.action === 'create' && 'Ward created with initial counts & pricing'}
                        {log.action === 'delete' && 'Ward removed from inventory'}
                        {log.action === 'assign' && 'Patient bed assignment registered'}
                        {log.action === 'release' && 'Patient bed discharged and marked available'}
                        {log.action === 'update' && log.changes && log.changes.map((c, i) => {
                          const isPrice = c.field === 'pricePerBed';
                          const label = isPrice ? 'Price/Bed' : c.field;
                          const oldVal = isPrice ? `₹${(c.oldValue ?? 0).toLocaleString('en-IN')}` : c.oldValue;
                          const newVal = isPrice ? `₹${(c.newValue ?? 0).toLocaleString('en-IN')}` : c.newValue;
                          return (
                            <span key={i}>
                              {i > 0 && ', '}
                              <span className="font-bold text-slate-800">{label}</span>
                              {' '}
                              <span className="text-slate-400">{oldVal}</span>
                              {' → '}
                              <span className="text-indigo-600 font-bold">{newVal}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 shrink-0 text-[10px] text-slate-400 font-semibold">
                      <span>by {log.changedByName}</span>
                      <span>{relativeTime(log.createdAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {logPagination && logPagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
              <p className="text-[10px] text-slate-400 font-semibold">
                Page {logPagination.page} of {logPagination.totalPages}
              </p>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={!logPagination.hasPrevPage}
                  onClick={() => setLogPage(p => p - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!logPagination.hasNextPage}
                  onClick={() => setLogPage(p => p + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

      </main>

      {/* ─── ADD / EDIT WARD MODAL ──────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-slate-900">
                {editingWard ? `Edit ${editingWard.wardType} Ward` : 'Add New Ward'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {editingWard ? 'Update bed counts, daily rate, and status breakdown.' : 'Set up a new ward with its bed capacity and daily tariff.'}
              </p>
            </div>

            {formError && (
              <div className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Ward Type */}
              {!editingWard && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Ward / Department Type *</label>
                  <select
                    value={formData.wardType}
                    onChange={(e) => setFormData({ ...formData, wardType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-600 bg-white"
                  >
                    {availableWardTypes.map(wt => (
                      <option key={wt} value={wt}>{wt}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {/* Total Beds */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Total Beds *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.totalBeds}
                    onChange={(e) => setFormData({ ...formData, totalBeds: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                {/* Price per Bed */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Price / Bed (per day) *</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      placeholder="e.g. 2500"
                      value={formData.pricePerBed}
                      onChange={(e) => setFormData({ ...formData, pricePerBed: Number(e.target.value) })}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-emerald-700">Available</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.available}
                    onChange={(e) => setFormData({ ...formData, available: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-amber-700">Occupied</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.occupied}
                    onChange={(e) => setFormData({ ...formData, occupied: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-purple-700">Maintenance</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.maintenance}
                    onChange={(e) => setFormData({ ...formData, maintenance: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Live sum indicator */}
              {(() => {
                const sum = formData.available + formData.occupied + formData.maintenance;
                const overBudget = sum > formData.totalBeds;
                return (
                  <div className={`flex items-center justify-between px-3.5 py-2 rounded-xl border text-xs font-bold ${
                    overBudget
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}>
                    <span>Available + Occupied + Maintenance</span>
                    <span>{sum} / {formData.totalBeds}</span>
                  </div>
                );
              })()}

              {/* Form Buttons */}
              <div className="pt-4 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'submit'}
                  className="w-1/2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-md shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading === 'submit' ? 'Saving...' : editingWard ? 'Update Ward' : 'Add Ward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
