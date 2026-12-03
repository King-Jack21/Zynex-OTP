import { redis, keys } from "./redis";
import { newId, nowIso, safeNumber, formatIDR } from "./utils";
import type { TopupRecord, TransactionType } from "@/types";

const API_BASE = "https://api.telegram.org/bot";

function botToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN ?? "";
}

function ownerChatId(): string {
  return process.env.TELEGRAM_OWNER_CHAT_ID ?? "";
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function call<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = botToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok: boolean; description?: string; result?: T };
    if (!data.ok) {
      console.error(`[telegram] ${method} failed:`, data.description);
      return null;
    }
    return data.result ?? null;
  } catch (err) {
    console.error(`[telegram] ${method} network error:`, err);
    return null;
  }
}

export interface InlineButton {
  text: string;
  callback_data: string;
}

export function buildKeyboard(rows: InlineButton[][]): { inline_keyboard: InlineButton[][] } {
  return { inline_keyboard: rows };
}

export async function sendMessage(text: string, replyMarkup?: unknown): Promise<unknown> {
  if (!ownerChatId()) return null;
  return call("sendMessage", {
    chat_id: ownerChatId(),
    text,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

export async function sendPhoto(photoUrl: string, caption: string, replyMarkup?: unknown): Promise<{ message_id?: number } | null> {
  if (!ownerChatId()) return null;
  return call<{ message_id?: number }>("sendPhoto", {
    chat_id: ownerChatId(),
    photo: photoUrl,
    caption,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

export async function answerCallbackQuery(callbackQueryId: string, text = ""): Promise<void> {
  await call("answerCallbackQuery", { callback_query_id: callbackQueryId, text, show_alert: false });
}

// FUNGSI BARU: Ngedit teks di pesan biasa
export async function editMessageText(chatId: string | number, messageId: number, text: string, replyMarkup?: unknown): Promise<void> {
  await call("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

// FUNGSI BARU: Ngedit caption di pesan FOTO
export async function editMessageCaption(chatId: string | number, messageId: number, caption: string, replyMarkup?: unknown): Promise<void> {
  await call("editMessageCaption", {
    chat_id: chatId,
    message_id: messageId,
    caption,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

// FUNGSI BARU: Ngehapus tombol inline
export async function editMessageReplyMarkup(chatId: string | number, messageId: number): Promise<void> {
  await call("editMessageReplyMarkup", {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: { inline_keyboard: [] }, // Array kosong = hapus tombol
  });
}

export async function setWebhook(webhookUrl: string, secretToken: string): Promise<unknown> {
  return call("setWebhook", {
    url: webhookUrl,
    secret_token: secretToken,
    allowed_updates: ["callback_query", "message"],
  });
}

export async function getMe(): Promise<unknown> {
  return call("getMe", {});
}

/* ───────────────────────────────────────────────────────────────────────────
 * Business notifications
 * ─────────────────────────────────────────────────────────────────────────── */

export async function notifyNewUser(email: string, name: string, geo: { ip: string; city: string; country: string; lat: string; lon: string; mapsUrl: string }): Promise<void> {
  const text =
    `👤 <b>USER BARU MENDAFTAR</b>\n` +
    `Email: <code>${escapeHtml(email)}</code>\n` +
    `Nama: ${escapeHtml(name || "-")}\n` +
    `Perkiraan Lokasi: ${escapeHtml(geo.city)}, ${escapeHtml(geo.country)}\n` +
    `IP: <code>${escapeHtml(geo.ip)}</code>` +
    (geo.mapsUrl ? `\nMaps: ${geo.mapsUrl}` : "");
  await sendMessage(text);
}

export async function notifyNewTopupProof(
  topup: TopupRecord,
  proofUrl: string,
): Promise<{ message_id?: number } | null> {
  const caption =
    `🧾 <b>TOPUP BARU — MENUNGGU VERIFIKASI</b>\n` +
    `ID: <code>${escapeHtml(topup.id)}</code>\n` +
    `User: ${escapeHtml(topup.user_name || topup.user_email)}\n` +
    `Email: <code>${escapeHtml(topup.user_email)}</code>\n` +
    `Nominal: <b>${formatIDR(safeNumber(topup.amount_claimed))}</b>\n` +
    `Lokasi: ${escapeHtml(topup.city ?? "Unknown")}, ${escapeHtml(topup.country ?? "Unknown")}\n` +
    `IP: <code>${escapeHtml(topup.ip ?? "Unknown")}</code>` +
    (topup.maps_url ? `\nMaps: ${topup.maps_url}` : "");
  const markup = buildKeyboard([
    [
      { text: "✅ Verifikasi", callback_data: `approve:${topup.id}` },
      { text: "❌ Tolak", callback_data: `reject:${topup.id}` },
    ],
  ]);
  return sendPhoto(proofUrl, caption, markup);
}

/* ───────────────────────────────────────────────────────────────────────────
 * Topup decision logic (shared: Telegram webhook + admin web UI)
 * ─────────────────────────────────────────────────────────────────────────── */

export interface DecisionResult {
  ok: boolean;
  status: "approved" | "rejected" | "already";
  message: string;
}

interface NotifyContext {
  chatId?: string | number;
  messageId?: number;
}

async function relayResult(text: string, ctx?: NotifyContext): Promise<void> {
  try {
    if (ctx?.messageId && ctx.chatId != null) {
      // Pake editMessageCaption karena ini pesan foto, BUKAN editMessageText
      await editMessageCaption(ctx.chatId, ctx.messageId, text);
      // Hapus tombolnya biar nggak bisa diklik 2x
      await editMessageReplyMarkup(ctx.chatId, ctx.messageId);
    } else {
      await sendMessage(text);
    }
  } catch {
    /* never let a Telegram failure roll back the DB mutation */
  }
}

function recordTransaction(
  email: string,
  type: TransactionType,
  amount: number,
  reference: string,
  note = "",
): Promise<void> {
  return (async () => {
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
  })();
}

export async function processTopupDecision(
  topupId: string,
  decision: "approve" | "reject",
  ctx?: NotifyContext,
): Promise<DecisionResult> {
  const topup = await redis.hgetall<TopupRecord>(keys.topup(topupId));
  if (!topup || !topup.user_email) {
    return { ok: false, status: "rejected", message: `Topup ${topupId} tidak ditemukan.` };
  }
  if (topup.status !== "pending") {
    const text = `⚠️ <b>SUDAH DIPROSES</b>\nID: <code>${escapeHtml(topupId)}</code>\nStatus saat ini: <b>${escapeHtml(topup.status)}</b>`;
    await relayResult(text, ctx);
    return { ok: false, status: "already", message: text };
  }

  const amount = safeNumber(topup.amount_claimed);

  if (decision === "approve") {
    await redis.hset(keys.topup(topupId), {
      status: "approved",
      verified_at: nowIso(),
      verified_by: process.env.TELEGRAM_OWNER_CHAT_ID ?? "admin-web",
    });
    await redis.srem(keys.topupsPending, topupId);
    await redis.hincrbyfloat(keys.user(topup.user_email), "balance", amount);
    await recordTransaction(topup.user_email, "topup", amount, topupId, "Topup disetujui owner");
    const balanceAfter = safeNumber(await redis.hget(keys.user(topup.user_email), "balance"));
    const text =
      `✅ <b>TOPUP APPROVED</b>\n` +
      `ID: <code>${escapeHtml(topupId)}</code>\n` +
      `User: <code>${escapeHtml(topup.user_email)}</code>\n` +
      `Nominal: ${formatIDR(amount)}\n` +
      `Saldo sekarang: <b>${formatIDR(balanceAfter)}</b>`;
    await relayResult(text, ctx);
    return { ok: true, status: "approved", message: text };
  }

  await redis.hset(keys.topup(topupId), {
    status: "rejected",
    verified_at: nowIso(),
    verified_by: process.env.TELEGRAM_OWNER_CHAT_ID ?? "admin-web",
  });
  await redis.srem(keys.topupsPending, topupId);
  const text =
    `❌ <b>TOPUP REJECTED</b>\n` +
    `ID: <code>${escapeHtml(topupId)}</code>\n` +
    `User: <code>${escapeHtml(topup.user_email)}</code>\n` +
    `Nominal: ${formatIDR(amount)}`;
  await relayResult(text, ctx);
  return { ok: true, status: "rejected", message: text };
}
