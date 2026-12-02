import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { buyOtp, RuangError } from "@/lib/ruangotp";
import { getSettings } from "@/lib/settings";
import { newId, nowIso, roundUpHundred, safeNumber } from "@/lib/utils";
import type { TransactionType } from "@/types";

const schema = z.object({
  service: z.string().min(1, "service wajib diisi"),
  country: z.string().min(1, "country wajib diisi"),
  provider_id: z.string().min(1, "provider_id wajib diisi"),
  provider_price: z.number().positive("provider_price harus > 0"),
});

const ORDER_TTL_MINUTES = 15;

async function recordTxn(
  email: string,
  type: TransactionType,
  amount: number,
  reference: string,
  note: string,
): Promise<void> {
  const balanceAfter = safeNumber(await redis.hget(keys.user(email), "balance"));
  const txId = newId("TXN");
  await redis.hset(keys.transaction(txId), {
    id: txId,
    user_email: email,
    type,
    amount: String(amount),
    balance_after: String(balanceAfter),
    reference,
    note,
    created_at: nowIso(),
  });
  await redis.sadd(keys.transactionsByUser(email), txId);
}

/** Atomic compare-and-debit via Lua so concurrent orders cannot overdraw. */
const DEBIT_SCRIPT = `
local b = tonumber(redis.call('HGET', KEYS[1], 'balance') or '0')
if b < tonumber(ARGV[1]) then return -1 end
redis.call('HSET', KEYS[1], 'balance', b - tonumber(ARGV[1]))
return b - tonumber(ARGV[1])
`;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  const email = session.user.email;

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Payload tidak valid." }, { status: 400 });
  }
  const { service, country, provider_id, provider_price } = parsed.data;

  const settings = await getSettings();
  const sellPrice = roundUpHundred(provider_price * (1 + settings.markup_percent / 100));

  const remaining = await redis.eval<unknown[], number>(DEBIT_SCRIPT, [keys.user(email)], [String(sellPrice)]);
  if (remaining === -1) {
    return NextResponse.json(
      { success: false, error: "Saldo tidak mencukupi. Silakan topup terlebih dahulu.", insufficient: true },
      { status: 400 },
    );
  }

  let buy;
  try {
    buy = await buyOtp({ service, country, providerId: provider_id, expectedPrice: provider_price });
  } catch (err) {
    await redis.hincrbyfloat(keys.user(email), "balance", sellPrice);
    await recordTxn(email, "refund", sellPrice, "-", "Refund: provider buy error");
    const message = err instanceof RuangError ? err.message : "Gagal memesan ke provider.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }

  if (!buy.ok || !buy.providerOrderId) {
    await redis.hincrbyfloat(keys.user(email), "balance", sellPrice);
    await recordTxn(email, "refund", sellPrice, "-", "Refund: provider menolak order");
    return NextResponse.json(
      { success: false, error: buy.message || "Provider menolak pesanan ini. Coba server lain." },
      { status: 400 },
    );
  }

  const id = newId("ORD");
  const expiresAt = new Date(Date.now() + ORDER_TTL_MINUTES * 60 * 1000).toISOString();

  await redis.hset(keys.order(id), {
    id,
    user_email: email,
    product_code: service,
    country,
    provider_id,
    provider_order_id: buy.providerOrderId,
    phone_number: buy.phone,
    status: "WAIT_CODE",
    otp_code: "",
    price_buy: String(provider_price),
    price_sell: String(sellPrice),
    created_at: nowIso(),
    expires_at: expiresAt,
    completed_at: "",
  });
  await redis.sadd(keys.ordersByUser(email), id);
  await redis.sadd(keys.ordersActive, id);
  await redis.sadd(keys.ordersIndex, id);
  await recordTxn(email, "purchase", sellPrice, id, `Pembelian ${service} / negara ${country}`);

  return NextResponse.json({ success: true, data: { id, provider_order_id: buy.providerOrderId, phone_number: buy.phone } });
}
