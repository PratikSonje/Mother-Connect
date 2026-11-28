'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Bus,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Radio,
  School,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppStore } from '@/store/useAppStore';
import { getInitials, haversineDistanceKm } from '@/lib/utils';
import type { BusTelemetry } from '@/types';

const BusMap = dynamic(
  () => import('./BusMap').then((mod) => mod.BusMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] sm:h-[460px] w-full items-center justify-center rounded-2xl border border-[#F3D9E5] bg-[#FFF0F5] text-sm font-medium text-[#8B1A4A]">
        Loading Live School Bus Map...
      </div>
    ),
  }
);

export function TrackingView() {
  const {
    currentUser,
    children: allChildren,
    drivers,
    hydrateFromServer,
    markChildBoardedBus,
    markChildReachedSchool,
    resetChildJourney,
  } = useAppStore();

  const children = React.useMemo(
    () => allChildren.filter((c) => c.parentId === currentUser.id),
    [allChildren, currentUser.id]
  );

  const primaryBusNo = children[0]?.busNo || 'Not Assigned';
  const primaryRoute = children[0]?.busRoute || '—';
  const assignedDriver = drivers.find(
    (d) => d.busNo.toLowerCase() === primaryBusNo.toLowerCase()
  );
  const schoolLocation = children[0]?.schoolLocation || {
    label: 'School',
    lat: 20.5937,
    lng: 78.9629,
  };

  const [routeCoords, setRouteCoords] = React.useState<[number, number][]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = React.useState<number | null>(null);
  const [liveTelemetry, setLiveTelemetry] = React.useState<BusTelemetry | null>(
    null
  );
  const [isDispatchingHere, setIsDispatchingHere] = React.useState(false);
  const dispatchTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const lastPhaseRef = React.useRef<string | null>(null);

  // Build real OSRM multi-stop road route connecting all children's pickup points -> school
  React.useEffect(() => {
    if (children.length === 0) return;
    let cancelled = false;

    const loadBusRoadRoute = async () => {
      const waypoints: [number, number][] = [
        ...children.map(
          (c) => [c.pickupLocation.lng, c.pickupLocation.lat] as [number, number]
        ),
        [schoolLocation.lng, schoolLocation.lat],
      ];

      const fallback = waypoints.map(
        ([lng, lat]) => [lat, lng] as [number, number]
      );

      try {
        const coordStr = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';');
        const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const coords: [number, number][] | undefined =
            json?.routes?.[0]?.geometry?.coordinates;
          const distMeters: number | undefined = json?.routes?.[0]?.distance;
          if (!cancelled && coords && coords.length >= 2) {
            setRouteCoords(coords.map(([lng, lat]) => [lat, lng]));
            setRouteDistanceKm(
              distMeters ? Number((distMeters / 1000).toFixed(1)) : null
            );
            return;
          }
        }
      } catch {
        // Fallback if offline
      }

      if (!cancelled) {
        setRouteCoords(fallback);
        let approx = 0;
        for (let i = 0; i < fallback.length - 1; i++) {
          approx += haversineDistanceKm(
            fallback[i][0],
            fallback[i][1],
            fallback[i + 1][0],
            fallback[i + 1][1]
          );
        }
        setRouteDistanceKm(Number(approx.toFixed(1)));
      }
    };

    loadBusRoadRoute();
    return () => {
      cancelled = true;
    };
  }, [children, schoolLocation.lat, schoolLocation.lng]);

  // Listen immediately to live bus GPS coordinates (BroadcastChannel + visibility-aware /api/bus-tracking)
  React.useEffect(() => {
    if (children.length === 0 || primaryBusNo === 'Not Assigned') return;
    let cancelled = false;

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('moms-connect-bus-live');
      bc.onmessage = (ev) => {
        const pkt = ev.data as BusTelemetry;
        if (pkt?.busNo === primaryBusNo && !cancelled) {
          setLiveTelemetry(pkt);
        }
      };
    } catch {
      // ignore if unsupported
    }

    const poll = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch(
          `/api/bus-tracking?busNo=${encodeURIComponent(primaryBusNo)}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data.telemetry) {
            if (lastPhaseRef.current !== data.telemetry.phase) {
              lastPhaseRef.current = data.telemetry.phase;
              hydrateFromServer('parent');
            }
            setLiveTelemetry(data.telemetry);
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    poll();
    const interval = setInterval(poll, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
      bc?.close();
    };
  }, [primaryBusNo, children.length, hydrateFromServer]);

  React.useEffect(() => {
    return () => {
      if (dispatchTimerRef.current) clearInterval(dispatchTimerRef.current);
    };
  }, []);

  if (children.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[#6B7280]">
          No children registered yet. Add a child first to view the school bus route.
        </p>
        <Link href="/children" className="mt-3 inline-block">
          <Button variant="gradient">Add Child</Button>
        </Link>
      </Card>
    );
  }

  const anyOnBus = children.some((c) => c.status === 'on_bus');
  const allAtSchool = children.every((c) => c.status === 'at_school');

  const busPosition: [number, number] = liveTelemetry
    ? [liveTelemetry.lat, liveTelemetry.lng]
    : allAtSchool
    ? [schoolLocation.lat, schoolLocation.lng]
    : anyOnBus && routeCoords.length > 2
    ? routeCoords[Math.floor(routeCoords.length / 2)]
    : [children[0].pickupLocation.lat, children[0].pickupLocation.lng];

  const remainingKm = haversineDistanceKm(
    busPosition[0],
    busPosition[1],
    schoolLocation.lat,
    schoolLocation.lng
  );
  const etaMinutes = Math.max(0, Math.round(remainingKm * 3.2));

  const phaseLabel = liveTelemetry
    ? liveTelemetry.phase === 'to_pickup'
      ? 'Bus En Route to Pickup Stops'
      : liveTelemetry.phase === 'boarded_to_school'
      ? 'Collecting & Heading to School'
      : liveTelemetry.phase === 'arrived_school'
      ? 'Bus Arrived at School'
      : 'Live GPS Active'
    : allAtSchool
    ? 'All Children Safely at School'
    : anyOnBus
    ? 'Children On Bus'
    : 'Bus Ready at Route Start';

  const startLiveMultiStopTest = async () => {
    if (isDispatchingHere) {
      if (dispatchTimerRef.current) clearInterval(dispatchTimerRef.current);
      setIsDispatchingHere(false);
      return;
    }

    children.forEach((c) => resetChildJourney(c.id));

    const firstStop = children[0].pickupLocation;
    const preLat = firstStop.lat - 0.01;
    const preLng = firstStop.lng - 0.01;

    const waypoints: [number, number][] = [
      [preLng, preLat],
      ...children.map(
        (c) => [c.pickupLocation.lng, c.pickupLocation.lat] as [number, number]
      ),
      [schoolLocation.lng, schoolLocation.lat],
    ];

    let fullPath: [number, number][] = [];

    try {
      const coordStr = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';');
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`
      );
      if (res.ok) {
        const json = await res.json();
        const raw: [number, number][] | undefined =
          json?.routes?.[0]?.geometry?.coordinates;
        if (raw && raw.length > 4) {
          fullPath = raw.map(([lng, lat]) => [lat, lng]);
        }
      }
    } catch {
      // fallback
    }

    if (fullPath.length === 0) {
      fullPath = [
        [preLat, preLng],
        ...routeCoords,
        [schoolLocation.lat, schoolLocation.lng],
      ];
    }

    const stopChecks = children.map((child) => {
      let bestIdx = 0;
      let minDist = Infinity;
      fullPath.forEach(([lat, lng], i) => {
        const d = haversineDistanceKm(
          lat,
          lng,
          child.pickupLocation.lat,
          child.pickupLocation.lng
        );
        if (d < minDist) {
          minDist = d;
          bestIdx = i;
        }
      });
      return { childId: child.id, idx: bestIdx, triggered: false };
    });

    setIsDispatchingHere(true);
    let step = 0;
    let arrivedSent = false;

    dispatchTimerRef.current = setInterval(() => {
      if (step >= fullPath.length) {
        if (dispatchTimerRef.current) clearInterval(dispatchTimerRef.current);
        setIsDispatchingHere(false);
        return;
      }

      const [lat, lng] = fullPath[step];
      stopChecks.forEach((sc) => {
        if (!sc.triggered && step >= sc.idx) {
          sc.triggered = true;
          markChildBoardedBus(sc.childId);
        }
      });

      const anyBoarded = stopChecks.some((sc) => sc.triggered);
      let phase: BusTelemetry['phase'] = anyBoarded
        ? 'boarded_to_school'
        : 'to_pickup';

      if (step >= fullPath.length - 1 && !arrivedSent) {
        arrivedSent = true;
        children.forEach((c) => markChildReachedSchool(c.id));
        phase = 'arrived_school';
      }

      const packet: BusTelemetry = {
        busNo: primaryBusNo,
        driverName: assignedDriver?.name || 'Bus Driver',
        driverPhone: assignedDriver?.phone || '—',
        lat,
        lng,
        speedKmh: phase === 'arrived_school' ? 0 : 28,
        phase,
        source: 'driver_road_broadcast',
        updatedAt: new Date().toISOString(),
      };

      setLiveTelemetry(packet);
      fetch('/api/bus-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(packet),
      }).catch(() => {});

      step += 1;
    }, 550);
  };

  return (
    <div className="space-y-5">
      {/* Live Bus Header & GPS Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5C2D7] bg-white px-4 py-3 text-xs shadow-xs">
        <div className="flex items-center gap-2.5">
          <Radio
            className={`h-4 w-4 shrink-0 ${
              liveTelemetry
                ? 'text-emerald-600 animate-pulse'
                : 'text-[#E91E7B]'
            }`}
          />
          <span>
            {liveTelemetry ? (
              <>
                <strong className="text-emerald-700">LIVE BUS GPS ACTIVE:</strong>{' '}
                Bus <strong>{primaryBusNo}</strong> (
                {liveTelemetry.source === 'device_gps'
                  ? 'Real Driver Phone GPS'
                  : 'Live Multi-Stop Road Feed'}
                ).
              </>
            ) : (
              <>
                <strong className="text-[#8B1A4A]">
                  School Bus {primaryBusNo} ({primaryRoute}):
                </strong>{' '}
                Showing live bus location, all pickup stops, and school drop.
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isDispatchingHere ? 'danger' : 'gradient'}
            size="sm"
            onClick={startLiveMultiStopTest}
          >
            <Navigation className="h-3.5 w-3.5" />
            {isDispatchingHere
              ? 'Stop Live Bus Test'
              : 'Test Live Bus Trip'}
          </Button>
        </div>
      </div>

      <div>
        <h1 className="font-heading text-2xl font-bold text-[#8B1A4A]">
          Live Bus Location
        </h1>
        <p className="text-sm text-[#6B7280]">
          Real-time location of Bus <strong>{primaryBusNo}</strong> collecting your
          children and heading to <strong>{schoolLocation.label}</strong>.
        </p>
      </div>

      {/* Map + Unified Bus & Children Info Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          <BusMap
            childrenList={children}
            schoolLocation={schoolLocation}
            routeCoords={routeCoords}
            busPosition={busPosition}
            busNo={primaryBusNo}
            driverName={
              liveTelemetry?.driverName ||
              assignedDriver?.name ||
              'Not Assigned'
            }
            phaseLabel={phaseLabel}
          />
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280] px-1">
            <span>🚌 Live School Bus</span>
            <span>1, 2… Child Pickup Stops</span>
            <span>🏫 {schoolLocation.label}</span>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base text-[#8B1A4A]">
                <span className="flex items-center gap-2">
                  <Bus className="h-5 w-5 text-[#E91E7B]" />
                  Bus {primaryBusNo}
                </span>
                <Badge
                  variant={
                    anyOnBus ? 'success' : allAtSchool ? 'info' : 'warning'
                  }
                >
                  {phaseLabel}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-2 rounded-xl bg-[#FFF7FA] p-3.5 border border-[#F3D9E5]">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Route</span>
                  <span className="font-semibold text-[#2D2D2D]">{primaryRoute}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Driver</span>
                  <span className="font-semibold text-[#2D2D2D]">
                    {liveTelemetry?.driverName ||
                      assignedDriver?.name ||
                      'Not Assigned'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Driver Phone</span>
                  <span className="font-semibold text-[#8B1A4A] inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />{' '}
                    {liveTelemetry?.driverPhone || assignedDriver?.phone || '—'}
                  </span>
                </div>
                {routeDistanceKm !== null && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Total Route Distance</span>
                    <span className="font-semibold text-[#2D2D2D]">
                      {routeDistanceKm} km
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#F3D9E5] pt-2">
                  <span className="text-[#6B7280]">Distance to School</span>
                  <span className="font-bold text-[#E91E7B]">
                    {remainingKm.toFixed(1)} km
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Speed / ETA</span>
                  <span className="font-bold text-[#8B1A4A]">
                    {liveTelemetry ? `${liveTelemetry.speedKmh} km/h • ` : ''}
                    {etaMinutes === 0 ? 'At School' : `~${etaMinutes} mins`}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* All Children Boarding & Arrival Status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Children on This Bus</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {children.map((child, idx) => (
                <div
                  key={child.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#F3D9E5] bg-[#FFF7FA] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-[11px] font-bold text-white">
                      {getInitials(child.name)}
                    </div>
                    <div>
                      <p className="font-semibold text-[#2D2D2D]">{child.name}</p>
                      <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#E91E7B]" />
                        Stop {idx + 1}: {child.pickupLocation.label.split(',')[0]}
                      </p>
                    </div>
                  </div>
                  {child.status === 'on_bus' ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3 w-3" /> On Bus
                    </Badge>
                  ) : child.status === 'at_school' ? (
                    <Badge variant="info">
                      <School className="h-3 w-3" /> Reached
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      <Clock className="h-3 w-3" /> Waiting
                    </Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
