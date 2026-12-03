import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { lat, lon } = await req.json();

    if (!lat || !lon) {
      return NextResponse.json({ success: false, error: "Koordinat tidak valid" }, { status: 400 });
    }

    // Update data user di Redis
    await redis.hset(keys.user(session.user.email), {
      lat: String(lat),
      lon: String(lon),
      // Tandain kalau ini lokasi GPS akurat, bukan cuma IP
      location_type: "gps", 
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
