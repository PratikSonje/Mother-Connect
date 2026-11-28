'use client';

import * as React from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Child, GeoPoint } from '@/types';

interface BusMapProps {
  childrenList: Child[];
  schoolLocation: GeoPoint;
  routeCoords: [number, number][];
  busPosition: [number, number];
  busNo: string;
  driverName: string;
  phaseLabel: string;
}

const busIcon = L.divIcon({
  className: 'bus-marker-icon',
  html: `
    <div style="
      width:42px;height:42px;border-radius:9999px;
      background:linear-gradient(135deg,#8B1A4A,#E91E7B);
      border:3px solid #FFFFFF;
      box-shadow:0 4px 14px rgba(139,26,74,0.5);
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-size:19px;
    ">🚌</div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

function makeStopIcon(index: number, boarded: boolean) {
  return L.divIcon({
    className: 'bus-marker-icon',
    html: `
      <div style="
        width:30px;height:30px;border-radius:9999px;
        background:${boarded ? '#10B981' : '#E91E7B'};border:3px solid #fff;
        box-shadow:0 2px 10px rgba(0,0,0,0.28);
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-size:12px;font-weight:700;
      ">${index + 1}</div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

const schoolIcon = L.divIcon({
  className: 'bus-marker-icon',
  html: `
    <div style="
      width:34px;height:34px;border-radius:9999px;
      background:#8B1A4A;border:3px solid #FFD6E8;
      box-shadow:0 3px 10px rgba(139,26,74,0.4);
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-size:16px;
    ">🏫</div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

export function BusMap({
  childrenList,
  schoolLocation,
  routeCoords,
  busPosition,
  busNo,
  driverName,
  phaseLabel,
}: BusMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const layerGroupRef = React.useRef<L.LayerGroup | null>(null);
  const busMarkerRef = React.useRef<L.Marker | null>(null);

  React.useEffect(() => {
    const el = containerRef.current as
      | (HTMLDivElement & { _leaflet_id?: number })
      | null;
    if (!el) return;

    if (el._leaflet_id) {
      delete el._leaflet_id;
    }

    const map = L.map(el, {
      center: busPosition,
      zoom: 13,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    const busMarker = L.marker(busPosition, { icon: busIcon }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = group;
    busMarkerRef.current = busMarker;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      busMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update route polyline, child pickup stops, and school marker
  React.useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: '#8B1A4A',
        weight: 5,
        opacity: 0.85,
      }).addTo(group);
    }

    childrenList.forEach((child, idx) => {
      const pickedUp =
        child.status === 'on_bus' || child.status === 'at_school';
      const statusLabel =
        child.status === 'on_bus'
          ? 'Boarded Bus'
          : child.status === 'at_school'
          ? 'Reached School'
          : 'Waiting at Stop';

      L.marker([child.pickupLocation.lat, child.pickupLocation.lng], {
        icon: makeStopIcon(idx, pickedUp),
      })
        .bindPopup(
          `<strong>Stop ${idx + 1}: ${child.name}</strong><br/>${child.pickupLocation.label}<br/>Status: ${statusLabel}`
        )
        .addTo(group);
    });

    L.marker([schoolLocation.lat, schoolLocation.lng], { icon: schoolIcon })
      .bindPopup(
        `<strong>School Drop:</strong><br/>${schoolLocation.label}`
      )
      .addTo(group);

    const boundsPoints: [number, number][] =
      routeCoords.length >= 2
        ? routeCoords
        : [
            ...childrenList.map(
              (c) =>
                [c.pickupLocation.lat, c.pickupLocation.lng] as [number, number]
            ),
            [schoolLocation.lat, schoolLocation.lng],
          ];

    if (boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [45, 45],
        maxZoom: 15,
      });
    }
  }, [childrenList, schoolLocation, routeCoords]);

  // Update moving bus marker smoothly
  React.useEffect(() => {
    const busMarker = busMarkerRef.current;
    if (!busMarker) return;
    busMarker.setLatLng(busPosition);
    busMarker.bindPopup(
      `<strong>${busNo}</strong><br/>Driver: ${driverName}<br/>Status: ${phaseLabel}`
    );
  }, [busPosition, busNo, driverName, phaseLabel]);

  return (
    <div
      ref={containerRef}
      className="relative h-[380px] sm:h-[460px] w-full overflow-hidden rounded-2xl border border-[#F3D9E5]"
    />
  );
}
