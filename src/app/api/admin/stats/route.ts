import { NextResponse } from "next/server";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { safeNumber } from "@/lib/utils";
import type { OrderRecord, TopupRecord } from "@/types";

export async function GET() {
  const session = await auth();
  if (!session?.user?.email || !isOwnerEmail(session.user.email)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const [totalUsers, pendingTopups, activeOrders, orderIds, topupIds] = await Promise.all([
    redis.scard(keys.usersIndex),
    redis.scard(keys.topupsPending),
    redis.scard(keys.ordersActive),
    redis.smembers(keys.ordersIndex),
    redis.smembers(keys.topupsIndex),
  ]);

  const orders = (
    await Promise.all(orderIds.map((id) => redis.hgetall<OrderRecord>(keys.order(id))))
  ).filter((o): o is OrderRecord => Boolean(o && o.id));
  const topups = (
    await Promise.all(topupIds.map((id) => redis.hgetall<TopupRecord>(keys.topup(id))))
  ).filter((t): t is TopupRecord => Boolean(t && t.id));

  const today = new Date().toISOString().slice(0, 10);
  const ordersToday = orders.filter((o) => o.created_at?.slice(0, 10) === today).length;
  const completedOrders = orders.filter((o) => o.status === "COMPLETED").length;
  const revenue = topups
    .filter((t) => t.status === "approved")
    .reduce((sum, t) => sum + safeNumber(t.amount_claimed), 0);

  return NextResponse.json({
    success: true,
    data: {
      total_users: totalUsers,
      pending_topups: pendingTopups,
      active_orders: activeOrders,
      orders_today: ordersToday,
      completed_orders: completedOrders,
      revenue_approved_topup: revenue,
      provider_balance: null,
      provider_balance_note:
        "Endpoint saldo provider tidak terdokumentasi di RuangOTP; tampilkan manual dari dashboard RuangOTP.",
    },
  });
      }
