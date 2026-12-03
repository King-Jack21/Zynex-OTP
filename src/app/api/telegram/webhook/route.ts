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

export async function POST(req: Request) {
  console.log("[webhook] Menerima request dari Telegram");

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.log("[webhook] Bot token kosong, skip.");
    return Response.json({ ok: true, skipped: true });
  }

  // CEK SECRET DIHAPUS SEMENTARA UNTUK TESTING

  const update = await req.json().catch(() => null);
  if (!update) return Response.json({ ok: true });

  const callback = update.callback_query as TelegramCallback | undefined;
  if (callback) {
    console.log("[webhook] Dapet callback:", callback.data);
    
    // 1. JAWAB INSTAN (biar loading spinner ilang)
    await answerCallbackQuery(callback.id);
    console.log("[webhook] Callback dijawab.");

    const ownerId = process.env.TELEGRAM_OWNER_CHAT_ID;
    if (ownerId && String(callback.from?.id ?? "") !== ownerId) {
      console.log("[webhook] Bukan owner, diabaikan.");
      return Response.json({ ok: true });
    }

    const [action, id] = String(callback.data ?? "").split(":");
    if ((action === "approve" || action === "reject") && id) {
      console.log("[webhook] Mulai proses verifikasi untuk ID:", id);
      
      // 2. Proses verifikasi dan update pesan
      await processTopupDecision(id, action, {
        chatId: callback.message?.chat?.id,
        messageId: callback.message?.message_id,
      }).catch((err) => console.error("[webhook] Gagal processTopupDecision:", err));
      
      console.log("[webhook] Selesai proses verifikasi.");
    }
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
