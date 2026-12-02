import { redis, keys } from "./redis";
import { safeNumber } from "./utils";
import type { AppSettings } from "@/types";

/** Business settings stored in `settings:config`, falling back to env defaults. */
export async function getSettings(): Promise<AppSettings> {
  const raw = await redis.hgetall<Record<string, string>>(keys.settings);
  return {
    markup_percent: safeNumber(
      raw?.markup_percent || process.env.DEFAULT_MARKUP_PERCENT || 30,
      30,
    ),
    min_topup: safeNumber(raw?.min_topup || process.env.MIN_TOPUP || 10000, 10000),
  };
}
