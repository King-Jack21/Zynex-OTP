import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { newId, nowIso, safeNumber } from "@/lib/utils";

const schema = z.object({
  email: z.string().email(),
  amount: z.number(),
  note: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email || !isOwnerEmail(session.user.email)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Payload tidak valid." }, { status: 400 });
  }
  const { email, amount, note } = parsed.data;

  const exists = await redis.hget(keys.user(email), "email");
  if (!exists) {
    return NextResponse.json({ success: false, error: "User tidak ditemukan." }, { status: 404 });
  }

  await redis.hincrbyfloat(keys.user(email), "balance", amount);
  const balanceAfter = safeNumber(await redis.hget(keys.user(email), "balance"));
  const txId = newId("TXN");
  await redis.hset(keys.transaction(txId), {
    id: txId,
    user_email: email,
    type: "adjustment",
    amount: String(amount),
    balance_after: String(balanceAfter),
    reference: `manual:${session.user.email}`,
    note: note || "Penyesuaian saldo manual oleh owner",
    created_at: nowIso(),
  });
  await redis.sadd(keys.transactionsByUser(email), txId);

  return NextResponse.json({ success: true, data: { balance_after: balanceAfter } });
}
