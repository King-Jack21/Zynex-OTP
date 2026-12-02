import { redis } from "./redis";
import type { CountryItem, PriceServer, ServiceItem } from "@/types";

/**
 * Typed RuangOTP provider client. Base: https://api.ruangotp.net/api
 * Every request carries the x-user-id header from RUANGOTP_USER_ID.
 * Reference data (countries, services) is cached in Redis; prices are cached
 * only 60 seconds because they are used as expected_price at buy time.
 */

const BASE = "https://api.ruangotp.net/api";

export class RuangError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "RuangError";
    this.status = status;
  }
}

interface RawResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
  [key: string]: unknown;
}

function extractList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  const data = (payload as RawResponse | null)?.data;
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (data && typeof data === "object") return Object.values(data) as Record<string, unknown>[];
  return [];
}

function pickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v);
  }
  return "";
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number {
  for (const k of keys) {
    const v = obj[k];
    const n = Number(v);
    if (v !== undefined && v !== null && Number.isFinite(n)) return n;
  }
  return 0;
}

async function request<T>(path: string, ttlSeconds?: number): Promise<T> {
  const userId = process.env.RUANGOTP_USER_ID;
  if (!userId) throw new RuangError("RUANGOTP_USER_ID belum di-set di environment.", 500);

  const cacheKey = `cache:raw:${path}`;
  if (ttlSeconds && ttlSeconds > 0) {
    const cached = await redis.get<string>(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as T;
      } catch {
        /* fall through and refetch */
      }
    }
  }

  const url = `${BASE}${path}`;
  let res: Response;
  let retried = false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    res = await fetch(url, {
      headers: { "x-user-id": userId, Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 429 && !retried) {
      retried = true;
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }
    if (res.status === 403) {
      throw new RuangError("RuangOTP 403: User ID tidak valid atau IP server belum di-whitelist.", 403);
    }
    if (res.status === 400) {
      const text = await res.text();
      throw new RuangError(`RuangOTP 400: ${text.slice(0, 220) || "bad request"}`, 400);
    }
    if (!res.ok) throw new RuangError(`RuangOTP HTTP ${res.status} pada ${path}`, res.status);

    const json = (await res.json()) as T;
    if (ttlSeconds && ttlSeconds > 0) {
      await redis.set(cacheKey, JSON.stringify(json), { ex: ttlSeconds });
    }
    return json;
  }
  throw new RuangError(`RuangOTP gagal setelah retry: ${path}`, 502);
}

/* ─── Reference data ──────────────────────────────────────────────────── */

export async function listCountries(): Promise<CountryItem[]> {
  const json = await request<RawResponse>("/country-v2/list", 3600);
  return extractList(json).map((c) => ({
    id: pickString(c, ["id", "country", "code", "country_id"]),
    name: pickString(c, ["name", "title", "country_name"]) || "Unknown",
    flag: pickString(c, ["flag", "emoji", "icon"]),
  }));
}

export async function listServices(countryId: string): Promise<ServiceItem[]> {
  const json = await request<RawResponse>(`/services-v2/list?country=${encodeURIComponent(countryId)}`, 3600);
  return extractList(json).map((s) => ({
    code: pickString(s, ["code", "id", "service", "service_code"]),
    name: pickString(s, ["name", "title", "service_name"]) || "Unknown",
    country: countryId,
  }));
}

/* ─── Price ────────────────────────────────────────────────────────────── */

export interface PriceResult {
  servers: PriceServer[];
  raw: unknown;
}

export async function listPrices(service: string, country: string): Promise<PriceResult> {
  const json = await request<RawResponse>(
    `/cekharga-v2/info?service=${encodeURIComponent(service)}&country=${encodeURIComponent(country)}`,
    60,
  );
  const servers: PriceServer[] = extractList(json).map((s) => ({
    provider_id: pickString(s, ["provider_id", "provider", "id", "server_id"]) || "default",
    label: pickString(s, ["label", "name", "title", "provider_name"]) || "Server",
    price_buy: pickNumber(s, ["price", "cost", "price_buy", "buy"]),
    price_sell: 0,
    stock: pickNumber(s, ["stock", "count", "available", "qty", "quantity"]),
    level: pickString(s, ["level", "otp_level", "type"]),
  }));
  return { servers, raw: json };
}

/* ─── Order lifecycle ──────────────────────────────────────────────────── */

export interface BuyParams {
  service: string;
  country: string;
  providerId: string;
  expectedPrice: number;
}

export interface BuyResult {
  ok: boolean;
  providerOrderId: string;
  phone: string;
  message?: string;
  raw: unknown;
}

export async function buyOtp(params: BuyParams): Promise<BuyResult> {
  const qs = new URLSearchParams({
    service: params.service,
    country: params.country,
    provider_id: params.providerId,
    expected_price: String(params.expectedPrice),
  });
  const json = await request<RawResponse>(`/order-v2/buy?${qs.toString()}`);
  const data = ((json.data ?? json) ?? {}) as Record<string, unknown>;
  const providerOrderId = pickString(data, ["order_id", "orderId", "id", "provider_order_id"]);
  const phone = pickString(data, ["phone", "number", "msisdn", "phone_number"]);
  const ok = Boolean(providerOrderId) && json.success !== false && !data.error;
  return {
    ok,
    providerOrderId,
    phone,
    message: pickString(data, ["message", "error"]) || (typeof json.message === "string" ? json.message : undefined),
    raw: json,
  };
}

export interface StatusResult {
  providerOrderId: string;
  phone: string;
  otpCode: string;
  status: string;
  raw: unknown;
}

export async function checkStatus(providerOrderId: string): Promise<StatusResult> {
  const json = await request<RawResponse>(`/order-v2/check-status?order_id=${encodeURIComponent(providerOrderId)}`);
  const data = ((json.data ?? json) ?? {}) as Record<string, unknown>;
  return {
    providerOrderId,
    phone: pickString(data, ["phone", "number", "msisdn"]),
    otpCode: pickString(data, ["code", "otp", "otp_code", "sms", "code_sms"]),
    status: pickString(data, ["status", "state"]),
    raw: json,
  };
}

export async function resendOtp(providerOrderId: string): Promise<unknown> {
  return request(`/order-v2/resend?order_id=${encodeURIComponent(providerOrderId)}`);
}

export async function cancelOrder(providerOrderId: string): Promise<unknown> {
  return request(`/order-v2/cancel?order_id=${encodeURIComponent(providerOrderId)}`);
}
