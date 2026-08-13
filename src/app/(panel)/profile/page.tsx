'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { fetchApi } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { Select } from '@/components/ui/Select';
import {
  Building2, MapPin, Bed, Stethoscope,
  Save, Upload, FileText, Image as ImageIcon, Sparkles,
  Check, RefreshCw, Eye, TestTube, AlertTriangle,
  CheckCircle2, AlertCircle
} from 'lucide-react';

// Dynamic import for Leaflet map picker to avoid Next.js SSR window errors
const LocationMapPicker = dynamic(
  () => import('@/components/LocationMapPicker'),
  { ssr: false }
);

const MASTER_SPECIALTIES = [
  'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Oncology',
  'General Surgery', 'Gynecology & Obstetrics', 'Dermatology', 'Gastroenterology',
  'Urology', 'Nephrology', 'Pulmonology', 'Ophthalmology', 'ENT (Ear, Nose, Throat)',
  'Psychiatry', 'Radiology', 'Pathology', 'Anesthesiology', 'Emergency Medicine',
];

const MASTER_LAB_SERVICES = [
  'Routine Pathology & Blood Tests', 'Advanced Radiology & CT/MRI Imaging',
  'Clinical Biochemistry', 'Microbiology & Serology', 'ECG & Cardiac Diagnostics',
  'Ultrasound & Color Doppler', 'Blood Bank & Transfusion', 'Molecular & PCR Diagnostics',
];

const HOSPITAL_TYPES = [
  'Multispecialty', 'Super Specialty', 'General', 'Clinic', 'Nursing Home',
  'Maternity', 'Eye Care', 'Dental', 'Government', 'Trust', 'Other',
];

export default function HospitalProfileManagementPage() {
  const router = useRouter();
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'basic' | 'location' | 'capacity' | 'specialties' | 'media' | 'documents'>('basic');
  const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);
  const [expiryDates, setExpiryDates] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile Form State
  const [formData, setFormData] = useState({
    name: '',
    type: 'General',
    contactPerson: '',
    phone: '',
    alternatePhone: '',
    email: '',
    website: '',
    description: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    },
    location: {
      type: 'Point',
      coordinates: [77.209, 28.6139], // default [lng, lat]
    },
    bedCount: 0,
    icuBeds: 0,
    ambulanceCount: 0,
    emergencyAvailable: false,
    ambulanceAvailable: false,
    offersLabServices: false,
    labServices: [] as string[],
    timings: {
      is24x7: true,
      open: '09:00',
      close: '18:00',
    },
    specialties: [] as string[],
    facilities: [] as string[],
    logo: '',
    images: [] as string[],
    registrationNumber: '',
    documents: {
      registrationCertificate: '',
      pan: '',
      gst: '',
      clinicalEstablishmentLicense: '',
    },
  });

  const [geocoding, setGeocoding] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Load existing hospital profile
  const loadProfile = async () => {
    const res = await fetchApi('/hospitals/profile');
    if (res.success && res.data?.hospital) {
      const h = res.data.hospital;
      setHospital(h);
      setFormData({
        name: h.name || '',
        type: h.type || 'General',
        contactPerson: h.contactPerson || '',
        phone: h.phone || '',
        alternatePhone: h.alternatePhone || '',
        email: h.email || '',
        website: h.website || '',
        description: h.description || '',
        address: {
          line1: h.address?.line1 || '',
          line2: h.address?.line2 || '',
          city: h.address?.city || '',
          state: h.address?.state || '',
          pincode: h.address?.pincode || '',
        },
        location: {
          type: 'Point',
          coordinates: Array.isArray(h.location?.coordinates) && h.location.coordinates.length === 2
            ? h.location.coordinates
            : [77.209, 28.6139],
        },
        bedCount: h.bedCount ?? 0,
        icuBeds: h.icuBeds ?? 0,
        ambulanceCount: h.ambulanceCount ?? 0,
        emergencyAvailable: h.emergencyAvailable ?? false,
        ambulanceAvailable: h.ambulanceAvailable ?? false,
        offersLabServices: (h as any).offersLabServices ?? false,
        labServices: (h as any).labServices || [],
        timings: {
          is24x7: h.timings?.is24x7 ?? true,
          open: h.timings?.open || '09:00',
          close: h.timings?.close || '18:00',
        },
        specialties: h.specialties || [],
        facilities: h.facilities || [],
        logo: h.logo || '',
        images: h.images || [],
        registrationNumber: h.registrationNumber || '',
        documents: {
          registrationCertificate: h.documents?.registrationCertificate || '',
          pan: h.documents?.pan || '',
          gst: h.documents?.gst || '',
          clinicalEstablishmentLicense: h.documents?.clinicalEstablishmentLicense || '',
        },
      });
    } else if (!res.success) {
      setMessage({ type: 'error', text: res.message || 'Failed to load hospital profile.' });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProfile();
  }, []);

  // Save profile updates (Explicit or Auto-save)
  const saveProfile = async (dataToSave = formData, showExplicitToast = true) => {
    setSavingDraft(true);
    if (showExplicitToast) setMessage(null);

    try {
      const res = await fetchApi('/hospitals/profile', {
        method: 'PUT',
        body: JSON.stringify(dataToSave),
      });

      if (res.success && res.data?.hospital) {
        const updated = res.data.hospital;
        setHospital(updated);
        const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSavedTime(timeStr);

        if (showExplicitToast) {
          setMessage({
            type: 'success',
            text: res.message || `Facility settings saved successfully at ${timeStr}.`,
          });
          // Auto-clear success message after 5 seconds
          setTimeout(() => {
            setMessage((prev) => (prev?.type === 'success' ? null : prev));
          }, 5000);
        }
      } else {
        setMessage({
          type: 'error',
          text: res.message || 'Failed to save profile changes. Please review your input fields.',
        });
      }
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err.message || 'Network error saving facility settings.',
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleBlur = () => {
    saveProfile(formData, false);
  };

  const handleSpecialtyToggle = (spec: string) => {
    const updated = formData.specialties.includes(spec)
      ? formData.specialties.filter((s) => s !== spec)
      : [...formData.specialties, spec];

    const next = { ...formData, specialties: updated };
    setFormData(next);
    saveProfile(next, true);
  };

  const handleLabServiceToggle = (lab: string) => {
    const updated = formData.labServices.includes(lab)
      ? formData.labServices.filter((l) => l !== lab)
      : [...formData.labServices, lab];

    const next = { ...formData, labServices: updated };
    setFormData(next);
    saveProfile(next, true);
  };

  // OpenStreetMap Nominatim Geocoding
  const handleGeocodeAddress = async () => {
    const query = [
      formData.address.line1,
      formData.address.city,
      formData.address.state,
      formData.address.pincode,
    ].filter(Boolean).join(', ');

    if (!query.trim()) {
      setGeoError('Please enter street address, city, or pincode first.');
      return;
    }

    setGeocoding(true);
    setGeoError(null);

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
      const res = await fetch(url, { headers: { 'User-Agent': 'KnockMedic-HospitalPanel/1.0' } });
      const data = await res.json();

      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);

        const updated = {
          ...formData,
          location: { type: 'Point' as const, coordinates: [lon, lat] },
        };
        setFormData(updated);
        saveProfile(updated, true);
      } else {
        setGeoError('Address location not found. Try refining the street name or pincode.');
      }
    } catch {
      setGeoError('Geocoding service unavailable. You can adjust the pin manually.');
    } finally {
      setGeocoding(false);
    }
  };

  // Browser Geolocation
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeocoding(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        const updated = {
          ...formData,
          location: { type: 'Point' as const, coordinates: [lon, lat] },
        };
        setFormData(updated);

        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
          const res = await fetch(url, { headers: { 'User-Agent': 'KnockMedic-HospitalPanel/1.0' } });
          const data = await res.json();

          if (data && data.address) {
            updated.address = {
              ...updated.address,
              city: data.address.city || data.address.town || data.address.county || updated.address.city,
              state: data.address.state || updated.address.state,
              pincode: data.address.postcode || updated.address.pincode,
              line1: updated.address.line1 || data.address.road || '',
            };
            setFormData(updated);
          }
        } catch {
          // reverse lookup fallback
        } finally {
          setGeocoding(false);
          saveProfile(updated, true);
        }
      },
      (err) => {
        setGeocoding(false);
        setGeoError(`Location access error (${err.message}). Adjust map pin manually.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Upload Document Handler
  const handleDocumentUpload = async (docType: string, file: File) => {
    setUploadingDocType(docType);
    setMessage(null);

    try {
      const data = new FormData();
      data.append('file', file);
      data.append('docType', docType);
      if (expiryDates[docType]) {
        data.append('expiryDate', expiryDates[docType]);
      }

      const res = await fetchApi('/hospitals/profile/documents', {
        method: 'POST',
        body: data,
      });

      if (!res.success) {
        throw new Error(res.message || 'Document upload failed.');
      }

      if (res.data?.hospital) {
        setHospital(res.data.hospital);
        setFormData((prev) => ({
          ...prev,
          documents: res.data.hospital.documents || prev.documents,
        }));
        setMessage({
          type: 'success',
          text: hospital?.status === 'active'
            ? `${docType} uploaded and submitted for ops re-verification while facility remains live.`
            : `${docType} uploaded successfully.`,
        });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Upload failed' });
    } finally {
      setUploadingDocType(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] text-slate-800 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Hospital Profile...</p>
      </div>
    );
  }

  if (!hospital) return null;

  const hasPendingChanges = hospital.pendingChanges && hospital.pendingChanges.status === 'pending';

  // Shared Save Button Component for top bar and tab bottoms
  const SaveButton = ({ className = '' }: { className?: string }) => (
    <button
      type="button"
      onClick={() => saveProfile(formData, true)}
      disabled={savingDraft}
      className={`px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50 cursor-pointer ${className}`}
    >
      {savingDraft ? (
        <>
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>Saving Changes...</span>
        </>
      ) : (
        <>
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </>
      )}
    </button>
  );

  return (
    <>
      {/* Profile Scrollable Content Area */}
      <main className="p-6 sm:p-8 space-y-6 max-w-6xl w-full mx-auto">
        
        {/* Header Banner with Title, Status & Top Save Action */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{hospital.name || 'Hospital Profile'}</h1>
              <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                hospital.status === 'active'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
                Status: {hospital.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Reg #{hospital.registrationNumber || 'HOSP-PENDING'} • Manage clinical capacity, location geocoding, specialties, and legal verification documents.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            {lastSavedTime && (
              <span className="hidden sm:inline-flex items-center space-x-1.5 text-xs text-slate-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Saved at {lastSavedTime}</span>
              </span>
            )}
            <SaveButton />
          </div>
        </div>

        {/* Global Feedback Banner */}
        {message && (
          <div className={`p-4 rounded-2xl text-xs font-semibold border flex items-center justify-between ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}>
            <div className="flex items-center space-x-2">
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
            <button
              onClick={() => setMessage(null)}
              className="text-xs font-bold underline opacity-70 hover:opacity-100 ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {hasPendingChanges && (
          <div className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
            <span>Sensitive changes (legal documents or registration number) are under Ops review while facility remains live.</span>
          </div>
        )}

        {/* Section Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-200 overflow-x-auto pb-1">
          {[
            { id: 'basic', label: 'Basic Info', icon: Building2 },
            { id: 'location', label: 'Location & Address', icon: MapPin },
            { id: 'capacity', label: 'Capacity & Timings', icon: Bed },
            { id: 'specialties', label: 'Specialties & Lab', icon: Stethoscope },
            { id: 'media', label: 'Media & Photos', icon: ImageIcon },
            { id: 'documents', label: 'Legal Verification Docs', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-3 border-b-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ─── TAB 1: BASIC INFO ──────────────────────────────────────── */}
        {activeTab === 'basic' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Hospital Identity & Contact Details</h2>
                <p className="text-xs text-slate-500">Edit primary facility name, contact numbers, email, and description.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Hospital Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                  required
                />
              </div>

              <div>
                <Select
                  label="Facility Type"
                  value={formData.type}
                  onChange={(val) => {
                    const next = { ...formData, type: val };
                    setFormData(next);
                    saveProfile(next, true);
                  }}
                  options={HOSPITAL_TYPES}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Chief Administrator / Contact Person *
                </label>
                <input
                  type="text"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Registration Number</span>
                  {hasPendingChanges && hospital.pendingChanges?.registrationNumber && (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      Pending Ops Review
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="HOSP-REG-12345"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Primary Phone *
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Alternate Emergency Contact Phone
                </label>
                <input
                  type="text"
                  value={formData.alternatePhone}
                  onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="+91 98765 00000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Official Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="contact@hospital.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Official Website
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="https://www.hospital.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Hospital Description & Clinical Overview
              </label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                onBlur={handleBlur}
                placeholder="Provide an overview of hospital facilities, departments, and medical specialties..."
                className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <SaveButton />
            </div>
          </div>
        )}

        {/* ─── TAB 2: LOCATION & ADDRESS ───────────────────────────────── */}
        {activeTab === 'location' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Hospital Location & Map Coordinates</h2>
                <p className="text-xs text-slate-500">Geocoded GeoJSON Point coordinates used for patient distance search and ambulance routing.</p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleGeocodeAddress}
                  disabled={geocoding}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-indigo-600" />
                  <span>{geocoding ? 'Locating...' : 'Find on Map'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={geocoding}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-500" />
                  <span>Use My Location</span>
                </button>
              </div>
            </div>

            {geoError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                {geoError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Street Address (Line 1) *
                </label>
                <input
                  type="text"
                  value={formData.address.line1}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, line1: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="Plot No. / Road / Landmark"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  City *
                </label>
                <input
                  type="text"
                  value={formData.address.city}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, city: e.target.value } })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  State *
                </label>
                <input
                  type="text"
                  value={formData.address.state}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, state: e.target.value } })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Pincode *
                </label>
                <input
                  type="text"
                  value={formData.address.pincode}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, pincode: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="110001"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  GeoJSON Coordinates [Longitude, Latitude]
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={formData.location.coordinates[0]}
                    onChange={(e) => {
                      const lon = parseFloat(e.target.value) || 0;
                      const next = {
                        ...formData,
                        location: { type: 'Point' as const, coordinates: [lon, formData.location.coordinates[1]] },
                      };
                      setFormData(next);
                    }}
                    onBlur={handleBlur}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                    placeholder="Longitude"
                  />
                  <input
                    type="number"
                    step="any"
                    value={formData.location.coordinates[1]}
                    onChange={(e) => {
                      const lat = parseFloat(e.target.value) || 0;
                      const next = {
                        ...formData,
                        location: { type: 'Point' as const, coordinates: [formData.location.coordinates[0], lat] },
                      };
                      setFormData(next);
                    }}
                    onBlur={handleBlur}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                    placeholder="Latitude"
                  />
                </div>
              </div>
            </div>

            {/* Leaflet Interactive Map Picker */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Interactive Map Pin Drag &amp; Drop
              </label>
              <div className="h-72 rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative">
                <LocationMapPicker
                  longitude={formData.location.coordinates[0]}
                  latitude={formData.location.coordinates[1]}
                  onLocationChange={(lat, lng) => {
                    const next = {
                      ...formData,
                      location: { type: 'Point' as const, coordinates: [lng, lat] },
                    };
                    setFormData(next);
                    saveProfile(next, false);
                  }}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <SaveButton />
            </div>
          </div>
        )}

        {/* ─── TAB 3: CAPACITY & TIMINGS ───────────────────────────────── */}
        {activeTab === 'capacity' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">Bed Counts, Fleet &amp; Emergency Telemetry</h2>
              <p className="text-xs text-slate-500">Configure total beds, ICU capacity, ambulance fleet, and operating hours.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Total Inpatient Bed Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.bedCount}
                  onChange={(e) => setFormData({ ...formData, bedCount: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  ICU &amp; Critical Bed Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.icuBeds}
                  onChange={(e) => setFormData({ ...formData, icuBeds: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Ambulance Fleet Count
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.ambulanceCount}
                  onChange={(e) => setFormData({ ...formData, ambulanceCount: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
              <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-bold text-slate-900 text-xs">24/7 Trauma Emergency Unit</p>
                  <p className="text-[11px] text-slate-500">Flag hospital as ready for emergency SOS broadcasts</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.emergencyAvailable}
                  onChange={(e) => {
                    const next = { ...formData, emergencyAvailable: e.target.checked };
                    setFormData(next);
                    saveProfile(next, true);
                  }}
                  className="w-5 h-5 accent-indigo-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-bold text-slate-900 text-xs">Active Ambulance Dispatch</p>
                  <p className="text-[11px] text-slate-500">Enable GPS dispatch for incoming emergency calls</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.ambulanceAvailable}
                  onChange={(e) => {
                    const next = { ...formData, ambulanceAvailable: e.target.checked };
                    setFormData(next);
                    saveProfile(next, true);
                  }}
                  className="w-5 h-5 accent-indigo-600 rounded"
                />
              </label>
            </div>

            {/* Operating Timings */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Operating Schedule</h3>

              <label className="flex items-center space-x-3 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.timings.is24x7}
                  onChange={(e) => {
                    const next = { ...formData, timings: { ...formData.timings, is24x7: e.target.checked } };
                    setFormData(next);
                    saveProfile(next, true);
                  }}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
                <span>Hospital Operates 24 Hours / 7 Days</span>
              </label>

              {!formData.timings.is24x7 && (
                <div className="grid grid-cols-2 gap-4 max-w-md">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Opening Time</label>
                    <input
                      type="time"
                      value={formData.timings.open}
                      onChange={(e) => setFormData({ ...formData, timings: { ...formData.timings, open: e.target.value } })}
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Closing Time</label>
                    <input
                      type="time"
                      value={formData.timings.close}
                      onChange={(e) => setFormData({ ...formData, timings: { ...formData.timings, close: e.target.value } })}
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <SaveButton />
            </div>
          </div>
        )}

        {/* ─── TAB 4: SPECIALTIES & LAB SERVICES ─────────────────────── */}
        {activeTab === 'specialties' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-8">
            {/* Medical Specialties */}
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Medical Specialties Offered</h2>
                <p className="text-xs text-slate-500">Select all clinical departments active at this hospital facility.</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {MASTER_SPECIALTIES.map((spec) => {
                  const isSelected = formData.specialties.includes(spec);
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => handleSpecialtyToggle(spec)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{spec}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional Lab Services Section */}
            <div className="space-y-5 pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-xl bg-indigo-600 text-white">
                    <TestTube className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-xs">In-House Diagnostic Lab Services</p>
                    <p className="text-[11px] text-slate-500">Does this hospital operate an integrated diagnostic lab on-premises?</p>
                  </div>
                </div>

                <input
                  type="checkbox"
                  checked={formData.offersLabServices}
                  onChange={(e) => {
                    const next = { ...formData, offersLabServices: e.target.checked };
                    setFormData(next);
                    saveProfile(next, true);
                  }}
                  className="w-5 h-5 accent-indigo-600 rounded"
                />
              </div>

              {formData.offersLabServices && (
                <div className="space-y-4 pl-4 border-l-2 border-indigo-600">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Available Lab Diagnostics Catalog
                  </h3>

                  <div className="flex flex-wrap gap-2.5">
                    {MASTER_LAB_SERVICES.map((lab) => {
                      const isSelected = formData.labServices.includes(lab);
                      return (
                        <button
                          key={lab}
                          type="button"
                          onClick={() => handleLabServiceToggle(lab)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <span>{lab}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <SaveButton />
            </div>
          </div>
        )}

        {/* ─── TAB 5: MEDIA & PHOTOS ───────────────────────────────────── */}
        {activeTab === 'media' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">Hospital Logo &amp; Facility Gallery</h2>
              <p className="text-xs text-slate-500">Add official hospital brand logo URL to display on the patient portal and search listings.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Hospital Brand Logo Image URL
                </label>
                <input
                  type="url"
                  value={formData.logo}
                  onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              {formData.logo && (
                <div className="flex items-center space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <img src={formData.logo} alt="Logo preview" className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-white" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Logo Active</p>
                    <p className="text-[11px] text-slate-500">Displays on search cards and patient app.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <SaveButton />
            </div>
          </div>
        )}

        {/* ─── TAB 6: LEGAL VERIFICATION DOCUMENTS ─────────────────────── */}
        {activeTab === 'documents' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">Legal Verification Documents &amp; Accreditation</h2>
              <p className="text-xs text-slate-500">Upload PDF, JPG, or PNG establishment records. Re-uploading sensitive documents triggers ops review while facility remains active.</p>
            </div>

            {hasPendingChanges && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <div className="flex items-center space-x-2 font-bold text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Sensitive Documents Under Ops Review</span>
                </div>
                <p className="text-slate-700">Your updated documents are being verified by KnockMedic Ops. Previous verified documents remain live in the meantime.</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { key: 'registrationCertificate', label: 'Hospital Registration Certificate' },
                { key: 'pan', label: 'Hospital PAN Card' },
                { key: 'gst', label: 'GST Identification Certificate' },
                { key: 'clinicalEstablishmentLicense', label: 'Clinical Establishment License' },
              ].map((doc) => {
                const currentUrl = (formData.documents as any)[doc.key];
                const isPending = hasPendingChanges && (hospital.pendingChanges?.documents as any)?.[doc.key];
                const isUploading = uploadingDocType === doc.key;

                return (
                  <div key={doc.key} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-bold text-slate-900 text-xs">{doc.label}</h3>
                        {isPending ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Ops Review Pending
                          </span>
                        ) : currentUrl ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Verified
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                            Not Uploaded
                          </span>
                        )}
                      </div>

                      {currentUrl && (
                        <div className="flex items-center space-x-2 text-xs">
                          <a
                            href={currentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 font-bold hover:underline inline-flex items-center space-x-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Document</span>
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-200">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Expiry Date (Optional)</label>
                        <input
                          type="date"
                          value={expiryDates[doc.key] || ''}
                          onChange={(e) => setExpiryDates({ ...expiryDates, [doc.key]: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900"
                        />
                      </div>

                      <label className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition">
                        {isUploading ? (
                          <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4 text-slate-500" />
                        )}
                        <span>{isUploading ? 'Uploading...' : currentUrl ? 'Re-upload Document' : 'Upload File'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleDocumentUpload(doc.key, file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </main>
    </>
  );
}
