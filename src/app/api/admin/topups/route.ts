import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { processTopupDecision } from "@/lib/telegram";
import type { TopupRecord } from "@/types";

async function requireOwner() {
  const session = await auth();
  if (!session?.user?.email) return null;
  if (!isOwnerEmail(session.user.email)) return null;
  return session;
}

export async function GET(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const status = req.nextUrl.searchParams.get("status");
  let ids: string[];
  if (status === "pending") {
    ids = await redis.smembers(keys.topupsPending);
  } else {
    ids = await redis.smembers(keys.topupsIndex);
  }

  const items = (await Promise.all(ids.map((id) => redis.hgetall<TopupRecord>(keys.topup(id))))).filter(
    (t): t is TopupRecord => Boolean(t && t.id),
  );
  const filtered = status && status !== "all" ? items.filter((t) => t.status === status) : items;
  filtered.sort((a, b) => (b.created_at > a.created_at ? 1 : -1));

  return NextResponse.json({ success: true, data: filtered });
}

const postSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["approve", "reject"]),
});

export async function POST(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const parsed = postSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Payload tidak valid." }, { status: 400 });
  }

  const result = await processTopupDecision(parsed.data.id, parsed.data.action);
  return NextResponse.json({ success: result.ok, data: result });
                                                             }
