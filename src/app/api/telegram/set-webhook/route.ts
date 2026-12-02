import { setWebhook } from "@/lib/telegram";

/**
 * One-shot setup endpoint. Call once after deployment:
 * curl -X GET https://<domain>/api/telegram/set-webhook \
 *   -H "Authorization: Bearer $TELEGRAM_WEBHOOK_SECRET"
 */
export async function GET(req: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expected) {
    return Response.json({ success: false, error: "TELEGRAM_WEBHOOK_SECRET belum di-set." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${expected}`) {
    return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const base = process.env.NEXTAUTH_URL?.replace(/\/$/, "");
  if (!base || !/^https?:\/\//.test(base)) {
    return Response.json(
      { success: false, error: "NEXTAUTH_URL tidak valid. Set URL domain deploy Anda." },
      { status: 500 },
    );
  }

  const webhookUrl = `${base}/api/telegram/webhook`;
  const result = await setWebhook(webhookUrl, expected);
  return Response.json({ success: true, data: { webhook_url: webhookUrl, telegram: result } });
}
