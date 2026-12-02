import { headers } from "next/headers";

export interface GeoInfo {
  ip: string;
  city: string;
  country: string;
  lat: string;
  lon: string;
  mapsUrl: string;
}

function decodeHeader(value: string | null | undefined): string {
  if (!value) return "Unknown";
  const trimmed = value.trim().replace(/^"|"$/g, "");
  if (!trimmed) return "Unknown";
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}

/**
 * Reads Vercel edge geo headers. Locally (localhost) most headers are absent,
 * so fields fall back to "Unknown" instead of throwing.
 */
export function getGeoFromHeaders(): GeoInfo {
  const h = headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "Unknown";
  const city = decodeHeader(h.get("x-vercel-ip-city"));
  const country = decodeHeader(h.get("x-vercel-ip-country"));
  const lat = h.get("x-vercel-ip-latitude")?.trim() || "Unknown";
  const lon = h.get("x-vercel-ip-longitude")?.trim() || "Unknown";
  const coordsOk = lat !== "Unknown" && lon !== "Unknown";
  const mapsUrl = coordsOk
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
    : city !== "Unknown" && country !== "Unknown"
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city},${country}`)}`
      : "";
  return { ip, city, country, lat, lon, mapsUrl };
}
