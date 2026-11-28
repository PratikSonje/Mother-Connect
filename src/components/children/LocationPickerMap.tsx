'use client';

import * as React from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface SchoolMapPin {
  label: string;
  lat: number;
  lng: number;
}

interface LocationPickerMapProps {
  lat: number;
  lng: number;
  onPick: (lat: number, lng: number, presetLabel?: string) => void;
  schoolPins?: SchoolMapPin[];
}

const pinIcon = L.divIcon({
  className: 'bus-marker-icon',
  html: `
    <div style="
      width:32px;height:32px;border-radius:9999px;
      background:linear-gradient(135deg,#8B1A4A,#E91E7B);
      border:3px solid #fff;
      box-shadow:0 3px 10px rgba(139,26,74,0.45);
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-size:14px;
    ">📍</div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const schoolPinIcon = L.divIcon({
  className: 'bus-marker-icon',
  html: `
    <div style="
      width:28px;height:28px;border-radius:9999px;
      background:#ffffff;
      border:2.5px solid #8B1A4A;
      box-shadow:0 2px 8px rgba(139,26,74,0.35);
      display:flex;align-items:center;justify-content:center;
      font-size:13px;
    ">🏫</div>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export function LocationPickerMap({
  lat,
  lng,
  onPick,
  schoolPins = [],
}: LocationPickerMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const markerRef = React.useRef<L.Marker | null>(null);
  const schoolLayerRef = React.useRef<L.LayerGroup | null>(null);
  const onPickRef = React.useRef(onPick);

  React.useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  React.useEffect(() => {
    const el = containerRef.current as
      | (HTMLDivElement & { _leaflet_id?: number })
      | null;
    if (!el) return;

    if (el._leaflet_id) {
      delete el._leaflet_id;
    }

    const initialZoom = lat === 20.5937 && lng === 78.9629 ? 5 : 14;
    const map = L.map(el, {
      center: [lat, lng],
      zoom: initialZoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const schoolLayer = L.layerGroup().addTo(map);
    const marker = L.marker([lat, lng], { icon: pinIcon }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onPickRef.current(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;
    schoolLayerRef.current = schoolLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      schoolLayerRef.current = null;
    };
    // Initialize map once per mount; coordinates & pins update via effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    const targetZoom =
      lat === 20.5937 && lng === 78.9629 ? 5 : Math.max(map.getZoom(), 14);
    map.setView([lat, lng], targetZoom, { animate: true });
  }, [lat, lng]);

  React.useEffect(() => {
    const map = mapRef.current;
    const layer = schoolLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    schoolPins.forEach((pin) => {
      const m = L.marker([pin.lat, pin.lng], { icon: schoolPinIcon })
        .bindTooltip(pin.label, { direction: 'top' })
        .addTo(layer);
      m.on('click', () => {
        onPickRef.current(pin.lat, pin.lng, pin.label);
      });
    });

    if (schoolPins.length >= 2) {
      const bounds = L.latLngBounds(schoolPins.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
    }
  }, [schoolPins]);

  return (
    <div
      ref={containerRef}
      className="h-52 w-full overflow-hidden rounded-xl border border-[#F3D9E5]"
    />
  );
}
