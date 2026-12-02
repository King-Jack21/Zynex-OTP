import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { checkStatus } from "@/lib/ruangotp";
import { nowIso } from "@/lib/utils";
import { isOwnerEmail } from "@/auth";
import type { OrderRecord } from "@/types";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const order = await redis.hgetall<OrderRecord>(keys.order(params.id));
  if (!order) {
    return Response.json({ success: false, error: "Order tidak ditemukan." }, { status: 404 });
  }
  if (order.user_email !== session.user.email && !isOwnerEmail(session.user.email)) {
    return Response.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  if (order.provider_order_id && (order.status === "WAIT_CODE" || order.status === "PENDING")) {
    try {
      const remote = await checkStatus(order.provider_order_id);
      const patch: Record<string, string> = {};
      if (remote.otpCode && !order.otp_code) patch.otp_code = remote.otpCode;
      if (remote.phone) patch.phone_number = remote.phone;
      if (remote.status === "completed" || remote.status === "success") {
        patch.status = "COMPLETED";
        patch.completed_at = nowIso();
        await redis.srem(keys.ordersActive, params.id);
      }
      if (remote.status === "cancelled" || remote.status === "canceled") {
        patch.status = "CANCELLED";
        await redis.srem(keys.ordersActive, params.id);
      }
      if (Object.keys(patch).length > 0) await redis.hset(keys.order(params.id), patch);
    } catch (err) {
      console.error("[orders/status] provider check error:", err);
    }
  }

  const fresh = await redis.hgetall<OrderRecord>(keys.order(params.id));
  return Response.json({ success: true, data: fresh });
                         }
