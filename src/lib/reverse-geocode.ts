const geocodeCache = new Map<string, string>();

export function isRawCoordinateAddress(address?: string | null): boolean {
  if (!address) return true;
  const trimmed = address.trim();
  if (!trimmed) return true;
  return (
    /^Lat\s+[-\d.]+,\s*Lng\s+[-\d.]+$/i.test(trimmed) ||
    /^Current GPS Location$/i.test(trimmed) ||
    /^[-\d.]+,\s*[-\d.]+$/.test(trimmed)
  );
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<string> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = geocodeCache.get(key);
  if (cached) return cached;

  const fallback = `Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1&accept-language=en`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "DustbinTracker/1.0",
      },
    });

    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        neighbourhood?: string;
        suburb?: string;
        quarter?: string;
        city_district?: string;
        city?: string;
        town?: string;
        village?: string;
      };
    };

    const a = data.address;
    const parts = [
      a?.neighbourhood || a?.quarter || a?.road,
      a?.suburb || a?.city_district,
      a?.city || a?.town || a?.village,
    ].filter((v, idx, arr): v is string => Boolean(v) && arr.indexOf(v) === idx);

    const formatted =
      parts.length > 0
        ? parts.slice(0, 2).join(", ")
        : data.display_name
        ? data.display_name.split(",").slice(0, 2).join(",").trim()
        : fallback;

    geocodeCache.set(key, formatted);
    return formatted;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
