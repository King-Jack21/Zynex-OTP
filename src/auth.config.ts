import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/types";

/** Comma-separated owner emails from EMAIL_OWNER. */
export function ownerEmails(): string[] {
  return (process.env.EMAIL_OWNER ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isOwnerEmail(email?: string | null): boolean {
  return Boolean(email && ownerEmails().includes(email.toLowerCase()));
}

/**
 * Shared, provider-free auth config. Used both by the full auth.ts (which adds
 * Google + Redis callbacks) and by the edge middleware, so the middleware bundle
 * never imports the Redis client or Node-only SDK code.
 */
export const authConfig: Omit<NextAuthConfig, "providers"> = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  callbacks: {
    jwt({ token, user }) {
      if (user?.email) {
        token.email = user.email;
        token.name = user.name ?? token.name;
        token.picture = user.image ?? token.picture;
        token.role = isOwnerEmail(user.email) ? ("owner" as Role) : ("user" as Role);
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.email = (token.email as string | undefined) ?? session.user.email;
        session.user.name = (token.name as string | undefined) ?? session.user.name;
        session.user.image = (token.picture as string | undefined) ?? session.user.image;
        session.user.role = (token.role as Role | undefined) ?? "user";
      }
      return session;
    },
  },
};
