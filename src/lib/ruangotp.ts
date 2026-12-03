import { redis } from "./redis";
import type { CountryItem, PriceServer, ServiceItem } from "@/types";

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
  status?: boolean;
  message?: string;
  data?: unknown;
  server?: unknown;
  [key: string]: unknown;
}

function extractList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (!payload || typeof payload !== "object") return [];
  
  const obj = payload as Record<string, unknown>;
  
  // Khusus untuk endpoint cekharga-v2/info, list-nya ada di property "server"
  if (Array.isArray(obj.server)) return obj.server as Record<string, unknown>[];
  
  const data = obj.data;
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
      } catch {}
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

export interface PriceResult {
  servers: PriceServer[];
  raw: unknown;
}

export async function listPrices(service: string, country: string): Promise<PriceResult> {
  const json = await request<RawResponse>(
    `/cekharga-v2/info?service=${encodeURIComponent(service)}&country=${encodeURIComponent(country)}`,
    60,
  );
  
  // Mapping dari response asli RuangOTP:
  // { "status": true, "server": [{ "id": 91, "label": "Server 1", "harga": 2249, "stok": 5753, "tingkat_otp": 15.62 }] }
  const servers: PriceServer[] = extractList(json).map((s) => ({
    provider_id: pickString(s, ["id", "provider_id", "provider", "server_id"]) || "default",
    label: pickString(s, ["label", "name", "title", "provider_name"]) || "Server",
    price_buy: pickNumber(s, ["harga", "price", "cost", "price_buy", "buy"]),
    price_sell: 0,
    stock: pickNumber(s, ["stok", "stock", "count", "available", "qty", "quantity"]),
    level: pickString(s, ["tingkat_otp", "level", "otp_level", "type"]),
  }));
  return { servers, raw: json };
}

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
  const providerOrderId = pickString(data, ["orderId", "order_id", "id", "provider_order_id"]);
  const phone = pickString(data, ["phoneNumber", "phone", "number", "msisdn", "phone_number"]);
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
    phone: pickString(data, ["phoneNumber", "phone", "number", "msisdn"]),
    otpCode: pickString(data, ["otp_code", "code", "otp", "sms", "code_sms"]),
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
