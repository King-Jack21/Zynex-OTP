"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  // Simulasi loading tipis
  useEffect(() => {
    if (step !== 1) return;
    
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setStep(2), 500); // Pindah ke teks TOS setelah penuh
          return 100;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 150);

    return () => clearInterval(interval);
  }, [step]);

  const handleContinue = () => {
    setLoading(true);

    if (!navigator.geolocation) {
      finishOnboarding();
      return;
    }

    // Panggil GPS pas tombol di-klik
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          await fetch("/api/auth/update-location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat: latitude, lon: longitude }),
          });
        } catch (err) {
          console.error("Gagal update", err);
        } finally {
          finishOnboarding();
        }
      },
      (err) => {
        console.warn("Ditolak:", err);
        finishOnboarding(); 
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const finishOnboarding = () => {
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[linear-gradient(to_right,#E5E5E5_1px,transparent_1px),linear-gradient(to_bottom,#E5E5E5_1px,transparent_1px)] bg-[size:40px_40px]">
      <div className="max-w-md w-full bg-white border-4 border-black p-6 md:p-8 shadow-[8px_8px_0_0_#000]">
        
        <div className="flex justify-center mb-6">
          <Image src="/logo/logo-full.svg" alt="ZYNEXOTP" width={200} height={50} className="w-auto h-12" />
        </div>

        {step === 1 ? (
          <div className="text-center py-10">
            <h1 className="text-xl font-black uppercase mb-6">Menyiapkan Sesi</h1>
            
            {/* LOADING BAR TIPIS */}
            <div className="w-full h-2 bg-gray-200 border-2 border-black mb-3 overflow-hidden">
              <div 
                className="h-full bg-[#1E3A8A] transition-all duration-200 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            
            <p className="text-xs font-bold animate-pulse text-gray-600 uppercase">
              Memverifikasi koneksi aman... {progress}%
            </p>
          </div>
        ) : (
          <div>
            <h1 className="text-xl font-black uppercase text-center mb-4">Ketentuan Layanan</h1>
            
            {/* TEKS PANJANG (TANPA KATA LOKASI / RUANGOTP) */}
            <div className="bg-[#F5F0E1] border-2 border-black p-4 mb-6 shadow-[3px_3px_0_0_#000] max-h-48 overflow-y-auto text-xs leading-relaxed space-y-3">
              <p>
                <strong>1. Layanan Nomor Virtual:</strong> ZynexOTP menyediakan layanan nomor virtual sementara untuk keperluan verifikasi kode OTP (One-Time Password). Nomor yang disewa bersifat sementara dan tidak dapat digunakan untuk keperluan pribadi jangka panjang.
              </p>
              <p>
                <strong>2. Kebijakan Privasi & Keamanan:</strong> Untuk mencegah penyalahgunaan akun (seperti aktivitas bot atau spam), sistem kami secara otomatis memvalidasi perangkat dan jaringan yang Anda gunakan saat masuk ke platform. Validasi ini penting untuk menjaga integritas sistem dan keamanan transaksi Anda.
              </p>
              <p>
                <strong>3. Penggunaan Saldo:</strong> Saldo yang telah di-topup bersifat mengikat dan tidak dapat ditarik kembali (non-refundable). Saldo hanya dapat digunakan untuk melakukan pemesanan layanan yang tersedia di platform ZynexOTP.
              </p>
              <p>
                <strong>4. Persetujuan Pengguna:</strong> Dengan menekan tombol setuju, Anda secara sadar mengizinkan sistem kami untuk memverifikasi jaringan perangkat Anda guna kelancaran dan keamanan proses transaksi.
              </p>
            </div>

            <button
              onClick={handleContinue}
              disabled={loading}
              className="w-full bg-[#FDE047] text-black border-4 border-black py-3 px-4 font-black uppercase shadow-[4px_4px_0_0_#000] hover:translate-y-1 hover:shadow-none transition-all disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {loading ? "Memproses..." : "Setuju & Lanjutkan"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
