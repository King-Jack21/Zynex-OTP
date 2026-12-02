import { NextResponse } from "next/server";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { nowIso } from "@/lib/utils";
import type { OrderRecord } from "@/types";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const order = await redis.hgetall<OrderRecord>(keys.order(params.id));
  if (!order) return NextResponse.json({ success: false, error: "Order tidak ditemukan." }, { status: 404 });
  if (order.user_email !== session.user.email && !isOwnerEmail(session.user.email)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  await redis.hset(keys.order(params.id), { status: "COMPLETED", completed_at: nowIso() });
  await redis.srem(keys.ordersActive, params.id);

  return NextResponse.json({ success: true, data: { id: params.id, status: "COMPLETED" } });
                              }
