import { redis } from "./redis";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const OWNER_CHAT_ID = process.env.TELEGRAM_OWNER_CHAT_ID;

export interface InlineButton {
  text: string;
  callback_data: string;
}

export function buildKeyboard(rows: InlineButton[][]): { inline_keyboard: InlineButton[][] } {
  return { inline_keyboard: rows };
}

async function tg(method: string, payload: Record<string, unknown>) {
  if (!BOT_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const data = await res.json();
    if (!data.ok) console.error(`[telegram] ${method} failed:`, data.description);
    return data.result ?? null;
  } catch (err) {
    console.error(`[telegram] ${method} error:`, err);
    return null;
  }
}

export async function answerCallbackQuery(callbackQueryId: string, text = "") {
  return tg("answerCallbackQuery", { callback_query_id: callbackQueryId, text });
}

export async function sendPhoto(photoUrl: string, caption: string, replyMarkup?: unknown) {
  if (!OWNER_CHAT_ID) return null;
  return tg("sendPhoto", {
    chat_id: OWNER_CHAT_ID,
    photo: photoUrl, // <--- INI PAKE URL DARI VERCEL BLOB
    caption,
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

export async function editMessageCaption(chatId: string | number, messageId: number, caption: string) {
  return tg("editMessageCaption", {
    chat_id: chatId,
    message_id: messageId,
    caption,
    parse_mode: "HTML",
  });
}

export async function editMessageReplyMarkup(chatId: string | number, messageId: number) {
  return tg("editMessageReplyMarkup", {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: { inline_keyboard: [] }, // Hapus tombol
  });
}
