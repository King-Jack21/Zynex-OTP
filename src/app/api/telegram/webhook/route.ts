import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const OWNER_ID = process.env.TELEGRAM_OWNER_CHAT_ID;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cb = body.callback_query;

    if (!cb) return NextResponse.json({ ok: true });

    // 1. KASIH RESPSON INSTAN KE TELEGRAM (WAJIB, biar ga loading terus)
    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: cb.id, text: "Memproses..." }),
    });

    // Cek apakah yang klik beneran owner
    if (String(cb.from.id) !== OWNER_ID) return NextResponse.json({ ok: true });

    const [action, topupId] = String(cb.data).split(":");
    const chatId = cb.message.chat.id;
    const messageId = cb.message.message_id;

    // 2. AMBIL DATA TOPUP DARI REDIS (Pake raw command biar ga ada typo tipe)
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
      // 3. UPDATE SALDO USER DI REDIS (Langsung tanpa perantara)
      await redis.hincrbyfloat(`users:${email}`, "balance", amount);
      
      // 4. UPDATE STATUS TOPUP
      await redis.hset(`topups:${topupId}`, { status: "approved", verified_at: new Date().toISOString() });
      await redis.srem("topups:pending", topupId);

      // 5. CATAT RIWAYAT TRANSAKSI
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

      // 6. UBAH PESAN DI TELEGRAM JADI HIJAU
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
    } 
    else if (action === "reject") {
      // 3. UPDATE STATUS TOPUP
      await redis.hset(`topups:${topupId}`, { status: "rejected", verified_at: new Date().toISOString() });
      await redis.srem("topups:pending", topupId);

      // 4. UBAH PESAN DI TELEGRAM JADI MERAH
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
    }

    return NextResponse.json({ ok: true });

  } catch (error: any) {
    console.error("WEBHOOK FATAL ERROR:", error);
    // Kalo error, tetep balikin 200 biar Telegram ga nge-loop
    return NextResponse.json({ ok: true, error: error.message });
  }
  }
