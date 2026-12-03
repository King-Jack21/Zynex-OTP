"use client";

import Link from "next/link";
import Image from "next/image";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const { data: session, status } = useSession();

  return (
    <header className="sticky top-0 z-40 bg-white border-b-4 border-black w-full">
      <nav className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="ZYNEXOTP beranda">
          <Image src="/logo/logo-full.svg" alt="ZYNEXOTP" width={156} height={38} priority className="w-auto h-8 md:h-10" />
        </Link>

        {/* Menu Desktop (Sembunyi di Mobile) */}
        <div className="hidden md:flex items-center gap-5 font-bold uppercase text-sm">
          <Link href="/" className="hover:text-biru_tua transition-colors">Beranda</Link>
          <Link href="/#cara-order" className="hover:text-biru_tua transition-colors">Cara Order</Link>
          {status === "authenticated" && (
            <Link href="/history" className="hover:text-biru_tua transition-colors">Riwayat</Link>
          )}
        </div>

        {/* Tombol Kanan (Sembunyi di Mobile) */}
        <div className="hidden md:flex items-center gap-2">
          {status === "authenticated" && session ? (
            <>
              {session.user?.role === "owner" && (
                <Link href="/admin" className="neo-btn neo-btn-red !px-4 !py-2 text-xs">
                  Admin
                </Link>
              )}
              <Link href="/dashboard" className="neo-btn neo-btn-yellow !px-4 !py-2 text-xs">
                Dashboard
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="neo-btn neo-btn-outline !px-4 !py-2 text-xs"
              >
                Keluar
              </button>
            </>
          ) : (
            <Link href="/login" className="neo-btn neo-btn-primary !px-4 !py-2 text-xs">
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
