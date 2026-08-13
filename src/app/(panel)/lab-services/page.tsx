'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { Select } from '@/components/ui/Select';
import {
  FlaskConical, CheckCircle2, Clock, X, Search, Filter,
  Plus, Edit3, Trash2, ArrowLeft, RefreshCw, Power, Building2,
  AlertCircle, DollarSign, Tag, Check, ShieldAlert
} from 'lucide-react';

interface LabTest {
  _id: string;
  name: string;
  category: string;
  price: number;
  turnaroundTime: string;
  fastingRequired: boolean;
  isActive: boolean;
  createdAt?: string;
}

const DEFAULT_CATEGORIES = [
  'Blood', 'Urine', 'Imaging', 'Cardiology', 'Diabetes', 'Thyroid',
  'Liver', 'Kidney', 'Full Body Checkup', 'COVID-19', 'Vitamin', 'Hormone', 'Other',
];

export default function HospitalLabServicesPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [labTestCatalog, setLabTestCatalog] = useState<LabTest[]>([]);
  const [offersLabServices, setOffersLabServices] = useState<boolean>(false);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);

  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingTest, setEditingTest] = useState<LabTest | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Blood',
    price: 500,
    turnaroundTime: '24 hours',
    fastingRequired: false,
  });

  const loadData = async () => {
    setInitialLoading(true);
    const [meRes, labRes] = await Promise.all([
      fetchApi('/hospitals/me'),
      fetchApi('/hospitals/lab-services'),
    ]);

    if (meRes.success && meRes.data?.hospital) {
      setHospital(meRes.data.hospital);
    }
    if (labRes.success && labRes.data) {
      setOffersLabServices(labRes.data.offersLabServices ?? false);
      setLabTestCatalog(labRes.data.labTestCatalog || []);
      if (labRes.data.categories?.length) {
        setCategories(labRes.data.categories);
      }
    }
    setInitialLoading(false);
  };

  const refreshData = async () => {
    setIsRefreshing(true);
    const labRes = await fetchApi('/hospitals/lab-services');
    if (labRes.success && labRes.data) {
      setOffersLabServices(labRes.data.offersLabServices ?? false);
      setLabTestCatalog(labRes.data.labTestCatalog || []);
    }
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Modal for Create or Edit
  const handleOpenModal = (test?: LabTest) => {
    if (test) {
      setEditingTest(test);
      setFormData({
        name: test.name,
        category: test.category || 'Blood',
        price: test.price || 0,
        turnaroundTime: test.turnaroundTime || '24 hours',
        fastingRequired: test.fastingRequired || false,
      });
    } else {
      setEditingTest(null);
      setFormData({
        name: '',
        category: 'Blood',
        price: 500,
        turnaroundTime: '24 hours',
        fastingRequired: false,
      });
    }
    setShowModal(true);
  };

  // Submit Add or Edit Test
  const handleSubmitTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.price < 0) {
      alert('Please enter a valid test name and non-negative price.');
      return;
    }

    setActionLoading('submit');
    try {
      if (editingTest) {
        // PATCH
        const res = await fetchApi(`/hospitals/lab-services/${editingTest._id}`, {
          method: 'PATCH',
          body: JSON.stringify(formData),
        });

        if (res.success && res.data?.catalog) {
          setLabTestCatalog(res.data.catalog);
          setOffersLabServices(true);
          setShowModal(false);
        }
      } else {
        // POST
        const res = await fetchApi('/hospitals/lab-services', {
          method: 'POST',
          body: JSON.stringify(formData),
        });

        if (res.success && res.data?.catalog) {
          setLabTestCatalog(res.data.catalog);
          setOffersLabServices(true);
          setShowModal(false);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save diagnostic test');
    } finally {
      setActionLoading(null);
    }
  };

  // Toggle Active/Inactive Status
  const handleToggleActive = async (test: LabTest) => {
    setActionLoading(test._id);
    try {
      const nextState = !test.isActive;
      const res = await fetchApi(`/hospitals/lab-services/${test._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextState }),
      });

      if (res.success && res.data?.catalog) {
        setLabTestCatalog(res.data.catalog);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to toggle test active status');
    } finally {
      setActionLoading(null);
    }
  };

  // Delete Test Item
  const handleDeleteTest = async (testId: string) => {
    if (!confirm('Are you sure you want to remove this test from your catalog?')) return;
    setActionLoading(testId);

    try {
      const res = await fetchApi(`/hospitals/lab-services/${testId}`, {
        method: 'DELETE',
      });

      if (res.success && res.data?.catalog) {
        setLabTestCatalog(res.data.catalog);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete test item');
    } finally {
      setActionLoading(null);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Diagnostic Lab Catalog...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const adminName = hospital.contactPerson || hospital.name || 'Hospital Admin';

  // CONDITIONAL MODULE GUARD: If facility does NOT offer lab services
  if (!offersLabServices && labTestCatalog.length === 0) {
    return (
      <>
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/60 px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-4 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="flex items-center space-x-1.5 text-slate-500 hover:text-indigo-600 font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-slate-700">Lab Diagnostic Catalog (PRD Section 7.7)</span>
          </div>
        </header>

        <main className="p-8 max-w-4xl mx-auto my-12 text-center">
          <div className="bg-white rounded-3xl p-12 border border-slate-200 shadow-xs space-y-6">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <FlaskConical className="w-8 h-8" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="text-2xl font-extrabold text-slate-900">No Lab Services Enabled</h2>
              <p className="text-xs text-slate-500 font-medium">
                Your facility profile currently has <strong>Offers Lab Services</strong> turned off. Enable lab services under Facility Settings to manage test catalog, pricing, and turnaround times.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => router.push('/profile')}
                className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition inline-flex items-center space-x-2 shadow-md shadow-indigo-600/20"
              >
                <Building2 className="w-4 h-4" />
                <span>Enable Lab Services in Settings</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenModal()}
                className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition inline-flex items-center space-x-2 border border-slate-200"
              >
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Add First Diagnostic Test</span>
              </button>
            </div>
          </div>
        </main>
      </>
    );
  }

  // Filtered catalog
  const filteredCatalog = labTestCatalog.filter((t) => {
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const totalTests = labTestCatalog.length;
  const activeTests = labTestCatalog.filter((t) => t.isActive).length;
  const avgPrice = totalTests > 0 ? Math.round(labTestCatalog.reduce((sum, t) => sum + (t.price || 0), 0) / totalTests) : 0;
  const categoriesCount = new Set(labTestCatalog.map((t) => t.category)).size;

  return (
    <>
      {/* Main Content */}
      <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
        
        {/* Banner Header */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Lab Diagnostic Test Catalog</h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage diagnostic tests, pricing, fasting instructions, and report turnaround times for {hospital.name}.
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
              <span>Refresh Catalog</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Diagnostic Test</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{totalTests}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Offered Tests</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{activeTests}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Catalog Tests</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">₹{avgPrice}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Average Test Price</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center space-x-4">
            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{categoriesCount}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categories Covered</p>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search diagnostic test name..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 transition"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                categoryFilter === 'all' ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({totalTests})
            </button>
            {categories.map((cat) => {
              const count = labTestCatalog.filter((t) => t.category === cat).length;
              if (count === 0 && categoryFilter !== cat) return null;
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    categoryFilter === cat ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Catalog Table / Grid */}
        {filteredCatalog.length === 0 ? (
          <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
            <FlaskConical className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No diagnostic tests match current filters</p>
            <p className="text-xs text-slate-400">Click "Add New Diagnostic Test" to expand your lab catalog.</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    <th className="py-4 px-6">Diagnostic Test Name</th>
                    <th className="py-4 px-6">Category</th>
                    <th className="py-4 px-6">Pricing</th>
                    <th className="py-4 px-6">Turnaround & Fasting</th>
                    <th className="py-4 px-6 text-center">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCatalog.map((test) => (
                    <tr key={test._id} className="hover:bg-slate-50/50 transition">
                      
                      {/* Name */}
                      <td className="py-4 px-6">
                        <p className="font-extrabold text-slate-900">{test.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ID: {test._id.slice(-6)}</p>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6">
                        <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold text-[10px] uppercase">
                          {test.category || 'Other'}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-6">
                        <span className="font-black text-slate-900 text-sm">₹{test.price}</span>
                      </td>

                      {/* Turnaround & Fasting */}
                      <td className="py-4 px-6 space-y-1">
                        <p className="flex items-center space-x-1 text-slate-600 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Report in {test.turnaroundTime || '24 hours'}</span>
                        </p>
                        {test.fastingRequired ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">
                            Fasting Required
                          </span>
                        ) : (
                          <span className="inline-block text-[10px] text-slate-400">
                            No Fasting Required
                          </span>
                        )}
                      </td>

                      {/* Status Toggle */}
                      <td className="py-4 px-6 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(test)}
                          disabled={actionLoading === test._id}
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition ${
                            test.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {test.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(test)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTest(test._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* ─── ADD / EDIT TEST MODAL ────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 relative border border-slate-200">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-slate-900">
                {editingTest ? 'Edit Diagnostic Test' : 'Add Diagnostic Test'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Set test parameters, pricing, and report delivery time.
              </p>
            </div>

            <form onSubmit={handleSubmitTest} className="space-y-4">
              
              {/* Test Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Diagnostic Test Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Complete Blood Count (CBC)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-600"
                />
              </div>

              {/* Category Dropdown */}
              <div className="space-y-1">
                <Select
                  label="Master Category"
                  value={formData.category}
                  onChange={(val) => setFormData({ ...formData, category: val })}
                  options={categories}
                  searchable={categories.length > 6}
                  required
                />
              </div>

              {/* Price & Turnaround Time */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Turnaround Time</label>
                  <input
                    type="text"
                    value={formData.turnaroundTime}
                    onChange={(e) => setFormData({ ...formData, turnaroundTime: e.target.value })}
                    placeholder="e.g. 12 hours, 24 hours"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* Fasting Checkbox */}
              <label className="flex items-center space-x-2.5 pt-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.fastingRequired}
                  onChange={(e) => setFormData({ ...formData, fastingRequired: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
                />
                <span className="text-xs font-bold text-slate-700">Requires 8-12 Hours Overnight Fasting</span>
              </label>

              {/* Form Buttons */}
              <div className="pt-4 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === 'submit'}
                  className="w-1/2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-md shadow-indigo-600/20 disabled:opacity-50"
                >
                  {actionLoading === 'submit' ? 'Saving...' : editingTest ? 'Update Test' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
