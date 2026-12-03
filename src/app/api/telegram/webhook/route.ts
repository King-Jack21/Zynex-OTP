import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const OWNER_ID = process.env.TELEGRAM_OWNER_CHAT_ID;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Kalo bukan callback query (misal command /start), abaikan
    if (!body.callback_query) return NextResponse.json({ ok: true });

    const cb = body.callback_query;
    
    // 1. JAWAB INSTAN KE TELEGRAM (Wajib, biar loading ilang)
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: cb.id, text: "Memproses..." }),
    });

    // 2. Cek Owner
    if (String(cb.from.id) !== OWNER_ID) return NextResponse.json({ ok: true });

    const [action, topupId] = String(cb.data).split(":");
    const chatId = cb.message.chat.id;
    const messageId = cb.message.message_id;

    // 3. Ambil data Topup dari Redis
    const topupData = await redis.hgetall(`topups:${topupId}`) as any;
    
    if (!topupData || topupData.status !== "pending") {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageCaption`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          caption: `⚠️ Topup ${topupId} sudah diproses sebelumnya.`,
        }),
      });
      return NextResponse.json({ ok: true });
    }

    const email = topupData.user_email;
    const amount = Number(topupData.amount_claimed);

    if (action === "approve") {
      // A. Tambah Saldo User
      await redis.hincrbyfloat(`users:${email}`, "balance", amount);
      
      // B. Update Status Topup & Hapus dari list pending
      await redis.hset(`topups:${topupId}`, { status: "approved", verified_at: new Date().toISOString() });
      await redis.srem("topups:pending", topupId);

      // C. Catat Transaksi
      const txId = `TXN-${Date.now()}`;
      await redis.hset(`transactions:${txId}`, {
        id: txId,
        user_email: email,
        type: "topup",
        amount: String(amount),
        reference: topupId,
        created_at: new Date().toISOString(),
      });
      await redis.sadd(`transactions:user:${email}`, txId);

      // D. Ubah Pesan Foto di Telegram
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageCaption`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          caption: `✅ <b>TOPUP APPROVED</b>\nID: ${topupId}\nUser: ${email}\nNominal: Rp ${amount.toLocaleString("id-ID")}`,
          parse_mode: "HTML",
        }),
      });

      // E. Hapus Tombol
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageReplyMarkup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
      });
    } 
    else if (action === "reject") {
      // A. Update Status Topup
      await redis.hset(`topups:${topupId}`, { status: "rejected", verified_at: new Date().toISOString() });
      await redis.srem("topups:pending", topupId);

      // B. Ubah Pesan Foto di Telegram
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageCaption`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          caption: `❌ <b>TOPUP REJECTED</b>\nID: ${topupId}\nUser: ${email}`,
          parse_mode: "HTML",
        }),
      });

      // C. Hapus Tombol
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageReplyMarkup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }),
      });
    }

    return NextResponse.json({ ok: true });

  } catch (error: any) {
    console.error("WEBHOOK FATAL ERROR:", error);
    return NextResponse.json({ ok: true, error: error.message });
  }
}
