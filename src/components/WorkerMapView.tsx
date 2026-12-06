import React from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import type { WorkerProfile } from '../types/database';
import { formatINR } from '../utils/constants';

// Custom clean SVG marker icon so Leaflet default PNG path issues in Vite never occur
const workerPinIcon = L.divIcon({
  className: 'kaamsetu-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#0D9468;border:3px solid #0B1D38;box-shadow:0 3px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:12px;">K</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

interface Props {
  workers: WorkerProfile[];
}

export const WorkerMapView: React.FC<Props> = ({ workers }) => {
  const center: [number, number] =
    workers.length > 0 ? [workers[0].latitude || 18.5204, workers[0].longitude || 73.8567] : [19.076, 72.8777];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="h-[460px] w-full">
        <MapContainer center={center} zoom={6} scrollWheelZoom className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {workers.map((w) => (
            <Marker key={w.id} position={[w.latitude || 18.5204, w.longitude || 73.8567]} icon={workerPinIcon}>
              <Popup>
                <div className="min-w-[180px] space-y-1.5 font-sans">
                  <p className="text-sm font-bold text-navy-900">{w.fullName}</p>
                  <p className="text-xs font-semibold text-emerald-700">
                    {w.profession} • {w.experienceYears} yrs
                  </p>
                  <p className="text-xs text-slate-600">
                    {w.locality ? `${w.locality}, ` : ''}
                    {w.city}
                  </p>
                  <p className="text-xs font-semibold text-navy-800">{formatINR(w.expectedDailyRate)}/day</p>
                  <Link
                    to={`/workers/${w.workerCode}`}
                    className="mt-1 inline-block rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    View Profile
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};
