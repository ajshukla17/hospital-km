import React from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex antialiased selection:bg-indigo-500/20">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        {children}
      </div>
    </div>
  );
}
