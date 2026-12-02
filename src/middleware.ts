import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth({ ...authConfig, providers: [] });

/**
 * Protects authenticated areas and restricts /admin to the owner role.
 * Uses the provider-free config, so the edge bundle never loads the Redis client.
 */
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  const protectedPrefixes = ["/dashboard", "/topup", "/order", "/history"];
  const adminPrefixes = ["/admin"];

  const isProtected = protectedPrefixes.some((p) => pathname.startsWith(p));
  const isAdmin = adminPrefixes.some((p) => pathname.startsWith(p));

  if ((isProtected || isAdmin) && !session) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (isAdmin && session?.user?.role !== "owner") {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/topup/:path*", "/order/:path*", "/history/:path*", "/admin/:path*"],
};
