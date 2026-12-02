import { createHmac } from "crypto";
import { redis, keys } from "@/lib/redis";
import type { OrderRecord } from "@/types";

/**
 * Provider push webhook. Verify HMAC-SHA256 of the raw body against
 * x-ruangotp-signature using RUANGOTP_WEBHOOK_SECRET. If the secret env var
 * is unset the route answers 200 without processing (public endpoint must
 * not crash).
 */
export async function POST(req: Request) {
  const secret = process.env.RUANGOTP_WEBHOOK_SECRET;
  if (!secret) {
    return Response.json({ success: true, skipped: true, reason: "RUANGOTP_WEBHOOK_SECRET belum di-set." });
  }

  const raw = await req.text();
  const signature = req.headers.get("x-ruangotp-signature") ?? "";
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  if (signature !== expected) {
    return Response.json({ success: false, error: "Invalid signature" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ success: false, error: "Invalid JSON" }, { status: 400 });
  }

  const data = (body.data ?? body) as Record<string, unknown>;
  const providerOrderId = String(data.order_id ?? data.orderId ?? data.id ?? "");
  const otpCode = String(data.code ?? data.otp ?? data.otp_code ?? data.sms ?? "");
  const phone = String(data.phone ?? data.number ?? "");
  const providerStatus = String(data.status ?? data.state ?? "");

  if (providerOrderId) {
    const activeIds = await redis.smembers(keys.ordersActive);
    for (const id of activeIds) {
      const order = await redis.hgetall<OrderRecord>(keys.order(id));
      if (order && order.provider_order_id === providerOrderId) {
        const patch: Record<string, string> = {};
        if (otpCode && !order.otp_code) patch.otp_code = otpCode;
        if (phone) patch.phone_number = phone;
        if (providerStatus === "completed" || providerStatus === "success") {
          patch.status = "COMPLETED";
          patch.completed_at = new Date().toISOString();
          await redis.srem(keys.ordersActive, id);
        }
        if (Object.keys(patch).length) await redis.hset(keys.order(id), patch);
        break;
      }
    }
  }

  return Response.json({ success: true });
}
