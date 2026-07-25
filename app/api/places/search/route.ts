import { NextResponse } from "next/server";

// Port Harcourt city center — used as a location bias so results favor
// the actual city instead of similarly-named places elsewhere in Nigeria.
const PH_LAT = 4.8156;
const PH_LNG = 7.0498;
const BIAS_RADIUS_METERS = 25000; // ~25km covers PH + surrounding areas

const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY;

export async function POST(req: Request) {
    try {
        const { query } = await req.json();

        if (!query || query.length < 3) {
            return NextResponse.json([]);
        }

        // Fallback to the old free OpenStreetMap search if no Google key is
        // configured yet, so the site keeps working either way.
        if (!GOOGLE_KEY) {
            return NextResponse.json(await searchOSM(query));
        }

        const results = await searchGoogle(query);
        return NextResponse.json(results);
    } catch (err: any) {
        console.error("PLACES SEARCH ERROR:", err?.message || err);
        return NextResponse.json([]);
    }
}

async function searchGoogle(query: string) {
    // Places API (New) — Text Search, biased toward Port Harcourt.
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": GOOGLE_KEY as string,
            "X-Goog-FieldMask": "places.formattedAddress,places.location,places.displayName",
        },
        body: JSON.stringify({
            textQuery: `${query}, Port Harcourt, Nigeria`,
            locationBias: {
                circle: {
                    center: { latitude: PH_LAT, longitude: PH_LNG },
                    radius: BIAS_RADIUS_METERS,
                },
            },
            regionCode: "NG",
        }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        console.error("GOOGLE PLACES ERROR:", data?.error?.message || data);
        // Fall back to the free option rather than showing nothing at all.
        return searchOSM(query);
    }

    const places = Array.isArray(data?.places) ? data.places : [];

    return places.map((p: any) => ({
        label: p.formattedAddress || p.displayName?.text || query,
        lat: Number(p.location?.latitude),
        lng: Number(p.location?.longitude),
    }));
}

// Old free option — kept as a fallback so the site never shows a fully
// empty dropdown even if the Google key is missing or a request fails.
const PH_VIEWBOX = "6.85,4.95,7.15,4.70"; // left,top,right,bottom (lon,lat)

async function searchOSM(query: string) {
    const url =
        `https://nominatim.openstreetmap.org/search?format=json` +
        `&q=${encodeURIComponent(query)}` +
        `&viewbox=${PH_VIEWBOX}` +
        `&countrycodes=ng` +
        `&limit=10`;

    const res = await fetch(url, { headers: { "User-Agent": "MoridamBakes/1.0" } });
    const data = await res.json().catch(() => []);

    let results = (data || []).map((p: any) => ({
        label: p.display_name,
        lat: Number(p.lat),
        lng: Number(p.lon),
    }));

    if (results.length === 0) {
        const fallbackUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            query + ", Port Harcourt, Nigeria"
        )}&limit=5`;
        const fallbackRes = await fetch(fallbackUrl, { headers: { "User-Agent": "MoridamBakes/1.0" } });
        const fallbackData = await fallbackRes.json().catch(() => []);
        results = (fallbackData || []).map((p: any) => ({
            label: p.display_name,
            lat: Number(p.lat),
            lng: Number(p.lon),
        }));
    }

    return results;
}
