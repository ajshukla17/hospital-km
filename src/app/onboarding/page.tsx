'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { fetchApi, uploadFileApi } from '@/lib/api';
import LocationMapPicker from '@/components/LocationMapPicker';
import { Select } from '@/components/ui/Select';
import {
  Building2,
  MapPin,
  Bed,
  Stethoscope,
  FileText,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Upload,
  Trash2,
  ExternalLink,
  Loader2,
  Search,
  Navigation,
  Save,
  Send,
  Lock,
  FileCheck2,
  Phone,
  Mail,
  Globe,
  Clock,
  Sparkles,
  Info,
  X,
  FileSpreadsheet,
  Check,
  RotateCcw,
} from 'lucide-react';

const HOSPITAL_TYPES = [
  'Multispecialty',
  'Super Specialty',
  'General',
  'Clinic',
  'Nursing Home',
  'Maternity',
  'Eye Care',
  'Dental',
  'Government',
  'Trust',
  'Other',
];

const SPECIALTIES_LIST = [
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology & Obstetrics',
  'General Surgery',
  'Emergency Medicine',
  'Nephrology',
  'Oncology',
  'Gastroenterology',
  'Pulmonology',
  'Dermatology',
  'Urology',
  'ENT',
  'Ophthalmology',
  'Psychiatry',
  'Radiology',
  'Anesthesiology',
];

const FACILITY_OPTIONS = [
  'ICU / Critical Care Unit',
  '24x7 Emergency Trauma Wing',
  'In-house Blood Bank',
  '24x7 Pharmacy',
  'Diagnostic Radiology & MRI',
  'Neonatal ICU (NICU)',
  'Dialysis Center',
  'Operation Theatres (Modular)',
  'Ambulance Fleet Active',
  'Cafeteria / Canteen',
];

interface DocumentConfig {
  key: string;
  label: string;
  sublabel: string;
  required: boolean;
}

const REQUIRED_DOCUMENTS: DocumentConfig[] = [
  {
    key: 'registrationCertificate',
    label: 'Hospital Registration Certificate',
    sublabel: 'State Health Authority / Directorate of Health Services Certificate',
    required: true,
  },
  {
    key: 'pan',
    label: 'Institution / Trust PAN Card',
    sublabel: 'Official Income Tax Department PAN of Facility or Operating Entity',
    required: true,
  },
  {
    key: 'clinicalEstablishmentLicense',
    label: 'Clinical Establishment License',
    sublabel: 'Valid Clinical Establishment Act (CEA) License or Municipal NOC',
    required: true,
  },
  {
    key: 'gst',
    label: 'GST Identification Certificate',
    sublabel: 'GSTIN Registration Certificate (optional for exempted facilities)',
    required: false,
  },
];

// ─── Document Upload Card Component ─────────────────────────────────────────
interface HospitalDocumentCardProps {
  config: DocumentConfig;
  currentUrl?: string | null;
  onUploadSuccess: (url: string) => void;
  onRemoveSuccess: () => void;
}

function HospitalDocumentCard({
  config,
  currentUrl,
  onUploadSuccess,
  onRemoveSuccess,
}: HospitalDocumentCardProps) {
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploaded = Boolean(currentUrl && typeof currentUrl === 'string' && currentUrl.trim().length > 0);

  const processFile = async (file: File) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10MB limit. Please upload a smaller file.');
      return;
    }

    const allowedMime = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ];
    if (!allowedMime.includes(file.type)) {
      setError('Invalid file format. Please upload PDF, JPG, PNG, or WEBP.');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const res = await uploadFileApi('/hospitals/onboarding/documents', file, config.key);
      if (res.success && res.data?.url) {
        onUploadSuccess(res.data.url);
      } else {
        setError(res.message || 'Upload failed. Please check network or file size.');
      }
    } catch (e: any) {
      setError(e.message || 'Error uploading document.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // reset input so the same file can be chosen again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleRemove = async () => {
    if (!confirm(`Are you sure you want to remove ${config.label}?`)) return;
    setRemoving(true);
    setError(null);

    try {
      const res = await fetchApi(`/hospitals/onboarding/documents/${config.key}`, {
        method: 'DELETE',
      });
      if (res.success) {
        onRemoveSuccess();
      } else {
        setError(res.message || 'Failed to remove document.');
      }
    } catch (e: any) {
      setError(e.message || 'Network error removing document.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className={`relative rounded-2xl p-5 transition-all duration-200 border ${
        isUploaded
          ? 'bg-emerald-50/40 border-emerald-200/90 shadow-xs'
          : isDragOver
          ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
          : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-xs'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-slate-900 truncate">
              {config.label}
            </h4>
            {config.required ? (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                Required
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                Optional
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
            {config.sublabel}
          </p>
        </div>

        {/* Status Badge */}
        {isUploaded ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-full shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Uploaded</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full shrink-0">
            <span>Not uploaded</span>
          </span>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="p-0.5 text-rose-500 hover:text-rose-700">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* State View: Uploaded vs Dropzone */}
      {isUploaded ? (
        <div className="mt-3 p-3.5 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">
                {config.label}.pdf
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 font-medium">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>Encrypted & Verified</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={currentUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition"
            >
              <span>View</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={handleRemove}
              disabled={removing}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition disabled:opacity-50"
            >
              {removing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <label
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer w-full py-4 px-4 rounded-xl border border-dashed transition-all flex flex-col items-center justify-center text-center gap-1.5 ${
              uploading
                ? 'bg-emerald-50/60 border-emerald-300'
                : 'bg-slate-50/70 hover:bg-emerald-50/30 border-slate-300 hover:border-emerald-400'
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" />
                <span className="text-xs font-bold text-emerald-700">
                  Uploading &amp; encrypting document...
                </span>
                <span className="text-[11px] text-slate-500">
                  Saving securely to KnockMedic compliance storage
                </span>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 shadow-2xs">
                  <Upload className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xs font-bold text-slate-700">
                  Click to browse <span className="font-normal text-slate-500">or drag &amp; drop file here</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  PDF, JPG, PNG or WEBP (Max 10MB)
                </div>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf, image/jpeg, image/jpg, image/png, image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      )}
    </div>
  );
}

// ─── MAIN ONBOARDING APPLICATION PAGE ─────────────────────────────────────────
export default function OnboardingPage() {
  const router = useRouter();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    type: 'Multispecialty',
    contactPerson: '',
    phone: '',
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
      coordinates: [72.8777, 19.0760], // [lng, lat]
    },

    bedCount: 50,
    icuBeds: 10,
    ambulanceCount: 2,
    emergencyAvailable: true,
    ambulanceAvailable: true,

    timings: {
      is24x7: true,
      open: '00:00',
      close: '23:59',
    },

    specialties: ['Cardiology', 'Emergency Medicine', 'General Surgery', 'Pediatrics'],
    facilities: ['ICU / Critical Care Unit', '24x7 Emergency Trauma Wing', '24x7 Pharmacy', 'Diagnostic Radiology & MRI'],

    documents: {
      registrationCertificate: null as string | null,
      pan: null as string | null,
      gst: null as string | null,
      clinicalEstablishmentLicense: null as string | null,
    },
    registrationNumber: '',
  });

  const [initialLoading, setInitialLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'identity' | 'location' | 'capacity' | 'specialties' | 'documents'>('all');

  const [geocoding, setGeocoding] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // ── Calculation of completion progress ──
  const completionStats = useMemo(() => {
    let totalChecks = 0;
    let passedChecks = 0;

    // 1. Identity
    totalChecks += 4;
    if (formData.name.trim()) passedChecks++;
    if (formData.contactPerson.trim()) passedChecks++;
    if (formData.phone.trim()) passedChecks++;
    if (formData.email.trim()) passedChecks++;

    // 2. Location
    totalChecks += 4;
    if (formData.address.line1.trim()) passedChecks++;
    if (formData.address.city.trim()) passedChecks++;
    if (formData.address.state.trim()) passedChecks++;
    if (formData.address.pincode.trim()) passedChecks++;

    // 3. Specialties
    totalChecks += 1;
    if (formData.specialties.length > 0) passedChecks++;

    // 4. Required Documents
    totalChecks += 3;
    if (formData.documents.registrationCertificate) passedChecks++;
    if (formData.documents.pan) passedChecks++;
    if (formData.documents.clinicalEstablishmentLicense) passedChecks++;

    const percent = Math.round((passedChecks / totalChecks) * 100);
    return { percent, passedChecks, totalChecks };
  }, [formData]);

  // ── Load Current Hospital Draft from Backend ──
  useEffect(() => {
    async function loadCurrentDraft() {
      try {
        const res = await fetchApi('/hospitals/me');
        if (res.success && res.data?.hospital) {
          const h = res.data.hospital;
          setFormData((prev) => ({
            ...prev,
            name: h.name || prev.name,
            type: h.type || prev.type,
            contactPerson: h.contactPerson || prev.contactPerson,
            phone: h.phone || prev.phone,
            email: h.email || prev.email,
            website: h.website || prev.website,
            description: h.description || prev.description,
            address: {
              line1: h.address?.line1 || prev.address.line1,
              line2: h.address?.line2 || prev.address.line2,
              city: h.address?.city || prev.address.city,
              state: h.address?.state || prev.address.state,
              pincode: h.address?.pincode || prev.address.pincode,
            },
            location: {
              type: 'Point',
              coordinates: Array.isArray(h.location?.coordinates) && h.location.coordinates.length === 2
                ? h.location.coordinates
                : prev.location.coordinates,
            },
            bedCount: h.bedCount ?? prev.bedCount,
            icuBeds: h.icuBeds ?? prev.icuBeds,
            ambulanceCount: h.ambulanceCount ?? prev.ambulanceCount,
            emergencyAvailable: h.emergencyAvailable ?? prev.emergencyAvailable,
            ambulanceAvailable: h.ambulanceAvailable ?? prev.ambulanceAvailable,
            timings: {
              is24x7: h.timings?.is24x7 ?? prev.timings.is24x7,
              open: h.timings?.open || prev.timings.open,
              close: h.timings?.close || prev.timings.close,
            },
            specialties: Array.isArray(h.specialties) && h.specialties.length ? h.specialties : prev.specialties,
            facilities: Array.isArray(h.facilities) && h.facilities.length ? h.facilities : prev.facilities,
            documents: {
              registrationCertificate: h.documents?.registrationCertificate || null,
              pan: h.documents?.pan || null,
              gst: h.documents?.gst || null,
              clinicalEstablishmentLicense: h.documents?.clinicalEstablishmentLicense || null,
            },
            registrationNumber: h.registrationNumber || '',
          }));

          if (h.rejectionReason) {
            setRejectionReason(h.rejectionReason);
          }
        }
      } catch (err: any) {
        console.warn('Failed to load onboarding draft:', err.message);
      } finally {
        setInitialLoading(false);
      }
    }
    loadCurrentDraft();
  }, []);

  // ── Auto-save Draft ──
  const autoSaveDraft = async (updatedData = formData) => {
    setSavingDraft(true);
    try {
      const res = await fetchApi('/hospitals/onboarding/draft', {
        method: 'PATCH',
        body: JSON.stringify(updatedData),
      });
      if (res.success) {
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } catch {
      // silent fail on draft auto-save
    } finally {
      setSavingDraft(false);
    }
  };

  const handleBlur = () => {
    autoSaveDraft();
  };

  // ── OpenStreetMap Forward Geocoding ──
  const handleFindOnMap = async () => {
    const query = [
      formData.address.line1,
      formData.address.city,
      formData.address.state,
      formData.address.pincode,
      'India',
    ]
      .filter(Boolean)
      .join(', ');

    if (!query.trim()) {
      setGeoError('Please enter Street Address, City, or Pincode first.');
      return;
    }

    setGeocoding(true);
    setGeoError(null);

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
        {
          headers: {
            'User-Agent': 'KnockMedic-HospitalPanel/1.0 (contact@knockmedic.com)',
          },
        }
      );
      const data = await res.json();

      if (data && data.length > 0) {
        const lng = parseFloat(data[0].lon);
        const lat = parseFloat(data[0].lat);
        const updated = {
          ...formData,
          location: { type: 'Point', coordinates: [lng, lat] },
        };
        setFormData(updated);
        autoSaveDraft(updated);
      } else {
        setGeoError('Address coordinates not resolved automatically. You may adjust the map pin directly.');
      }
    } catch {
      setGeoError('Geocoding search failed. Please adjust map pin manually.');
    } finally {
      setGeocoding(false);
    }
  };

  // ── Browser Geolocation ──
  const handleUseCurrentLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeocoding(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        let updated = {
          ...formData,
          location: { type: 'Point', coordinates: [lng, lat] },
        };
        setFormData(updated);

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
            {
              headers: {
                'User-Agent': 'KnockMedic-HospitalPanel/1.0 (contact@knockmedic.com)',
              },
            }
          );
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            updated = {
              ...updated,
              address: {
                line1: updated.address.line1 || [addr.road, addr.suburb].filter(Boolean).join(', ') || addr.display_name?.slice(0, 80) || '',
                line2: updated.address.line2 || '',
                city: addr.city || addr.town || addr.village || addr.county || updated.address.city,
                state: addr.state || updated.address.state,
                pincode: addr.postcode || updated.address.pincode,
              },
            };
            setFormData(updated);
          }
        } catch {
          // Keep coordinates even if reverse lookup fails
        } finally {
          setGeocoding(false);
          autoSaveDraft(updated);
        }
      },
      (err) => {
        setGeocoding(false);
        setGeoError(`Location access error (${err.message}). You can adjust map pin manually.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSpecialtyToggle = (spec: string) => {
    const updated = formData.specialties.includes(spec)
      ? formData.specialties.filter((s) => s !== spec)
      : [...formData.specialties, spec];

    const next = { ...formData, specialties: updated };
    setFormData(next);
    autoSaveDraft(next);
  };

  const handleFacilityToggle = (fac: string) => {
    const updated = formData.facilities.includes(fac)
      ? formData.facilities.filter((f) => f !== fac)
      : [...formData.facilities, fac];

    const next = { ...formData, facilities: updated };
    setFormData(next);
    autoSaveDraft(next);
  };

  // ── Form Submission with Strict Compliance Validation ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate Required Legal Documents
    const missingDocs: string[] = [];
    if (!formData.documents.registrationCertificate) missingDocs.push('Hospital Registration Certificate');
    if (!formData.documents.pan) missingDocs.push('Institution / Trust PAN Card');
    if (!formData.documents.clinicalEstablishmentLicense) missingDocs.push('Clinical Establishment License');

    if (missingDocs.length > 0) {
      setError(
        `Legal verification requires all mandatory documents. Please upload: ${missingDocs.join(', ')}.`
      );
      // Auto-scroll to documents section
      const docEl = document.getElementById('documents-section');
      if (docEl) docEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (!formData.specialties.length) {
      setError('Please select at least one Medical Specialty offered by your hospital.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetchApi('/hospitals/onboarding', {
        method: 'POST',
        body: JSON.stringify(formData),
      });

      if (!res.success) {
        setError(res.message || 'Onboarding submission failed. Please check all required fields.');
        setSubmitting(false);
        return;
      }

      // On successful submission redirect to verification status screen
      router.replace('/status');
    } catch (err: any) {
      setError(err.message || 'Network error submitting onboarding profile.');
      setSubmitting(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading Hospital Onboarding Profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans pb-24 selection:bg-emerald-500/20">
      {/* ── Top Fixed Progress Deck ── */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Brand & Verification Badge */}
          <div className="flex items-center gap-3">
            <Image
              src="/knockmedic_logo.jpg"
              alt="KnockMedic"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl object-contain border border-slate-200/90 shadow-xs"
              priority
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Hospital Compliance &amp; Verification
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3 text-emerald-700" />
                  <span>Tier-1 Partner</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Official accreditation portal for KnockMedic 24x7 Healthcare Network
              </p>
            </div>
          </div>

          {/* Progress & Live Save Status */}
          <div className="flex items-center gap-4 self-end sm:self-auto">
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs font-extrabold text-slate-900">
                  {completionStats.percent}% Completed
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  {completionStats.passedChecks} of {completionStats.totalChecks} verified
                </div>
              </div>
              <div className="w-24 sm:w-32 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70 p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-600 rounded-full transition-all duration-500"
                  style={{ width: `${completionStats.percent}%` }}
                />
              </div>
            </div>

            {/* Auto-save Pill */}
            <div className="text-xs">
              {savingDraft ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </span>
              ) : lastSavedTime ? (
                <span className="inline-flex items-center gap-1 text-slate-500 bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/70 text-[11px] font-medium">
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Saved {lastSavedTime}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Container ── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Rejection / Operations Review Banner */}
        {rejectionReason && (
          <div className="p-5 rounded-2xl bg-amber-50/90 border border-amber-300 text-amber-900 flex items-start gap-3.5 shadow-xs">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Operations Compliance Review Notes:
              </h3>
              <p className="mt-1 text-xs text-amber-800 leading-relaxed font-medium">
                {rejectionReason}
              </p>
              <p className="mt-2 text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                Please update the indicated items below and resubmit for verification.
              </p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 1: HOSPITAL IDENTITY & CONTACT CREDENTIALS
             ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    1. Hospital Identity &amp; Administrative Contact
                  </h2>
                  <p className="text-xs text-slate-500">
                    Legal institution name, regulatory type, and primary executive contact
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest hidden sm:inline">
                STEP 01
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Registered Hospital / Facility Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="e.g. Apollo Super Specialty Hospital & Research Institute"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-semibold focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <Select
                  label="Hospital Category / Type"
                  value={formData.type}
                  onChange={(val) => {
                    const next = { ...formData, type: val };
                    setFormData(next);
                    autoSaveDraft(next);
                  }}
                  options={HOSPITAL_TYPES}
                  variant="light"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  State Health Registration / Licence No.
                </label>
                <input
                  type="text"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="e.g. KA-DHS-2024-9981"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Designated Administrator / Medical Director <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="e.g. Dr. Rajesh Sharma, MD"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Emergency Desk / Official Phone <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    onBlur={handleBlur}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Official Facility Email <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    onBlur={handleBlur}
                    placeholder="admin@apollomedical.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Official Website / Portal
                </label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    onBlur={handleBlur}
                    placeholder="https://www.apollomedical.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Facility Overview &amp; Clinical Summary
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  onBlur={handleBlur}
                  placeholder="Provide a brief clinical summary of tertiary services, trauma capabilities, and hospital history..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>
            </div>
          </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 2: LOCATION, ADDRESS & GPS DISPATCH PIN
             ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    2. Physical Location &amp; Ambulance GPS Coordinates
                  </h2>
                  <p className="text-xs text-slate-500">
                    Accurate geo-coordinates power patient routing and emergency ambulance SOS dispatches
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleFindOnMap}
                  disabled={geocoding}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {geocoding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5 text-emerald-700" />}
                  <span>Find on Map</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={geocoding}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {geocoding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5 text-teal-700" />}
                  <span>Use Device GPS</span>
                </button>
              </div>
            </div>

            {geoError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{geoError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Street Address Line 1 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.address.line1}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, line1: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="Building No., Street Name, Cross, Landmark"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.address.city}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, city: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="e.g. Bangalore"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  State <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.address.state}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, state: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="e.g. Karnataka"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Postal Pincode <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={formData.address.pincode}
                  onChange={(e) => setFormData({ ...formData, address: { ...formData.address, pincode: e.target.value } })}
                  onBlur={handleBlur}
                  placeholder="e.g. 560001"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              {/* Exact Lat/Lng Coordinates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Latitude (-90 to 90)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={formData.location.coordinates[1]}
                    onChange={(e) => {
                      const lat = parseFloat(e.target.value) || 0;
                      const lng = formData.location.coordinates[0];
                      const updated = { ...formData, location: { type: 'Point', coordinates: [lng, lat] } };
                      setFormData(updated);
                      autoSaveDraft(updated);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-xs font-mono font-bold focus:outline-none focus:border-emerald-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Longitude (-180 to 180)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={formData.location.coordinates[0]}
                    onChange={(e) => {
                      const lng = parseFloat(e.target.value) || 0;
                      const lat = formData.location.coordinates[1];
                      const updated = { ...formData, location: { type: 'Point', coordinates: [lng, lat] } };
                      setFormData(updated);
                      autoSaveDraft(updated);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-xs font-mono font-bold focus:outline-none focus:border-emerald-600 transition"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Leaflet Location Map Picker */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Interactive Geo-Location Pin Map
                </label>
                <span className="text-[11px] font-mono text-slate-400">
                  [{formData.location.coordinates[0].toFixed(5)}, {formData.location.coordinates[1].toFixed(5)}]
                </span>
              </div>
              <LocationMapPicker
                latitude={formData.location.coordinates[1]}
                longitude={formData.location.coordinates[0]}
                onLocationChange={(lat, lng) => {
                  const updated = { ...formData, location: { type: 'Point', coordinates: [lng, lat] } };
                  setFormData(updated);
                  autoSaveDraft(updated);
                }}
              />
            </div>
          </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 3: CLINICAL CAPACITY & EMERGENCY OPERATIONS
             ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100 shrink-0">
                  <Bed className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    3. Inpatient Bed Capacity &amp; Rapid Emergency Fleets
                  </h2>
                  <p className="text-xs text-slate-500">
                    Operational bed capacities, ICU critical beds, and ambulance fleet availability
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest hidden sm:inline">
                STEP 03
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Total Inpatient Beds
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.bedCount}
                  onChange={(e) => setFormData({ ...formData, bedCount: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-bold focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  ICU / Critical Care Beds
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.icuBeds}
                  onChange={(e) => setFormData({ ...formData, icuBeds: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-bold focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  On-Site Ambulance Vehicles
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.ambulanceCount}
                  onChange={(e) => setFormData({ ...formData, ambulanceCount: parseInt(e.target.value) || 0 })}
                  onBlur={handleBlur}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white text-slate-900 text-sm font-bold focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Emergency & Ambulance Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-emerald-50/30 hover:border-emerald-200 transition cursor-pointer flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">24x7 Emergency Room / Trauma Wing</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Accept real-time emergency Trauma and SOS admissions</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.emergencyAvailable}
                  onChange={(e) => {
                    const next = { ...formData, emergencyAvailable: e.target.checked };
                    setFormData(next);
                    autoSaveDraft(next);
                  }}
                  className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
              </label>

              <label className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-emerald-50/30 hover:border-emerald-200 transition cursor-pointer flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Active Rapid Ambulance Fleet</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Available for KnockMedic automated SOS dispatch triage</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.ambulanceAvailable}
                  onChange={(e) => {
                    const next = { ...formData, ambulanceAvailable: e.target.checked };
                    setFormData(next);
                    autoSaveDraft(next);
                  }}
                  className="w-5 h-5 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
              </label>
            </div>
          </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 4: MEDICAL SPECIALTIES & FACILITY AMENITIES
             ═══════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-100 shrink-0">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    4. Medical Specialties &amp; Clinical Facilities
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select all clinical departments and specialized diagnostic facilities offered
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest hidden sm:inline">
                STEP 04
              </span>
            </div>

            {/* Specialties Chips */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Clinical Departments &amp; Specialties <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {SPECIALTIES_LIST.map((spec) => {
                  const selected = formData.specialties.includes(spec);
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => handleSpecialtyToggle(spec)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        selected
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100/90 hover:bg-slate-200 text-slate-700 border border-slate-200/80'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}{spec}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Facility Amenities */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                On-Premise Clinical Infrastructure &amp; Amenities
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FACILITY_OPTIONS.map((fac) => {
                  const checked = formData.facilities.includes(fac);
                  return (
                    <label
                      key={fac}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between text-xs font-semibold ${
                        checked
                          ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900 font-bold'
                          : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100/60'
                      }`}
                    >
                      <span>{fac}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleFacilityToggle(fac)}
                        className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SECTION 5: LEGAL VERIFICATION DOCUMENTS (UPLOAD CARDS)
             ═══════════════════════════════════════════════════════════════════ */}
          <section id="documents-section" className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    5. Legal &amp; Regulatory Verification Documents
                  </h2>
                  <p className="text-xs text-slate-500">
                    Upload scanned statutory certificates (PDF / JPG / PNG, Max 10MB per file)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200 self-start sm:self-auto">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit Encrypted Storage</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {REQUIRED_DOCUMENTS.map((doc) => {
                const currentUrl = (formData.documents as any)[doc.key];
                return (
                  <HospitalDocumentCard
                    key={doc.key}
                    config={doc}
                    currentUrl={currentUrl}
                    onUploadSuccess={(url) => {
                      const next = {
                        ...formData,
                        documents: {
                          ...formData.documents,
                          [doc.key]: url,
                        },
                      };
                      setFormData(next);
                      autoSaveDraft(next);
                    }}
                    onRemoveSuccess={() => {
                      const next = {
                        ...formData,
                        documents: {
                          ...formData.documents,
                          [doc.key]: null,
                        },
                      };
                      setFormData(next);
                      autoSaveDraft(next);
                    }}
                  />
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 text-xs text-slate-500">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                All documents submitted are encrypted at rest (AES-256) and reviewed exclusively by the KnockMedic Clinical Compliance Team.
              </span>
            </div>
          </section>


          {/* ═══════════════════════════════════════════════════════════════════
              SUBMIT & DRAFT ACTION FOOTER
             ═══════════════════════════════════════════════════════════════════ */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Verification approval usually completed within 1 business day</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => autoSaveDraft()}
                disabled={savingDraft}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
              >
                {savingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Draft</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold transition shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Profile...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Profile for Ops Review</span>
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
