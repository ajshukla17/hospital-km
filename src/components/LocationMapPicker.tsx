'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Leaflet icons import dynamically to prevent SSR window/document errors
const MapContainer = dynamic(
  () => import('react-leaflet').then((m) => m.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((m) => m.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((m) => m.Marker),
  { ssr: false }
);

interface LocationMapPickerProps {
  latitude: number;
  longitude: number;
  onLocationChange: (lat: number, lng: number) => void;
}

export default function LocationMapPicker({
  latitude,
  longitude,
  onLocationChange,
}: LocationMapPickerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Fix leaflet marker icon URLs in webpack/next
    import('leaflet').then((L) => {
      import('leaflet/dist/leaflet.css');
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });
    });
  }, []);

  if (!mounted) {
    return (
      <div className="h-64 w-full bg-slate-900/80 rounded-xl border border-slate-800 flex items-center justify-center text-xs text-slate-500">
        Loading Map Preview...
      </div>
    );
  }

  const validLat = typeof latitude === 'number' && !isNaN(latitude) ? latitude : 19.0760;
  const validLng = typeof longitude === 'number' && !isNaN(longitude) ? longitude : 72.8777;

  return (
    <div className="space-y-2">
      <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-800 relative z-0 shadow-inner">
        <MapContainer
          key={`${validLat}-${validLng}`}
          center={[validLat, validLng]}
          zoom={14}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[validLat, validLng]} />
        </MapContainer>
      </div>
      <p className="text-[11px] text-slate-400 text-right font-mono">
        Pinned at: <span className="text-teal-400 font-semibold">{validLat.toFixed(6)}, {validLng.toFixed(6)}</span>
      </p>
    </div>
  );
}
