import type { Metadata } from 'next';
import './globals.css';
import AuthStatusGate from '@/components/AuthStatusGate';

export const metadata: Metadata = {
  title: 'KnockMedic Hospital Panel',
  description: 'Manage hospital operations, emergency beds, ICU, and doctor affiliations.',
  icons: {
    icon: '/knockmedic_logo.jpg',
    shortcut: '/knockmedic_logo.jpg',
    apple: '/knockmedic_logo.jpg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0b0f17] text-slate-100 min-h-screen antialiased selection:bg-teal-500 selection:text-white">
        <AuthStatusGate>{children}</AuthStatusGate>
      </body>
    </html>
  );
}
