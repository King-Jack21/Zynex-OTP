import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { uploadProof } from "@/lib/blob";
import { notifyNewTopupProof } from "@/lib/telegram";
import type { TopupRecord } from "@/types";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ success: false, error: "Form tidak valid." }, { status: 400 });
  }

  const topupId = String(form.get("topup_id") ?? "");
  const file = form.get("proof");

  if (!topupId || !(file instanceof File)) {
    return NextResponse.json({ success: false, error: "Bukti pembayaran wajib diunggah." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ success: false, error: "Format file harus PNG/JPG/WEBP/GIF." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ success: false, error: "Ukuran file maksimal 5MB." }, { status: 400 });
  }

  const topup = await redis.hgetall<TopupRecord>(keys.topup(topupId));
  if (!topup || !topup.user_email) {
    return NextResponse.json({ success: false, error: "Topup tidak ditemukan." }, { status: 404 });
  }
  if (topup.user_email !== session.user.email) {
    return NextResponse.json({ success: false, error: "Bukan milik Anda." }, { status: 403 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let proofUrl: string;
  try {
    proofUrl = await uploadProof(file.name, buffer);
  } catch (err) {
    console.error("[topup/upload] blob error:", err);
    return NextResponse.json({ success: false, error: "Gagal mengunggah bukti ke storage. Coba lagi." }, { status: 502 });
  }

  await redis.hset(keys.topup(topupId), { proof_url: proofUrl });
  await redis.sadd(keys.topupsPending, topupId);

  await notifyNewTopupProof({ ...topup, id: topupId, proof_url: proofUrl }, proofUrl).catch(() => undefined);

  return NextResponse.json({ success: true, data: { id: topupId, proof_url: proofUrl, status: "pending" } });
      }
