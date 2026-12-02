/**
 * One-shot helper: registers the Telegram webhook on the deployed URL.
 *
 * Usage (from the project root):
 *   TELEGRAM_BOT_TOKEN=xxx \
 *   TELEGRAM_WEBHOOK_SECRET=xxx \
 *   NEXTAUTH_URL=https://your-domain.vercel.app \
 *   npx tsx scripts/set-webhook.ts
 *
 * The same action is also available via GET /api/telegram/set-webhook with
 * header `Authorization: Bearer <TELEGRAM_WEBHOOK_SECRET>`.
 */

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const base = process.env.NEXTAUTH_URL?.replace(/\/$/, "");

if (!token || !secret || !base) {
  console.error(
    "Missing environment variables. Required: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXTAUTH_URL.",
  );
  process.exit(1);
}

const webhookUrl = `${base}/api/telegram/webhook`;

const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["callback_query", "message"],
  }),
});

const json = (await response.json()) as { ok: boolean; description?: string };
console.log(`Webhook URL: ${webhookUrl}`);
console.log(JSON.stringify(json, null, 2));

if (!json.ok) {
  console.error("setWebhook gagal:", json.description);
  process.exit(1);
}

export {};
