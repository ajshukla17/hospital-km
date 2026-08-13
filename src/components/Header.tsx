'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { fetchApi, getStoredTokens, clearStoredTokens } from '@/lib/api';
import { HospitalProfile } from '@/components/AuthStatusGate';
import { io, Socket } from 'socket.io-client';
import {
  Bell, CheckCheck, Check, Calendar, Share2, AlertTriangle,
  ShieldCheck, AlertCircle, X, ChevronRight, Filter, Clock,
  ExternalLink, Sparkles, RefreshCw, LogOut, Building2, User
} from 'lucide-react';

export interface HospitalNotification {
  _id: string;
  userId: string;
  title: string;
  body: string;
  type: 'appointment' | 'new_appointment' | 'new_referral' | 'document_expiry' | 'ops_message' | 'general' | 'system' | 'payment' | 'lab';
  data?: Record<string, any>;
  relatedId?: string;
  relatedModel?: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

const isProd = process.env.NODE_ENV === 'production';
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || (isProd ? '' : 'http://localhost:5000');
const BACKEND_URL = rawApiUrl ? rawApiUrl.trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '') : '';

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();

  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [notifications, setNotifications] = useState<HospitalNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'unread' | 'appointment' | 'referral' | 'expiry' | 'ops'>('all');
  const [hasNewAlert, setHasNewAlert] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // 1. Fetch Hospital Profile
  const loadProfile = async () => {
    const res = await fetchApi('/hospitals/me');
    if (res.success && res.data?.hospital) {
      setHospital(res.data.hospital);
    }
  };

  // 2. Fetch Notifications List
  const loadNotifications = useCallback(async () => {
    setLoading(true);
    const res = await fetchApi('/hospitals/notifications?limit=50');
    if (res.success && res.data) {
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    }
    setLoading(false);
  }, []);

  // Initial Load
  useEffect(() => {
    loadProfile();
    loadNotifications();

    // Auto-refresh fallback every 45s
    const timer = setInterval(() => {
      loadNotifications();
    }, 45000);

    return () => clearInterval(timer);
  }, [loadNotifications]);

  // 3. Socket.IO Real-time updates
  useEffect(() => {
    const { accessToken } = getStoredTokens();
    if (!accessToken || !BACKEND_URL) return;

    try {
      const socket = io(BACKEND_URL, {
        auth: { token: accessToken },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
      });

      socket.on('connect', () => {
        // Socket connected
      });

      socket.on('notification:new', (newNotif: HospitalNotification) => {
        setNotifications((prev) => {
          // Avoid duplicate if already in list
          if (prev.some((n) => n._id === newNotif._id)) return prev;
          return [newNotif, ...prev];
        });
        setUnreadCount((c) => c + 1);
        setHasNewAlert(true);
        setTimeout(() => setHasNewAlert(false), 3000);
      });

      socket.on('appointment:changed', () => {
        // Refresh notifications when appointments change
        loadNotifications();
      });

      socketRef.current = socket;

      return () => {
        socket.disconnect();
      };
    } catch {
      // Best-effort socket
    }
  }, [loadNotifications]);

  // Close panel on outside click or ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // 4. Mark Single as Read
  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    await fetchApi(`/hospitals/notifications/${id}/read`, { method: 'PATCH' });
  };

  // 5. Mark All as Read
  const handleMarkAllRead = async () => {
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
    );
    setUnreadCount(0);

    await fetchApi('/hospitals/notifications/read-all', { method: 'PATCH' });
  };

  // 6. Click-through Navigation & Mark Read
  const handleNotificationClick = async (notif: HospitalNotification) => {
    if (!notif.isRead) {
      handleMarkAsRead(notif._id);
    }
    setIsOpen(false);

    const type = notif.type;
    const kind = notif.data?.kind;

    if (type === 'new_appointment' || type === 'appointment' || kind === 'new_appointment' || kind === 'appointment') {
      router.push('/appointments');
    } else if (type === 'new_referral' || kind === 'new_referral' || kind === 'referral_received') {
      router.push('/referrals');
    } else if (type === 'document_expiry' || kind === 'document_expiry') {
      router.push('/profile?tab=documents');
    } else if (type === 'ops_message' || kind?.startsWith('ops_')) {
      if (notif.data?.status === 'changes_requested') {
        router.push('/profile?tab=documents');
      } else {
        router.push('/dashboard');
      }
    } else {
      router.push('/dashboard');
    }
  };

  // 7. Filter items
  const filteredNotifications = notifications.filter((n) => {
    if (selectedFilter === 'unread') return !n.isRead;
    if (selectedFilter === 'appointment') {
      return n.type === 'new_appointment' || n.type === 'appointment' || n.data?.kind === 'new_appointment';
    }
    if (selectedFilter === 'referral') {
      return n.type === 'new_referral' || n.data?.kind === 'new_referral';
    }
    if (selectedFilter === 'expiry') {
      return n.type === 'document_expiry' || n.data?.kind === 'document_expiry';
    }
    if (selectedFilter === 'ops') {
      return n.type === 'ops_message' || n.data?.kind?.startsWith('ops_');
    }
    return true;
  });

  const adminName = hospital?.contactPerson || hospital?.name || 'Hospital Admin';
  const initials = adminName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // Helper for notification visuals
  const getNotificationVisuals = (notif: HospitalNotification) => {
    const t = notif.type;
    const k = notif.data?.kind;

    if (t === 'new_appointment' || t === 'appointment' || k === 'new_appointment') {
      return {
        badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        iconBg: 'bg-indigo-600 text-white',
        icon: Calendar,
        label: 'Appointment',
        accentBorder: 'border-l-indigo-600',
      };
    }
    if (t === 'new_referral' || k === 'new_referral') {
      return {
        badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
        iconBg: 'bg-purple-600 text-white',
        icon: Share2,
        label: 'Referral',
        accentBorder: 'border-l-purple-600',
      };
    }
    if (t === 'document_expiry' || k === 'document_expiry') {
      return {
        badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
        iconBg: 'bg-amber-500 text-white',
        icon: AlertTriangle,
        label: 'Compliance',
        accentBorder: 'border-l-amber-500',
      };
    }
    if (t === 'ops_message' || k?.startsWith('ops_')) {
      const isReject = k === 'ops_rejection' || notif.data?.status === 'rejected';
      const isChanges = k === 'ops_changes_requested' || notif.data?.status === 'changes_requested';
      return {
        badgeBg: isReject
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : isChanges
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200',
        iconBg: isReject ? 'bg-rose-600 text-white' : isChanges ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white',
        icon: isReject ? AlertCircle : isChanges ? AlertTriangle : ShieldCheck,
        label: 'Ops Team',
        accentBorder: isReject ? 'border-l-rose-600' : isChanges ? 'border-l-amber-500' : 'border-l-emerald-600',
      };
    }

    return {
      badgeBg: 'bg-slate-50 text-slate-700 border-slate-200',
      iconBg: 'bg-slate-700 text-white',
      icon: Bell,
      label: 'Notification',
      accentBorder: 'border-l-slate-400',
    };
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
      if (diffSec < 60) return 'Just now';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return `${diffHr}h ago`;
      const diffDays = Math.floor(diffHr / 24);
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <>
      {/* ─── Top Shared Header Bar ───────────────────────────────────────── */}
      <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-30 select-none shadow-xs">
        
        {/* Left Side: Live Telemetry & Hospital Name */}
        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-bold text-slate-800 tracking-tight">
              {hospital?.name || 'Hospital Control Panel'}
            </span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="hidden md:flex items-center space-x-2 text-slate-500 font-mono text-[11px]">
            <span>Latency: <strong className="text-slate-700 font-semibold">18ms</strong></span>
            <span className="text-slate-300">·</span>
            <span className="text-emerald-600 font-bold uppercase text-[10px] tracking-wider">NETWORK LIVE</span>
          </div>
        </div>

        {/* Right Side: Notification Bell + Admin Profile */}
        <div className="flex items-center space-x-4">
          
          {/* Notification Bell Icon */}
          <div className="relative">
            <button
              type="button"
              id="hospital-notification-bell-btn"
              onClick={() => {
                setIsOpen((prev) => !prev);
                if (!isOpen) loadNotifications();
              }}
              className={`relative p-2 rounded-xl transition-all flex items-center justify-center ${
                isOpen
                  ? 'bg-indigo-50 text-indigo-600 ring-2 ring-indigo-500/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              } ${hasNewAlert ? 'animate-bounce text-indigo-600' : ''}`}
              title="Hospital Notifications (PRD Section 7.9)"
            >
              <Bell className="w-5 h-5" />
              
              {/* Unread Counter Badge */}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-extrabold text-[10px] flex items-center justify-center shadow-md shadow-rose-500/30 animate-pulse">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* User Profile Avatar */}
          <div className="flex items-center space-x-3 pl-2 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[150px]">
                {adminName}
              </p>
              <p className="text-[9px] font-extrabold text-slate-400 tracking-wider uppercase">
                ADMINISTRATOR
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
              {initials}
            </div>
          </div>

        </div>
      </header>

      {/* ─── Slide-over / Dropdown Notifications Panel ────────────────────── */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={() => setIsOpen(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div
              ref={panelRef}
              className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200"
            >
              {/* Panel Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
                      <span>Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200">
                          {unreadCount} UNREAD
                        </span>
                      )}
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Appointments, Referrals, Compliance & Ops
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => loadNotifications()}
                    disabled={loading}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
                    title="Refresh notifications"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Action Bar: Filter Tabs & Mark All Read */}
              <div className="px-5 py-3 border-b border-slate-100 bg-white flex items-center justify-between gap-2 overflow-x-auto text-xs">
                {/* Filter Pills */}
                <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5 no-scrollbar">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'unread', label: `Unread (${unreadCount})` },
                    { id: 'appointment', label: 'Bookings' },
                    { id: 'referral', label: 'Referrals' },
                    { id: 'expiry', label: 'Compliance' },
                    { id: 'ops', label: 'Ops' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedFilter(tab.id as any)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${
                        selectedFilter === tab.id
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Mark All Read Action */}
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="shrink-0 flex items-center space-x-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline px-1.5 py-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              {/* Notifications List Body */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
                {filteredNotifications.length === 0 ? (
                  <div className="py-16 text-center space-y-3 px-6">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Bell className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-700">No notifications here</p>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        {selectedFilter === 'unread'
                          ? "You're all caught up! There are no unread notifications."
                          : 'New appointments, incoming referrals, document expiries, and ops messages will appear here.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  filteredNotifications.map((notif) => {
                    const visuals = getNotificationVisuals(notif);
                    const Icon = visuals.icon;
                    const timeAgo = formatRelativeTime(notif.createdAt);

                    return (
                      <div
                        key={notif._id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`group relative p-3.5 rounded-2xl transition cursor-pointer flex items-start space-x-3.5 border border-transparent ${
                          !notif.isRead
                            ? 'bg-indigo-50/40 hover:bg-indigo-50/80 border-indigo-100/60 shadow-xs'
                            : 'hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        {/* Icon Avatar */}
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${visuals.iconBg}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        {/* Text Details */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center space-x-2 min-w-0">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border ${visuals.badgeBg}`}
                              >
                                {visuals.label}
                              </span>
                              {!notif.isRead && (
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
                              )}
                            </div>
                            <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                              {timeAgo}
                            </span>
                          </div>

                          <h3
                            className={`text-xs tracking-tight ${
                              !notif.isRead ? 'font-black text-slate-900' : 'font-semibold text-slate-700'
                            }`}
                          >
                            {notif.title}
                          </h3>

                          {notif.body && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed font-normal">
                              {notif.body}
                            </p>
                          )}

                          {/* Quick Deep Link Target */}
                          <div className="pt-1 flex items-center justify-between text-[10px] font-bold text-indigo-600 group-hover:text-indigo-700">
                            <span className="flex items-center space-x-1">
                              <span>View details</span>
                              <ChevronRight className="w-3 h-3 transition group-hover:translate-x-0.5" />
                            </span>

                            {/* Mark Single as Read Action */}
                            {!notif.isRead && (
                              <button
                                type="button"
                                onClick={(e) => handleMarkAsRead(notif._id, e)}
                                className="text-slate-400 hover:text-indigo-600 p-1 rounded-md transition"
                                title="Mark as read"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Panel Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>Socket.io Live Sync</span>
                </span>
                <span>PRD 7.9 Notifications</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
