import { NextRequest, NextResponse } from "next/server";
import { setWebhook } from "@/lib/telegram";

export async function GET(req: NextRequest) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expected) {
    return NextResponse.json({ success: false, error: "TELEGRAM_WEBHOOK_SECRET belum di-set." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${expected}`) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  // Ambil domain dari request URL, jangan dari env NEXTAUTH_URL yang suka kosong
  const base = req.nextUrl.origin;
  const webhookUrl = `${base}/api/telegram/webhook`;
  
  try {
    const result = await setWebhook(webhookUrl, expected);
    return NextResponse.json({ success: true, data: { webhook_url: webhookUrl, telegram: result } });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
