'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { Crosshair, Loader2, MapPin, School, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GeoPoint } from '@/types';
import type { SchoolMapPin } from './LocationPickerMap';

const LocationPickerMap = dynamic(
  () => import('./LocationPickerMap').then((m) => m.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-52 w-full items-center justify-center rounded-xl border border-[#F3D9E5] bg-[#FFF7FA] text-xs text-[#8B1A4A]">
        Loading map picker...
      </div>
    ),
  }
);

interface GeocodeResult {
  display_name: string;
  lat: string;
  lon: string;
  isSchool?: boolean;
}

interface LocationPickerFieldProps {
  title: string;
  value: GeoPoint;
  onChange: (point: GeoPoint) => void;
  placeholder?: string;
  showNearbySchools?: boolean;
}

export function LocationPickerField({
  title,
  value,
  onChange,
  placeholder = 'Search any area, landmark, or school in India...',
  showNearbySchools = false,
}: LocationPickerFieldProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [results, setResults] = React.useState<GeocodeResult[]>([]);
  const [schoolPins, setSchoolPins] = React.useState<SchoolMapPin[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [loadingSchools, setLoadingSchools] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const [showMap, setShowMap] = React.useState(false);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = React.useState<number | null>(
    null
  );
  const [statusError, setStatusError] = React.useState('');

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `/api/geocode?action=reverse&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
      );
      if (!res.ok) throw new Error('Reverse geocode error');
      const data = (await res.json()) as { label?: string };
      return data.label || `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } catch {
      return `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    }
  };

  const handleUseCurrentGps = () => {
    setStatusError('');
    setGpsAccuracyMeters(null);
    if (!navigator.geolocation) {
      setStatusError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    let bestPos: GeolocationPosition | null = null;
    let settled = false;
    let watchId: number | null = null;

    const finalize = async (pos: GeolocationPosition) => {
      if (settled) return;
      settled = true;
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }

      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      const acc = Math.round(pos.coords.accuracy || 0);
      setGpsAccuracyMeters(acc);

      const label = await reverseGeocode(lat, lng);
      onChange({ label, lat, lng });
      setShowMap(true);
      setLocating(false);

      if (acc > 1000) {
        setStatusError(
          `Your device returned an approximate network/IP location (±${(
            acc / 1000
          ).toFixed(
            1
          )} km). Desktop browsers without GPS hardware often point to an ISP hub — search your exact area or click on the map to adjust the pin.`
        );
      }
    };

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
          bestPos = pos;
        }
        if (pos.coords.accuracy <= 100) {
          finalize(pos);
        }
      },
      (err) => {
        if (settled) return;
        settled = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        setStatusError(
          err.code === 1
            ? 'Location permission denied. Please search or click on the map below.'
            : 'Unable to fetch current GPS location. Search or pick on map.'
        );
        setShowMap(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );

    setTimeout(() => {
      if (!settled && bestPos) {
        finalize(bestPos);
      } else if (!settled) {
        settled = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        setStatusError(
          'GPS fix timed out. Please search your area or pick directly on the map.'
        );
        setShowMap(true);
        setLocating(false);
      }
    }, 3000);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setStatusError('');
    setSearching(true);
    try {
      const res = await fetch(
        `/api/geocode?action=search&q=${encodeURIComponent(searchQuery.trim())}`
      );
      if (!res.ok) throw new Error('Search failed');
      const data = (await res.json()) as { results?: GeocodeResult[] };
      const list = data.results || [];
      setResults(list);
      setSchoolPins(
        list
          .filter((r) => r.isSchool || showNearbySchools)
          .map((r) => ({
            label: r.display_name.split(',').slice(0, 2).join(',').trim(),
            lat: Number(parseFloat(r.lat).toFixed(6)),
            lng: Number(parseFloat(r.lon).toFixed(6)),
          }))
      );
      if (list.length > 0) {
        setShowMap(true);
      } else {
        setStatusError(
          'No matching location found. Try adding city name (e.g. "Podar School Mumbai") or click directly on the map.'
        );
      }
    } catch {
      setStatusError(
        'Could not reach location search. Try picking directly on the map.'
      );
      setShowMap(true);
    } finally {
      setSearching(false);
    }
  };

  const handleShowMumbaiSchools = async () => {
    setStatusError('');
    setLoadingSchools(true);
    setShowMap(true);
    try {
      const res = await fetch(
        `/api/geocode?action=nearby-schools&lat=${encodeURIComponent(value.lat)}&lon=${encodeURIComponent(value.lng)}`
      );
      if (!res.ok) throw new Error('Failed to load schools');
      const data = (await res.json()) as {
        results?: GeocodeResult[];
        center?: { lat: number; lng: number };
      };
      const list = data.results || [];
      setResults(list);
      setSchoolPins(
        list.map((r) => ({
          label: r.display_name.split(',').slice(0, 2).join(',').trim(),
          lat: Number(parseFloat(r.lat).toFixed(6)),
          lng: Number(parseFloat(r.lon).toFixed(6)),
        }))
      );
      if (list.length === 0) {
        setStatusError(
          'No school markers returned for this spot. Search by school name or tap on the map.'
        );
      }
    } catch {
      setStatusError('Unable to load school pins right now.');
    } finally {
      setLoadingSchools(false);
    }
  };

  const handleMapClick = async (
    lat: number,
    lng: number,
    presetLabel?: string
  ) => {
    const cleanLat = Number(lat.toFixed(6));
    const cleanLng = Number(lng.toFixed(6));
    setGpsAccuracyMeters(null);
    setStatusError('');
    const label = presetLabel || (await reverseGeocode(cleanLat, cleanLng));
    onChange({ label, lat: cleanLat, lng: cleanLng });
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-[#F3D9E5] bg-[#FFF7FA] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#8B1A4A] flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#E91E7B]" />
          {title}
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleUseCurrentGps}
            disabled={locating}
            className="h-7 px-2.5 text-[11px]"
          >
            {locating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Crosshair className="h-3 w-3 text-[#E91E7B]" />
            )}
            Use Current GPS
          </Button>
          {showNearbySchools && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleShowMumbaiSchools}
              disabled={loadingSchools}
              className="h-7 px-2.5 text-[11px]"
            >
              {loadingSchools ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <School className="h-3 w-3 text-[#8B1A4A]" />
              )}
              Mumbai / Nearby Schools
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowMap((s) => !s)}
            className="h-7 px-2.5 text-[11px] border border-gray-200 bg-white"
          >
            {showMap ? 'Hide Map' : 'Pick on Map'}
          </Button>
        </div>
      </div>

      {/* Selected location readout */}
      <div className="rounded-lg bg-white px-3 py-2 border border-[#F3D9E5] text-xs">
        <p className="font-semibold text-[#2D2D2D]">{value.label}</p>
        <p className="mt-0.5 text-[11px] font-mono text-[#6B7280]">
          GPS: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          {gpsAccuracyMeters !== null && (
            <span className="ml-2 font-sans text-[#8B1A4A]">
              (Accuracy:{' '}
              {gpsAccuracyMeters >= 1000
                ? `±${(gpsAccuracyMeters / 1000).toFixed(1)} km`
                : `±${gpsAccuracyMeters} m`}
              )
            </span>
          )}
        </p>
      </div>

      {/* Search anywhere in India / Mumbai schools */}
      <div className="flex gap-2">
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder={placeholder}
          className="h-9 text-xs bg-white"
        />
        <Button
          type="button"
          size="sm"
          variant="default"
          onClick={handleSearch}
          disabled={searching}
          className="h-9 shrink-0"
        >
          {searching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
          Find
        </Button>
      </div>

      {results.length > 0 && (
        <ul className="max-h-40 overflow-y-auto rounded-lg border border-[#F3D9E5] bg-white divide-y divide-gray-100 text-xs">
          {results.map((item, idx) => (
            <li key={`${item.lat}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  setGpsAccuracyMeters(null);
                  setStatusError('');
                  onChange({
                    label: item.display_name.split(',').slice(0, 3).join(',').trim(),
                    lat: Number(parseFloat(item.lat).toFixed(6)),
                    lng: Number(parseFloat(item.lon).toFixed(6)),
                  });
                  setResults([]);
                  setSearchQuery('');
                  setShowMap(true);
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#FFF0F5] transition-colors flex items-center gap-2"
              >
                {item.isSchool && (
                  <School className="h-3.5 w-3.5 shrink-0 text-[#E91E7B]" />
                )}
                <span>{item.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {statusError && (
        <p className="text-[11px] font-medium text-amber-700">{statusError}</p>
      )}

      {showMap && (
        <div className="space-y-1">
          <p className="text-[11px] text-[#6B7280]">
            Tap anywhere on the map (or tap a 🏫 school pin) to set the location:
          </p>
          <LocationPickerMap
            lat={value.lat}
            lng={value.lng}
            onPick={handleMapClick}
            schoolPins={schoolPins}
          />
        </div>
      )}
    </div>
  );
}
