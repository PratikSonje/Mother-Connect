import { NextRequest, NextResponse } from 'next/server';
import { haversineDistanceKm } from '@/lib/utils';

export interface GeocodePlace {
  display_name: string;
  lat: string;
  lon: string;
  isSchool?: boolean;
}

const MUMBAI_SCHOOLS: Array<{ name: string; area: string; lat: number; lng: number }> = [
  { name: 'Dhirubhai Ambani International School', area: 'BKC, Bandra East, Mumbai', lat: 19.0644, lng: 72.8673 },
  { name: 'The Cathedral & John Connon School', area: 'Fort, Mumbai', lat: 18.9349, lng: 72.8317 },
  { name: 'Bombay Scottish School', area: 'Mahim West, Mumbai', lat: 19.0355, lng: 72.8394 },
  { name: 'Bombay Scottish School', area: 'Powai, Mumbai', lat: 19.1206, lng: 72.9096 },
  { name: 'Jamnabai Narsee School', area: 'JVPD Scheme, Juhu, Mumbai', lat: 19.1048, lng: 72.8336 },
  { name: 'Don Bosco High School', area: 'Matunga East, Mumbai', lat: 19.0247, lng: 72.8559 },
  { name: "St. Xavier's High School", area: 'Fort, Mumbai', lat: 18.9432, lng: 72.8319 },
  { name: 'R.N. Podar School', area: 'Santacruz West, Mumbai', lat: 19.0825, lng: 72.8371 },
  { name: 'Lilavatibai Podar High School', area: 'Santacruz West, Mumbai', lat: 19.0837, lng: 72.8384 },
  { name: 'Podar International School', area: 'Powai, Mumbai', lat: 19.1188, lng: 72.9056 },
  { name: 'Podar International School', area: 'Nerul, Navi Mumbai', lat: 19.0338, lng: 73.0169 },
  { name: 'Oberoi International School', area: 'Goregaon East, Mumbai', lat: 19.1679, lng: 72.8742 },
  { name: 'Oberoi International School', area: 'JVLR, Jogeshwari East, Mumbai', lat: 19.1371, lng: 72.8888 },
  { name: 'Hiranandani Foundation School', area: 'Powai, Mumbai', lat: 19.1179, lng: 72.9082 },
  { name: 'Campion School', area: 'Cooperage, Colaba, Mumbai', lat: 18.9255, lng: 72.8305 },
  { name: 'Arya Vidya Mandir', area: 'Bandra West, Mumbai', lat: 19.0598, lng: 72.8312 },
  { name: 'Utpal Shanghvi Global School', area: 'Juhu, Mumbai', lat: 19.1086, lng: 72.8351 },
  { name: "Children's Academy", area: 'Malad East, Mumbai', lat: 19.1893, lng: 72.8608 },
  { name: 'Thakur Public School', area: 'Kandivali East, Mumbai', lat: 19.2059, lng: 72.8726 },
  { name: 'Ryan International School', area: 'Goregaon East, Mumbai', lat: 19.1674, lng: 72.8655 },
  { name: 'Ryan International School', area: 'Chembur, Mumbai', lat: 19.0566, lng: 72.8998 },
  { name: 'St. Stanislaus High School', area: 'Bandra West, Mumbai', lat: 19.0558, lng: 72.8308 },
  { name: 'Greenlawns High School', area: 'Breach Candy, Mumbai', lat: 18.9699, lng: 72.8056 },
  { name: 'Kendriya Vidyalaya IIT', area: 'Powai, Mumbai', lat: 19.1334, lng: 72.9133 },
  { name: 'Delhi Public School', area: 'Nerul, Navi Mumbai', lat: 19.0195, lng: 73.0149 },
  { name: 'Smt. Sulochanadevi Singhania School', area: 'Thane West, MMR', lat: 19.2089, lng: 72.9633 },
];

const OSM_HEADERS = {
  'User-Agent': 'MomsConnectSchoolSafety/1.0 (https://momsconnect.local)',
  Accept: 'application/json',
  'Accept-Language': 'en',
};

function matchesCuratedSchools(query: string): GeocodePlace[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const genericSchoolQuery =
    q === 'mumbai' ||
    q.includes('school in mumbai') ||
    q.includes('schools in mumbai') ||
    q.includes('mumbai school');

  const matches = MUMBAI_SCHOOLS.filter((s) => {
    if (genericSchoolQuery) return true;
    const hay = `${s.name} ${s.area}`.toLowerCase();
    return q
      .split(/\s+/)
      .filter((w) => w.length >= 2 && w !== 'school' && w !== 'in')
      .every((word) => hay.includes(word));
  });

  return matches.slice(0, 12).map((s) => ({
    display_name: `${s.name}, ${s.area}`,
    lat: String(s.lat),
    lon: String(s.lng),
    isSchool: true,
  }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'search';

  if (action === 'reverse') {
    const lat = Number(searchParams.get('lat'));
    const lon = Number(searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json({ label: 'Invalid coordinates' }, { status: 400 });
    }

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=17&addressdetails=1`,
        { headers: OSM_HEADERS, signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = await res.json();
        const label =
          data?.display_name?.split(',').slice(0, 3).join(',').trim() ||
          `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
        return NextResponse.json({ label });
      }
    } catch {
      // fallback below
    }
    return NextResponse.json({
      label: `Pinned Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    });
  }

  if (action === 'nearby-schools') {
    const rawLat = Number(searchParams.get('lat'));
    const rawLon = Number(searchParams.get('lon'));
    const isValid = Number.isFinite(rawLat) && Number.isFinite(rawLon) && !(rawLat === 20.5937 && rawLon === 78.9629);
    const lat = isValid ? rawLat : 19.076;
    const lon = isValid ? rawLon : 72.8777;

    const results: GeocodePlace[] = [];

    // Include nearby curated Mumbai schools within 18 km
    for (const s of MUMBAI_SCHOOLS) {
      if (haversineDistanceKm(lat, lon, s.lat, s.lng) <= 18) {
        results.push({
          display_name: `${s.name}, ${s.area}`,
          lat: String(s.lat),
          lon: String(s.lng),
          isSchool: true,
        });
      }
    }

    // Fetch live OpenStreetMap schools within 5 km via Overpass API
    try {
      const overpassQuery = `[out:json][timeout:6];(node["amenity"="school"](around:5000,${lat},${lon});way["amenity"="school"](around:5000,${lat},${lon}););out center 20;`;
      const ovRes = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          ...OSM_HEADERS,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: AbortSignal.timeout(6000),
      });
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        const elements = Array.isArray(ovData?.elements) ? ovData.elements : [];
        for (const el of elements) {
          const name = el?.tags?.name;
          const elLat = el?.lat ?? el?.center?.lat;
          const elLon = el?.lon ?? el?.center?.lon;
          if (!name || typeof elLat !== 'number' || typeof elLon !== 'number') {
            continue;
          }
          const suburb = el?.tags?.['addr:suburb'] || el?.tags?.['addr:city'] || '';
          results.push({
            display_name: suburb ? `${name}, ${suburb}` : String(name),
            lat: String(elLat),
            lon: String(elLon),
            isSchool: true,
          });
        }
      }
    } catch {
      // Overpass unavailable; curated schools still returned
    }

    // Deduplicate by coordinate proximity / name
    const unique: GeocodePlace[] = [];
    for (const item of results) {
      const dup = unique.some(
        (u) =>
          u.display_name.toLowerCase() === item.display_name.toLowerCase() ||
          haversineDistanceKm(
            Number(u.lat),
            Number(u.lon),
            Number(item.lat),
            Number(item.lon)
          ) < 0.08
      );
      if (!dup) unique.push(item);
    }

    return NextResponse.json({
      results: unique.slice(0, 25),
      center: { lat, lng: lon },
    });
  }

  // Default: Search query
  const rawQuery = (searchParams.get('q') || '').trim().slice(0, 160);
  if (!rawQuery) {
    return NextResponse.json({ results: [] });
  }

  const combined: GeocodePlace[] = [...matchesCuratedSchools(rawQuery)];

  // 1. Nominatim search (server-side with compliant User-Agent)
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=8&q=${encodeURIComponent(
        rawQuery
      )}`,
      { headers: OSM_HEADERS, signal: AbortSignal.timeout(5000) }
    );
    if (nomRes.ok) {
      const nomData = await nomRes.json();
      if (Array.isArray(nomData)) {
        for (const item of nomData) {
          if (item?.display_name && item?.lat && item?.lon) {
            combined.push({
              display_name: String(item.display_name),
              lat: String(item.lat),
              lon: String(item.lon),
              isSchool:
                item?.type === 'school' ||
                String(item.display_name).toLowerCase().includes('school'),
            });
          }
        }
      }
    }
  } catch {
    // fallback to Photon below
  }

  // 2. Photon OSM geocoder (fast, great for Indian POIs & Mumbai schools, biased toward Mumbai)
  if (combined.length < 6) {
    try {
      const phRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(
          rawQuery
        )}&limit=8&lat=19.076&lon=72.8777`,
        { headers: OSM_HEADERS, signal: AbortSignal.timeout(5000) }
      );
      if (phRes.ok) {
        const phData = await phRes.json();
        const features = Array.isArray(phData?.features) ? phData.features : [];
        for (const f of features) {
          const props = f?.properties || {};
          const coords = f?.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) continue;
          if (props.country && props.country !== 'India') continue;
          const parts = [
            props.name,
            props.street,
            props.district || props.locality,
            props.city || props.county,
            props.state,
          ].filter(Boolean);
          if (parts.length === 0) continue;
          combined.push({
            display_name: parts.join(', '),
            lat: String(coords[1]),
            lon: String(coords[0]),
            isSchool:
              props.osm_value === 'school' ||
              String(props.name || '').toLowerCase().includes('school'),
          });
        }
      }
    } catch {
      // ignore if unreachable
    }
  }

  // Deduplicate closely matching results
  const deduped: GeocodePlace[] = [];
  for (const r of combined) {
    const dup = deduped.some(
      (u) =>
        u.display_name.toLowerCase() === r.display_name.toLowerCase() ||
        haversineDistanceKm(
          Number(u.lat),
          Number(u.lon),
          Number(r.lat),
          Number(r.lon)
        ) < 0.05
    );
    if (!dup) deduped.push(r);
  }

  return NextResponse.json({ results: deduped.slice(0, 12) });
}
