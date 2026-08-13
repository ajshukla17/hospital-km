'use client';

import React, { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';
import {
  Users, UserPlus, Key, ShieldCheck, Search, Phone,
  CheckCircle2, Clock, X, Copy, Share2, AlertTriangle,
  RotateCcw, Power, Eye, RefreshCw, UserCheck
} from 'lucide-react';

interface StaffMember {
  _id: string;
  userId: string;
  name: string;
  phone?: string;
  loginId: string;
  status: 'active' | 'inactive';
  addedAt?: string;
  lastLogin?: string;
}

interface CredentialsInfo {
  name: string;
  phone?: string;
  loginId: string;
  plainPassword: string;
  isReset?: boolean;
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', phone: '' });
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [credentialsModal, setCredentialsModal] = useState<CredentialsInfo | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [resettingPassword, setResettingPassword] = useState(false);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Load Staff Data
  const loadStaff = async () => {
    setLoading(true);
    const res = await fetchApi('/hospitals/staff');
    if (res.success && res.data?.staff) {
      setStaff(res.data.staff);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStaff();
  }, []);

  // Handle Create Staff
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;

    setSubmittingCreate(true);
    try {
      const res = await fetchApi('/hospitals/staff/create', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });

      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to create staff account');
      }

      setShowCreateModal(false);
      setCreateForm({ name: '', phone: '' });

      // Show credentials modal
      setCredentialsModal({
        name: res.data.name,
        phone: res.data.phone,
        loginId: res.data.loginId,
        plainPassword: res.data.plainPassword,
        isReset: false,
      });

      loadStaff();
    } catch (err: any) {
      alert(err.message || 'Failed to create staff member');
    } finally {
      setSubmittingCreate(false);
    }
  };

  // Handle Toggle Status
  const handleToggleStatus = async (member: StaffMember) => {
    const nextStatus = member.status === 'active' ? 'inactive' : 'active';
    setActionLoadingId(member.userId || member._id);

    try {
      const res = await fetchApi(`/hospitals/staff/${member.userId || member._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.success) {
        throw new Error(res.message || 'Failed to update status');
      }

      setStaff((prev) =>
        prev.map((s) =>
          (s.userId === member.userId || s._id === member._id)
            ? { ...s, status: nextStatus }
            : s
        )
      );
    } catch (err: any) {
      alert(err.message || 'Could not update staff status');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Password Reset
  const handleResetPassword = async () => {
    if (!resetTarget) return;

    setResettingPassword(true);
    try {
      const res = await fetchApi(`/hospitals/staff/${resetTarget.userId || resetTarget._id}/reset-password`, {
        method: 'PATCH',
      });

      if (!res.success || !res.data) {
        throw new Error(res.message || 'Failed to reset password');
      }

      const target = resetTarget;
      setResetTarget(null);

      // Show new credentials
      setCredentialsModal({
        name: target.name,
        phone: target.phone,
        loginId: res.data.loginId,
        plainPassword: res.data.plainPassword,
        isReset: true,
      });
    } catch (err: any) {
      alert(err.message || 'Failed to reset password');
    } finally {
      setResettingPassword(false);
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Filtered staff list
  const filteredStaff = staff.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.loginId.toLowerCase().includes(search.toLowerCase()) ||
      (m.phone && m.phone.includes(search));

    const matchesStatus =
      statusFilter === 'all' || m.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalStaff = staff.length;
  const activeStaff = staff.filter((s) => s.status === 'active').length;
  const inactiveStaff = staff.filter((s) => s.status === 'inactive').length;

  return (
    <main className="p-6 sm:p-8 space-y-8 max-w-7xl w-full mx-auto">
      {/* ─── PAGE HEADER ──────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
            <Users className="w-4 h-4" />
            <span>Personnel & Access Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Front Desk Receptionists
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create and manage receptionist credentials for the standalone KnockMedic Front Desk portal.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={loadStaff}
            className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-xs"
            title="Refresh Staff Roster"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 shadow-md shadow-indigo-600/20"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Front Desk Staff</span>
          </button>
        </div>
      </div>

      {/* ─── QUICK METRIC CARDS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Staff</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalStaff.toString().padStart(2, '0')}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Staff</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeStaff.toString().padStart(2, '0')}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Inactive / Suspended</p>
            <p className="text-2xl font-black text-slate-500 mt-1">{inactiveStaff.toString().padStart(2, '0')}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
            <Power className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ─── FILTER & SEARCH BAR ──────────────────────────────────────── */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by staff name, Login ID, or mobile number..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {(['all', 'active', 'inactive'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ─── STAFF ROSTER ─────────────────────────────────────────────── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
          <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Loading staff accounts...</p>
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">No Front Desk staff found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {search || statusFilter !== 'all'
                ? 'Try adjusting your search keyword or status filter.'
                : 'Create your first receptionist profile to grant them access to the front desk dashboard.'}
            </p>
          </div>
          {!search && statusFilter === 'all' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center space-x-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Front Desk Staff</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Staff Member</th>
                  <th className="px-6 py-4">Login ID</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Added On</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredStaff.map((member) => {
                  const isActive = member.status === 'active';
                  const isActionLoading = actionLoadingId === (member.userId || member._id);

                  return (
                    <tr key={member._id} className="hover:bg-slate-50/80 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-bold flex items-center justify-center text-xs uppercase shadow-xs">
                            {member.name.slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{member.name}</p>
                            <p className="text-[11px] text-slate-400">Front Desk Receptionist</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 text-xs font-bold border border-slate-200">
                          {member.loginId}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-1.5 text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{member.phone || '—'}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {member.addedAt
                          ? new Date(member.addedAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                            }`}
                          ></span>
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleToggleStatus(member)}
                            disabled={isActionLoading}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
                              isActive
                                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                            title={isActive ? 'Deactivate Access' : 'Activate Access'}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{isActive ? 'Suspend' : 'Activate'}</span>
                          </button>

                          <button
                            onClick={() => setResetTarget(member)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1 shadow-xs"
                            title="Reset Login Password"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset Password</span>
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

      {/* ─── CREATE FRONT DESK STAFF MODAL ────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <UserPlus className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">Create Front Desk Staff</h2>
              <p className="text-xs text-slate-500 mt-1">
                Generates a unique Login ID and secure temporary password for front desk portal access.
              </p>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Staff Member Full Name *
                </label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Verma"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Mobile Phone Number
                </label>
                <input
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="+91 9876543210"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider hover:bg-indigo-700 transition flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {submittingCreate ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Key className="w-4 h-4" />
                      <span>Generate Credentials & Create</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── CREDENTIALS REVEAL MODAL (SHOWN ONCE) ────────────────────── */}
      {credentialsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              onClick={() => setCredentialsModal(null)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <Key className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {credentialsModal.isReset ? 'Password Reset Successful' : 'Staff Credentials Generated'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Share these login credentials with <span className="font-bold text-slate-900">{credentialsModal.name}</span>.
              </p>
            </div>

            {/* Warning Alert */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start space-x-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Save credentials now</p>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  The password is shown only once and cannot be retrieved again. If lost, you will need to reset it.
                </p>
              </div>
            </div>

            {/* Credentials Fields */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Login ID</label>
                  <button
                    onClick={() => copyToClipboard(credentialsModal.loginId, 'loginId')}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedField === 'loginId' ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 font-mono text-sm font-bold text-slate-900">
                  {credentialsModal.loginId}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
                  <button
                    onClick={() => copyToClipboard(credentialsModal.plainPassword, 'password')}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedField === 'password' ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 font-mono text-sm font-bold text-indigo-600">
                  {credentialsModal.plainPassword}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {credentialsModal.phone && (
                <a
                  href={`https://wa.me/${credentialsModal.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Hello ${credentialsModal.name}, here are your KnockMedic Front Desk login credentials:\n\nPortal: http://localhost:5173\nLogin ID: ${credentialsModal.loginId}\nPassword: ${credentialsModal.plainPassword}\n\nPlease keep your credentials safe.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/20"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  const fullText = `KnockMedic Front Desk Credentials\nName: ${credentialsModal.name}\nLogin ID: ${credentialsModal.loginId}\nPassword: ${credentialsModal.plainPassword}\nPortal: http://localhost:5173`;
                  copyToClipboard(fullText, 'full');
                }}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center justify-center space-x-2 shadow-md shadow-slate-900/10"
              >
                <Copy className="w-4 h-4" />
                <span>{copiedField === 'full' ? 'Credentials Copied!' : 'Copy All Credentials'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── RESET PASSWORD CONFIRMATION MODAL ───────────────────────── */}
      {resetTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              onClick={() => setResetTarget(null)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">Reset Staff Password?</h2>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to generate a new password for <span className="font-bold text-slate-900">{resetTarget.name}</span> ({resetTarget.loginId})?
              </p>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              Their existing password will immediately become invalid. The new password will be displayed for you to copy and provide to the staff member.
            </p>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleResetPassword}
                disabled={resettingPassword}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2 shadow-md shadow-amber-600/20"
              >
                {resettingPassword ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span>Confirm & Generate</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
