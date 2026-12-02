import { NextResponse } from "next/server";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { cancelOrder } from "@/lib/ruangotp";
import { newId, nowIso, safeNumber } from "@/lib/utils";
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
  if (order.status !== "WAIT_CODE" && order.status !== "PENDING") {
    return NextResponse.json({ success: false, error: `Order berstatus ${order.status}, tidak bisa dibatalkan.` }, { status: 400 });
  }

  if (order.provider_order_id) {
    try {
      await cancelOrder(order.provider_order_id);
    } catch (err) {
      console.error("[orders/cancel] provider cancel error:", err);
    }
  }

  const refund = safeNumber(order.price_sell);
  await redis.hincrbyfloat(keys.user(order.user_email), "balance", refund);
  const balanceAfter = safeNumber(await redis.hget(keys.user(order.user_email), "balance"));
  const txId = newId("TXN");
  await redis.hset(keys.transaction(txId), {
    id: txId,
    user_email: order.user_email,
    type: "refund",
    amount: String(refund),
    balance_after: String(balanceAfter),
    reference: order.id,
    note: "Refund pembatalan order",
    created_at: nowIso(),
  });
  await redis.sadd(keys.transactionsByUser(order.user_email), txId);

  await redis.hset(keys.order(params.id), { status: "CANCELLED" });
  await redis.srem(keys.ordersActive, params.id);

  return NextResponse.json({ success: true, data: { id: params.id, status: "CANCELLED", refund } });
    }
