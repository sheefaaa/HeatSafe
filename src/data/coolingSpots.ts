export type CoolingSpot = {
  id: string;
  name: string;
  type: 'Cooling centre' | 'Library' | 'Community centre' | 'Shaded park';
  address: string;
  hours: string;
  distanceKm: number;
  notes: string;
  latitude: number;
  longitude: number;
  bearing: number; // degrees clockwise from north, relative to user
};

export type SpotResult = {
  spots: CoolingSpot[];
  source: 'OpenStreetMap' | 'Nearby search links' | 'Demo';
  centerLabel: string;
};

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingDegrees(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  return (Math.atan2(y, x) * 180) / Math.PI + 360;
}

export function openInMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

/** Query real nearby cooling-friendly public places anywhere in the world. */
export async function fetchNearbyCoolingSpots(
  latitude: number,
  longitude: number,
  centerLabel: string
): Promise<SpotResult> {
  const query =
    `[out:json][timeout:8];` +
    `(` +
    `node["amenity"~"^(library|community_centre|cooling_center)$"](around:6000,${latitude},${longitude});` +
    `way["amenity"~"^(library|community_centre|cooling_center)$"](around:6000,${latitude},${longitude});` +
    `node["leisure"="park"](around:6000,${latitude},${longitude});` +
    `way["leisure"="park"](around:6000,${latitude},${longitude});` +
    `);` +
    `out center 40;`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('Overpass unavailable');
    const data = (await response.json()) as { elements?: OverpassElement[] };
    const elements = data.elements ?? [];

    const spots: CoolingSpot[] = [];
    for (const el of elements) {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      const tags = el.tags ?? {};
      if (lat == null || lon == null || !tags.name) continue;

      const amenity = tags.amenity ?? '';
      const type: CoolingSpot['type'] =
        amenity === 'cooling_center'
          ? 'Cooling centre'
          : amenity === 'library'
            ? 'Library'
            : amenity === 'community_centre'
              ? 'Community centre'
              : 'Shaded park';

      const addressParts = [
        tags['addr:housenumber'],
        tags['addr:street'],
        tags['addr:city'],
      ].filter(Boolean);
      const address = addressParts.length
        ? addressParts.join(' ')
        : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

      spots.push({
        id: `${el.type}-${el.id}`,
        name: tags.name,
        type,
        address,
        hours: tags.opening_hours ?? 'Check venue hours',
        distanceKm: haversineKm(latitude, longitude, lat, lon),
        notes: tags['wheelchair'] === 'yes' ? 'Step-free access reported' : 'Public indoor/outdoor space',
        latitude: lat,
        longitude: lon,
        bearing: bearingDegrees(latitude, longitude, lat, lon),
      });
    }

    const priority: Record<CoolingSpot['type'], number> = {
      'Cooling centre': 0,
      Library: 1,
      'Community centre': 2,
      'Shaded park': 3,
    };
    spots.sort((a, b) => priority[a.type] - priority[b.type] || a.distanceKm - b.distanceKm);

    if (spots.length > 0) {
      return { spots: spots.slice(0, 8), source: 'OpenStreetMap', centerLabel };
    }
  } catch {
    // Offline / rate-limited: fall back to global search links.
  } finally {
    clearTimeout(timeout);
  }

  return { spots: fallbackSearchSpots(latitude, longitude, centerLabel), source: 'Nearby search links', centerLabel };
}

/** Works in any country with no hardcoded city data — opens real nearby Maps searches. */
export function fallbackSearchSpots(
  latitude: number,
  longitude: number,
  centerLabel: string
): CoolingSpot[] {
  const here = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const templates: {
    name: string;
    type: CoolingSpot['type'];
    query: string;
    notes: string;
  }[] = [
    { name: 'Nearest cooling centre', type: 'Cooling centre', query: 'cooling centre near ' + here, notes: 'City-run cooling spaces during heat alerts' },
    { name: 'Nearest public library', type: 'Library', query: 'public library near ' + here, notes: 'Usually air-conditioned with drinking water' },
    { name: 'Nearest community centre', type: 'Community centre', query: 'community center near ' + here, notes: 'Indoor rest and water access' },
    { name: 'Nearest shaded park', type: 'Shaded park', query: 'shaded park near ' + here, notes: 'Best before late morning; bring water' },
  ];

  return templates.map((t, index) => ({
    id: `fallback-${index}`,
    name: t.name,
    type: t.type,
    address: t.query,
    hours: 'Open in Maps for hours',
    distanceKm: 0,
    notes: t.notes,
    latitude,
    longitude,
    bearing: (index * 90 + 45) % 360,
  }));
}
