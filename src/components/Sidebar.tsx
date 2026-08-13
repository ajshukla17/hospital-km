'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { clearStoredTokens, fetchApi } from '@/lib/api';
import {
  LayoutGrid, Calendar, Stethoscope, Bed, Truck, Building2, LogOut, Share2, ShieldAlert, FlaskConical, Users
} from 'lucide-react';

interface NavItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  requiresAmbulance?: boolean;
  requiresLab?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { title: 'Executive View', icon: LayoutGrid, path: '/dashboard' },
  { title: 'Appointments Stream', icon: Calendar, path: '/appointments' },
  { title: 'Doctor Roster', icon: Stethoscope, path: '/doctors' },
  { title: 'Front Desk Staff', icon: Users, path: '/staff' },
  { title: 'Bed Management', icon: Bed, path: '/beds' },
  { title: 'Referral Tracking', icon: Share2, path: '/referrals' },
  { title: 'Ambulance / SOS', icon: Truck, path: '/ambulances', requiresAmbulance: true },
  { title: 'Lab Diagnostic Catalog', icon: FlaskConical, path: '/lab-services', requiresLab: true },
  { title: 'Facility Settings', icon: Building2, path: '/profile' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [ambulanceCount, setAmbulanceCount] = useState<number | null>(null);
  const [offersLabServices, setOffersLabServices] = useState<boolean | null>(null);

  useEffect(() => {
    fetchApi('/hospitals/me').then((res) => {
      if (res.success && res.data?.hospital) {
        setAmbulanceCount(res.data.hospital.ambulanceCount ?? 0);
        setOffersLabServices(res.data.hospital.offersLabServices ?? false);
      } else {
        setAmbulanceCount(1); // Default visible if pending profile
        setOffersLabServices(true);
      }
    });
  }, []);

  const handleLogout = () => {
    clearStoredTokens();
    router.replace('/login');
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.requiresAmbulance && ambulanceCount === 0) {
      return false; // Hide Ambulance / SOS if hospital capacity has 0 ambulances
    }
    if (item.requiresLab && offersLabServices === false) {
      return false; // Hide Lab Catalog if hospital offersLabServices is false
    }
    return true;
  });

  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-slate-200/80 flex flex-col min-h-screen sticky top-0 z-30 select-none">
      {/* Brand Header */}
      <div className="h-20 flex items-center px-6 border-b border-slate-100">
        <div className="flex items-center space-x-3">
          <Image
            src="/knockmedic_logo.jpg"
            alt="KnockMedic"
            width={36}
            height={36}
            className="w-9 h-9 rounded-xl object-contain shadow-xs border border-slate-100"
            priority
          />
          <span className="font-black text-lg tracking-wider text-slate-900 uppercase">
            KNOCKMEDIC
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <div className="p-4 space-y-1.5 flex-1">
        <p className="px-3 pb-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          NAVIGATION
        </p>

        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path;

          return (
            <button
              type="button"
              key={item.title}
              onClick={() => router.push(item.path)}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-indigo-50/80 text-indigo-600 shadow-xs font-bold'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Footer Sign Out */}
      <div className="p-4 border-t border-slate-100 space-y-2">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
        >
          <span>Sign Out</span>
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
