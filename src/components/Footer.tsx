import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="border-t-4 border-black bg-white mt-16">
      <div className="mx-auto max-w-6xl px-4 py-8 grid gap-6 md:grid-cols-3 items-start">
        <div>
          <Image src="/logo/logo-full.svg" alt="ZYNEXOTP" width={156} height={38} />
          <p className="mt-3 text-sm font-medium max-w-xs">
            Beli nomor kosong, terima OTP, tanpa ribet. Topup saldo via QRIS, verifikasi otomatis lewat Telegram.
          </p>
        </div>
        <div>
          <h4 className="text-sm mb-3">Menu</h4>
          <ul className="space-y-1 text-sm font-bold">
            <li><Link href="/" className="hover:text-biru_tua">Beranda</Link></li>
            <li><Link href="/#cara-order" className="hover:text-biru_tua">Cara Order</Link></li>
            <li><Link href="/login" className="hover:text-biru_tua">Login</Link></li>
            <li><Link href="/dashboard" className="hover:text-biru_tua">Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm mb-3">Bantuan</h4>
          <ul className="space-y-1 text-sm font-bold">
            <li>Topup saldo diproses manual oleh owner.</li>
            <li>Order nokos memakai provider RuangOTP.</li>
            <li>OTP berlaku sesuai masa aktif nomor provider.</li>
          </ul>
        </div>
      </div>
      <div className="border-t-2 border-black/20 py-4 text-center text-xs font-bold uppercase">
        © {new Date().getFullYear()} ZYNEXOTP — MIT License
      </div>
    </footer>
  );
}
