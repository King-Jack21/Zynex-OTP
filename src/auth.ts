import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { redis, keys } from "@/lib/redis";
import { getGeoFromHeaders } from "@/lib/geo";
import { notifyNewUser } from "@/lib/telegram";
import { nowIso } from "@/lib/utils";
import type { UserRecord } from "@/types";
import { authConfig, isOwnerEmail } from "@/auth.config";

export { isOwnerEmail, ownerEmails } from "@/auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, profile }) {
      try {
        if (!user.email) return false;
        const email = user.email;
        const geo = getGeoFromHeaders();
        const existing = await redis.hgetall<UserRecord>(keys.user(email));
        const isNew = !existing || !existing.created_at;
        const role = isOwnerEmail(email) ? "owner" : "user";

        const profilePicture =
          (profile as { picture?: string } | undefined)?.picture ?? user.image ?? "";
        const profileName = (profile as { name?: string } | undefined)?.name ?? user.name ?? "";

        if (isNew) {
          await redis.hset(keys.user(email), {
            id: email,
            email,
            name: profileName,
            image: profilePicture,
            role,
            balance: "0",
            created_at: nowIso(),
            last_login: nowIso(),
            ip: geo.ip,
            city: geo.city,
            country: geo.country,
            lat: geo.lat,
            lon: geo.lon,
          });
          await redis.sadd(keys.usersIndex, email);
          await notifyNewUser(email, profileName, geo).catch(() => undefined);
        } else {
          await redis.hset(keys.user(email), {
            name: profileName,
            image: profilePicture,
            role,
            last_login: nowIso(),
            ip: geo.ip,
            city: geo.city,
            country: geo.country,
            lat: geo.lat,
            lon: geo.lon,
          });
        }
        return true;
      } catch (err) {
        console.error("[auth] signIn upsert error:", err);
        return true;
      }
    },
    async redirect({ url, baseUrl }) {
      // Kalau url kosong atau ngarah ke base url (baru abis login)
      // Lempar ke onboarding dulu
      if (url === baseUrl || url === `${baseUrl}/` || url === `${baseUrl}/login`) {
        return `${baseUrl}/onboarding`;
      }
      // Kalo url-nya beneran mau ke halaman lain, biarin
      return url.startsWith(baseUrl) ? url : baseUrl;
    },
  },
});
