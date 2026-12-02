import { redis, keys } from "@/lib/redis";
import { answerCallbackQuery, processTopupDecision, sendMessage } from "@/lib/telegram";

interface TelegramCallback {
  id: string;
  data?: string;
  from?: { id?: number | string };
  message?: { chat?: { id?: number | string }; message_id?: number };
}

interface TelegramMessage {
  text?: string;
  chat?: { id?: number | string };
}

/**
 * Telegram Bot webhook. Verifies the secret token header set at setWebhook,
 * then handles approve/reject inline callbacks and the /start command.
 */
export async function POST(req: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return Response.json({ ok: true, skipped: true });
  }

  const secret = req.headers.get("x-telegram-bot-api-secret-token");
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return new Response("Forbidden", { status: 403 });
  }

  const update = await req.json().catch(() => null);
  if (!update) return Response.json({ ok: true });

  const callback = update.callback_query as TelegramCallback | undefined;
  if (callback) {
    const ownerId = process.env.TELEGRAM_OWNER_CHAT_ID;
    if (ownerId && String(callback.from?.id ?? "") !== ownerId) {
      await answerCallbackQuery(callback.id, "Akses ditolak.");
      return Response.json({ ok: true });
    }

    const [action, id] = String(callback.data ?? "").split(":");
    if ((action === "approve" || action === "reject") && id) {
      await processTopupDecision(id, action, {
        chatId: callback.message?.chat?.id,
        messageId: callback.message?.message_id,
      }).catch((err) => console.error("[telegram] decision error:", err));
    }
    await answerCallbackQuery(callback.id);
    return Response.json({ ok: true });
  }

  const message = update.message as TelegramMessage | undefined;
  if (message) {
    const ownerId = process.env.TELEGRAM_OWNER_CHAT_ID;
    if (ownerId && String(message.chat?.id ?? "") !== ownerId) {
      return Response.json({ ok: true });
    }
    if (message.text === "/start") {
      const pending = await redis.scard(keys.topupsPending);
      const active = await redis.scard(keys.ordersActive);
      await sendMessage(
        `🤖 <b>ZYNEXOTP BOT</b>\nTopup pending: <b>${pending}</b>\nOrder aktif: <b>${active}</b>\n\nGunakan tombol Verifikasi / Tolak pada pesan bukti topup.`,
      );
    }
  }

  return Response.json({ ok: true });
}
