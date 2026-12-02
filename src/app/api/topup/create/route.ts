import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { getSettings } from "@/lib/settings";
import { getGeoFromHeaders } from "@/lib/geo";
import { formatIDR, newId, nowIso } from "@/lib/utils";

const schema = z.object({
  amount: z.coerce.number({ invalid_type_error: "Nominal harus angka" }).int().positive("Nominal harus lebih dari 0"),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Nominal topup tidak valid." },
      { status: 400 },
    );
  }

  const settings = await getSettings();
  if (parsed.data.amount < settings.min_topup) {
    return NextResponse.json(
      { success: false, error: `Minimal topup adalah ${formatIDR(settings.min_topup)}.` },
      { status: 400 },
    );
  }

  const id = newId("TOP");
  const geo = getGeoFromHeaders();

  await redis.hset(keys.topup(id), {
    id,
    user_email: session.user.email,
    user_name: session.user.name ?? "",
    amount_claimed: String(parsed.data.amount),
    proof_url: "",
    status: "pending",
    created_at: nowIso(),
    verified_at: "",
    verified_by: "",
    note: "",
    city: geo.city,
    country: geo.country,
    ip: geo.ip,
    maps_url: geo.mapsUrl,
  });
  await redis.sadd(keys.topupsPending, id);
  await redis.sadd(keys.topupsIndex, id);
  await redis.sadd(keys.topupsByUser(session.user.email), id);

  return NextResponse.json({
    success: true,
    data: { id, amount: parsed.data.amount, status: "pending" },
  });
}
