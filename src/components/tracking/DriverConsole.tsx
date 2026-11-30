'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Bus,
  CheckCircle2,
  Crosshair,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  Radio,
  RotateCcw,
  School,
  Square,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/layout/Logo';
import { useAppStore } from '@/store/useAppStore';
import {
  formatTimeInZone,
  getClientTimeZone,
  haversineDistanceKm,
} from '@/lib/utils';

function normalizeBusCode(val: string): string {
  return val.replace(/[\s-]+/g, '').trim().toLowerCase();
}

function normalizeRouteCode(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/^route[\s:-]*/i, '')
    .replace(/\s+/g, '');
}

function doesChildMatchDriver(
  child: { busNo: string; busRoute: string },
  driverBusNo: string,
  driverBusRoute: string
): boolean {
  const cBus = normalizeBusCode(child.busNo || '');
  const dBus = normalizeBusCode(driverBusNo || '');
  if (cBus && dBus && cBus === dBus) return true;

  const cRoute = normalizeRouteCode(child.busRoute || '');
  const dRoute = normalizeRouteCode(driverBusRoute || '');
  if (cRoute && dRoute && cRoute === dRoute) return true;

  return false;
}

export function DriverConsole() {
  const router = useRouter();
  const {
    loggedInDriver,
    children,
    updateChild,
    markChildBoardedBus,
    markChildReachedSchool,
    resetChildJourney,
    hydrateFromServer,
    logoutDemo,
  } = useAppStore();

  const busNo = loggedInDriver?.busNo || 'Unassigned';
  const busRoute = loggedInDriver?.busRoute || '—';
  const driverName = loggedInDriver?.name || 'Bus Driver';
  const driverPhone = loggedInDriver?.phone || '—';

  React.useEffect(() => {
    hydrateFromServer('driver');
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'moms-connect-prototype-store-v4') {
        useAppStore.persist.rehydrate();
      }
    };
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        hydrateFromServer('driver');
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        hydrateFromServer('driver');
      }
    }, 30000);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, [hydrateFromServer]);

  const assignedChildren = React.useMemo(() => {
    return children.filter((c) => doesChildMatchDriver(c, busNo, busRoute));
  }, [children, busNo, busRoute]);

  const unassignedChildren = React.useMemo(() => {
    return children.filter((c) => !doesChildMatchDriver(c, busNo, busRoute));
  }, [children, busNo, busRoute]);

  const schoolLocation = assignedChildren[0]?.schoolLocation || {
    label: 'Assigned School',
    lat: 20.5937,
    lng: 78.9629,
  };

  const [mode, setMode] = React.useState<'idle' | 'gps' | 'road_broadcast'>(
    'idle'
  );
  const [lastSent, setLastSent] = React.useState<string>('');
  const [errorMsg, setErrorMsg] = React.useState<string>('');
  const [currentCoords, setCurrentCoords] = React.useState<{
    lat: number;
    lng: number;
    speed: number;
  } | null>(null);
  const [loadingRoad, setLoadingRoad] = React.useState(false);

  const watchIdRef = React.useRef<number | null>(null);
  const roadTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const stopBroadcasting = React.useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (roadTimerRef.current) {
      clearInterval(roadTimerRef.current);
      roadTimerRef.current = null;
    }
    setMode('idle');
  }, []);

  React.useEffect(() => {
    return () => stopBroadcasting();
  }, [stopBroadcasting]);

  const pushTelemetry = React.useCallback(
    async (
      lat: number,
      lng: number,
      speedKmh: number,
      phase: 'to_pickup' | 'boarded_to_school' | 'arrived_school',
      source: 'device_gps' | 'driver_road_broadcast'
    ) => {
      const payload = {
        busNo,
        driverName,
        driverPhone,
        lat,
        lng,
        speedKmh,
        phase,
        source,
        updatedAt: new Date().toISOString(),
      };

      setCurrentCoords({ lat, lng, speed: speedKmh });
      setLastSent(formatTimeInZone(new Date(), getClientTimeZone(), true));

      try {
        const bc = new BroadcastChannel('moms-connect-bus-live');
        bc.postMessage(payload);
        bc.close();
      } catch {
        // BroadcastChannel unsupported
      }

      try {
        await fetch('/api/bus-tracking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Ignore transient network errors
      }
    },
    [busNo, driverName, driverPhone]
  );

  const startRealGps = () => {
    setErrorMsg('');
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported on this device/browser.');
      return;
    }
    stopBroadcasting();
    setMode('gps');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const speedKmh = pos.coords.speed
          ? Math.round(pos.coords.speed * 3.6)
          : 24;

        const latestChildren = useAppStore
          .getState()
          .children.filter((c) => doesChildMatchDriver(c, busNo, busRoute));
        let anyBoarded = false;
        let allAtSchool = latestChildren.length > 0;

        latestChildren.forEach((child) => {
          const distToPickup = haversineDistanceKm(
            lat,
            lng,
            child.pickupLocation.lat,
            child.pickupLocation.lng
          );
          if (distToPickup < 0.18 && child.status === 'at_home') {
            markChildBoardedBus(child.id);
          }

          const distToSchool = haversineDistanceKm(
            lat,
            lng,
            child.schoolLocation.lat,
            child.schoolLocation.lng
          );
          if (distToSchool < 0.18 && child.status === 'on_bus') {
            markChildReachedSchool(child.id);
          }

          if (child.status === 'on_bus') anyBoarded = true;
          if (child.status !== 'at_school') allAtSchool = false;
        });

        const phase = allAtSchool
          ? 'arrived_school'
          : anyBoarded
          ? 'boarded_to_school'
          : 'to_pickup';

        pushTelemetry(lat, lng, speedKmh, phase, 'device_gps');
      },
      (err) => {
        setErrorMsg(`GPS Error: ${err.message}`);
        setMode('idle');
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  };

  const startAllChildrenRoadDrive = async () => {
    if (assignedChildren.length === 0) return;
    setErrorMsg('');
    stopBroadcasting();
    setLoadingRoad(true);

    assignedChildren.forEach((c) => resetChildJourney(c.id));

    const firstPickup = assignedChildren[0].pickupLocation;
    const depotLat = firstPickup.lat - 0.01;
    const depotLng = firstPickup.lng - 0.01;

    const waypoints: [number, number][] = [
      [depotLng, depotLat],
      ...assignedChildren.map(
        (c) => [c.pickupLocation.lng, c.pickupLocation.lat] as [number, number]
      ),
      [schoolLocation.lng, schoolLocation.lat],
    ];

    let roadPoints: [number, number][] = [];

    try {
      const coordStr = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(';');
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`
      );
      if (res.ok) {
        const json = await res.json();
        const coords: [number, number][] | undefined =
          json?.routes?.[0]?.geometry?.coordinates;
        if (coords && coords.length > 5) {
          roadPoints = coords.map(([lng, lat]) => [lat, lng]);
        }
      }
    } catch {
      // fallback interpolation below
    }

    if (roadPoints.length === 0) {
      const latLngWaypoints = waypoints.map(([lng, lat]) => [lat, lng]);
      for (let w = 0; w < latLngWaypoints.length - 1; w++) {
        const [aLat, aLng] = latLngWaypoints[w];
        const [bLat, bLng] = latLngWaypoints[w + 1];
        for (let s = 0; s < 16; s++) {
          const t = s / 16;
          roadPoints.push([aLat + (bLat - aLat) * t, aLng + (bLng - aLng) * t]);
        }
      }
      const last = latLngWaypoints[latLngWaypoints.length - 1];
      roadPoints.push([last[0], last[1]]);
    }

    const stopIndices = assignedChildren.map((child) => {
      let bestIdx = 0;
      let minDist = Infinity;
      roadPoints.forEach(([lat, lng], i) => {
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

    setLoadingRoad(false);
    setMode('road_broadcast');

    let step = 0;
    let arrivedTriggered = false;

    roadTimerRef.current = setInterval(() => {
      if (step >= roadPoints.length) {
        if (roadTimerRef.current) clearInterval(roadTimerRef.current);
        setMode('idle');
        return;
      }

      const [lat, lng] = roadPoints[step];

      stopIndices.forEach((stop) => {
        if (!stop.triggered && step >= stop.idx) {
          stop.triggered = true;
          markChildBoardedBus(stop.childId);
        }
      });

      const anyBoarded = stopIndices.some((s) => s.triggered);
      let phase: 'to_pickup' | 'boarded_to_school' | 'arrived_school' =
        anyBoarded ? 'boarded_to_school' : 'to_pickup';

      if (step >= roadPoints.length - 1 && !arrivedTriggered) {
        arrivedTriggered = true;
        assignedChildren.forEach((c) => markChildReachedSchool(c.id));
        phase = 'arrived_school';
      }

      pushTelemetry(
        lat,
        lng,
        phase === 'arrived_school' ? 0 : 28,
        phase,
        'driver_road_broadcast'
      );
      step += 1;
    }, 550);
  };

  const handleSignOut = () => {
    stopBroadcasting();
    logoutDemo();
    router.push('/');
  };

  return (
    <div className="min-h-[100dvh] p-4 sm:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Driver Topbar (No cross-portal links) */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#F5D0E0] bg-white/90 px-5 py-3.5 shadow-sm backdrop-blur-md">
          <Logo href="/driver" showSubtext size="sm" />
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right text-xs">
              <p className="font-bold text-[#2D2D2D]">{driverName}</p>
              <p className="text-[#8B1A4A] font-medium">
                {busNo} &bull; {busRoute}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </header>

        <Card className="overflow-hidden border-[#E91E7B]/30">
          <div className="bg-gradient-to-r from-[#6B1038] via-[#8B1A4A] to-[#E91E7B] p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                  Dedicated Driver GPS Console
                </span>
                <h1 className="mt-2 font-heading text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <Bus className="h-5 w-5 text-pink-200" />
                  {busNo} &bull; {busRoute}
                </h1>
                <p className="mt-1 text-xs text-pink-100">
                  Collects <strong>all {assignedChildren.length} scheduled children</strong>{' '}
                  along your route to <strong>{schoolLocation.label}</strong>.
                </p>
              </div>
              <Badge
                variant={mode === 'idle' ? 'neutral' : 'success'}
                className="bg-white text-[#8B1A4A] border-0"
              >
                {mode === 'gps'
                  ? 'LIVE DEVICE GPS ACTIVE'
                  : mode === 'road_broadcast'
                  ? 'LIVE MULTI-STOP ROUTE'
                  : 'Standby'}
              </Badge>
            </div>
          </div>

          <CardHeader className="sr-only">
            <CardTitle>Driver GPS Controls</CardTitle>
          </CardHeader>

          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="gradient"
                size="lg"
                onClick={startRealGps}
                disabled={mode === 'gps'}
                className="min-h-[48px]"
              >
                <Crosshair className="h-4 w-4" />
                Stream My Real Phone GPS
              </Button>

              <Button
                variant="default"
                size="lg"
                onClick={startAllChildrenRoadDrive}
                disabled={
                  loadingRoad ||
                  mode === 'road_broadcast' ||
                  assignedChildren.length === 0
                }
                className="min-h-[48px]"
              >
                {loadingRoad ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="h-4 w-4" />
                )}
                Start Route (Collect All Children)
              </Button>
            </div>

            {mode !== 'idle' && (
              <Button
                variant="outline"
                size="md"
                onClick={stopBroadcasting}
                className="w-full min-h-[44px] border-red-200 text-red-600 hover:bg-red-50"
              >
                <Square className="h-4 w-4" />
                Stop GPS Broadcast
              </Button>
            )}

            {errorMsg && (
              <p className="rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-200">
                {errorMsg}
              </p>
            )}

            {currentCoords && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-1">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Radio className="h-4 w-4 text-emerald-600 animate-pulse" />
                    Broadcasting Live Bus Coordinates
                  </span>
                  <span>Updated: {lastSent}</span>
                </div>
                <p className="font-mono">
                  Lat: {currentCoords.lat.toFixed(5)} &bull; Lng:{' '}
                  {currentCoords.lng.toFixed(5)} &bull; Speed: {currentCoords.speed} km/h
                </p>
              </div>
            )}

            <div className="space-y-2.5 border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Student Pickup Manifest ({assignedChildren.length} Stops)
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    assignedChildren.forEach((c) => resetChildJourney(c.id))
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Route
                </Button>
              </div>

              <div className="space-y-2.5">
                {assignedChildren.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#F5C2D7] bg-[#FFF7FA] p-4 text-xs space-y-3">
                    {children.length === 0 ? (
                      <p className="text-[#6B7280] text-center py-2">
                        No students are registered in the portal yet. Once a parent
                        registers a child for Bus <strong>{busNo}</strong> (Route{' '}
                        <strong>{busRoute}</strong>), their pickup stop will appear
                        here.
                      </p>
                    ) : (
                      <>
                        <p className="text-[#8B1A4A] font-medium">
                          No registered students currently match Bus{' '}
                          <strong>{busNo}</strong> (Route <strong>{busRoute}</strong>).
                          Assign any registered student below to add them to this bus:
                        </p>
                        <div className="space-y-2">
                          {children.map((child) => (
                            <div
                              key={child.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#F5D0E0] bg-white p-3"
                            >
                              <div>
                                <p className="font-bold text-[#2D2D2D]">
                                  {child.name} ({child.grade})
                                </p>
                                <p className="text-[11px] text-[#6B7280]">
                                  Current Bus: {child.busNo || 'None'} &bull;{' '}
                                  {child.busRoute || 'No route'} &bull; Stop:{' '}
                                  {child.pickupLocation.label}
                                </p>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="gradient"
                                onClick={() =>
                                  updateChild(child.id, { busNo, busRoute })
                                }
                              >
                                Assign to Bus {busNo}
                              </Button>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  assignedChildren.map((child, idx) => (
                    <div
                      key={child.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#8B1A4A] flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#E91E7B]" />
                          Stop {idx + 1}: {child.name} ({child.grade})
                        </p>
                        <p className="text-[#6B7280] mt-0.5">
                          {child.pickupLocation.label} &bull; To: {child.school}
                        </p>
                        <p className="text-[11px] text-[#8B1A4A]/80 mt-0.5">
                          Parent: {child.emergencyContactName} ({child.emergencyContact})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Badge
                          variant={
                            child.status === 'on_bus'
                              ? 'success'
                              : child.status === 'at_school'
                              ? 'info'
                              : 'neutral'
                          }
                        >
                          {child.status === 'on_bus'
                            ? 'Boarded Bus'
                            : child.status === 'at_school'
                            ? 'Reached School'
                            : 'Waiting'}
                        </Badge>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={child.status !== 'at_home'}
                          onClick={() => markChildBoardedBus(child.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Boarded
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={child.status === 'at_school'}
                          onClick={() => markChildReachedSchool(child.id)}
                        >
                          <School className="h-3.5 w-3.5 text-[#8B1A4A]" />
                          Reached School
                        </Button>
                      </div>
                    </div>
                  ))
                )}

                {assignedChildren.length > 0 && unassignedChildren.length > 0 && (
                  <details className="rounded-2xl border border-[#F5D0E0] bg-white p-3 text-xs">
                    <summary className="cursor-pointer font-semibold text-[#8B1A4A]">
                      Other Registered Students ({unassignedChildren.length}) — assign to
                      this bus if needed
                    </summary>
                    <div className="mt-2.5 space-y-2">
                      {unassignedChildren.map((child) => (
                        <div
                          key={child.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#FFF7FA] p-2.5"
                        >
                          <div>
                            <p className="font-semibold text-[#2D2D2D]">
                              {child.name} ({child.grade})
                            </p>
                            <p className="text-[11px] text-[#6B7280]">
                              Bus: {child.busNo || 'None'} &bull; {child.busRoute || '—'}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateChild(child.id, { busNo, busRoute })
                            }
                          >
                            Assign to Bus {busNo}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>

              <p className="text-[11px] text-[#6B7280] flex items-center gap-1 pt-1">
                <Phone className="h-3 w-3" /> Assigned Driver: {driverName} ({driverPhone})
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
