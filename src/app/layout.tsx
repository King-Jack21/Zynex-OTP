import type { Metadata } from "next";
import { Space_Grotesk, Archivo_Black } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import Providers from "@/components/Providers";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ZYNEXOTP — Beli Nomor Kosong, Terima OTP Tanpa Ribet",
    template: "%s | ZYNEXOTP",
  },
  description:
    "Marketplace nomor kosong (OTP) dengan topup saldo manual via QRIS, verifikasi owner lewat Telegram Bot, dan integrasi provider RuangOTP.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo/logo-mark.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${spaceGrotesk.variable} ${archivoBlack.variable}`}>
      <body className="min-h-screen flex flex-col">
        <Providers>
          <Navbar />
          {/* pb-24 md:pb-0 biar space buat bottom nav di mobile */}
          <main className="flex-1 w-full bg-[linear-gradient(to_right,#E5E5E5_1px,transparent_1px),linear-gradient(to_bottom,#E5E5E5_1px,transparent_1px)] bg-[size:40px_40px] pb-24 md:pb-0">
            {children}
          </main>
          <Footer />
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
