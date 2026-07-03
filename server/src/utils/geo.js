// City → coordinates (free Nominatim/OSM geocoder) + distance math for
// max-distance matching. Geocoding is best-effort: a profile keeps a null
// location when the geocoder is off or finds nothing, and distance filters
// only apply when both sides have known coordinates (fail open, so an
// unlocated profile never empties someone's sky).

const geocodeUrl = () =>
  process.env.GEOCODE_API_URL || "https://nominatim.openstreetmap.org/search";
const remoteEnabled = () => process.env.GEOCODE_REMOTE !== "off";

export const geocodeCity = async (city) => {
  if (!city?.trim() || !remoteEnabled()) return null;
  try {
    const params = new URLSearchParams({ q: city, format: "json", limit: "1" });
    const res = await fetch(`${geocodeUrl()}?${params}`, {
      // Nominatim's usage policy requires an identifying User-Agent.
      headers: { "User-Agent": "amor-astral/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const [hit] = await res.json();
    if (!hit) return null;
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    return null;
  }
};

// Great-circle distance (haversine) between two {lat, lng} points, in km.
export const distanceKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

// A user's usable coordinates, or null when never/unsuccessfully geocoded.
export const locationOf = (u) =>
  u.location && Number.isFinite(u.location.lat) && Number.isFinite(u.location.lng)
    ? u.location
    : null;

// Mutual check: the pair must sit within the tighter of the two caps.
// No caps set, or either side unlocated → no filtering.
export const withinDistance = (me, other) => {
  const caps = [me.maxDistanceKm, other.maxDistanceKm].filter(
    (k) => Number.isFinite(k) && k > 0
  );
  if (caps.length === 0) return true;
  const a = locationOf(me);
  const b = locationOf(other);
  if (!a || !b) return true;
  return distanceKm(a, b) <= Math.min(...caps);
};
