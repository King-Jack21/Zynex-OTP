import { Redis } from "@upstash/redis";

/**
 * Shared Upstash Redis client. All application reads/writes go through this
 * instance. Values are small hashes / sets keyed with descriptive prefixes.
 */
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL ?? "",
  token: process.env.UPSTASH_REDIS_REST_TOKEN ?? "",
});

/** Key helpers kept in one place so the schema stays consistent. */
export const keys = {
  user: (email: string) => `users:${email}`,
  usersIndex: "users:index",
  topup: (id: string) => `topups:${id}`,
  topupsPending: "topups:pending",
  topupsIndex: "topups:index",
  topupsByUser: (email: string) => `topups:user:${email}`,
  order: (id: string) => `orders:${id}`,
  ordersByUser: (email: string) => `orders:user:${email}`,
  ordersActive: "orders:active",
  ordersIndex: "orders:index",
  transaction: (id: string) => `transactions:${id}`,
  transactionsByUser: (email: string) => `transactions:user:${email}`,
  settings: "settings:config",
  cacheCountries: "cache:countries",
  cacheServices: (countryId: string) => `cache:services:${countryId}`,
  cachePrice: (service: string, country: string) => `cache:price:${service}:${country}`,
};
