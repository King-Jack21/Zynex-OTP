"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = () => {
    setLoading(true);
    setError("");

    if (!navigator.geolocation) {
      // Kalau browser ga support, langsung lempar aja
      router.push("/dashboard");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          // Kirim koordinat ke API buat disimpen
          await fetch("/api/auth/update-location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat: latitude, lon: longitude }),
          });
        } catch (err) {
          console.error("Gagal update lokasi", err);
        } finally {
          router.push("/dashboard");
        }
      },
      (err) => {
        // User nolak izin atau error
        console.warn("Lokasi ditolak/gagal:", err);
        router.push("/dashboard"); // Tetep lanjut walau nolak
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[linear-gradient(to_right,#E5E5E5_1px,transparent_1px),linear-gradient(to_bottom,#E5E5E5_1px,transparent_1px)] bg-[size:40px_40px]">
      <div className="max-w-md w-full bg-white border-4 border-black p-6 md:p-8 shadow-[8px_8px_0_0_#000] text-center">
        
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <Image src="/logo/logo-full.svg" alt="ZYNEXOTP" width={200} height={50} className="w-auto h-12" />
        </div>

        <h1 className="text-2xl font-black uppercase mb-4">Satu Langkah Lagi</h1>
        
        <div className="bg-[#7DD3FC] border-2 border-black p-4 text-left text-sm font-medium mb-6 shadow-[3px_3px_0_0_#000]">
          <p className="mb-2 font-bold uppercase text-xs">Keamanan Akun & OTP</p>
          <p>
            Untuk mencegah penyalahgunaan akun dan memastikan nomor OTP yang Anda terima tidak disadap oleh pihak lain, sistem kami memerlukan verifikasi lokasi singkat.
          </p>
        </div>

        <p className="text-xs font-bold text-gray-600 mb-6 uppercase">
          Data lokasi Anda hanya digunakan untuk perlindungan sistem dan tidak akan dibagikan ke pihak ketiga.
        </p>

        {error && <p className="text-red-500 font-bold text-sm mb-4">{error}</p>}

        <button
          onClick={handleContinue}
          disabled={loading}
          className="w-full bg-[#FDE047] text-black border-4 border-black py-3 px-4 font-black uppercase shadow-[4px_4px_0_0_#000] hover:translate-y-1 hover:shadow-none transition-all disabled:opacity-50 flex justify-center items-center gap-2"
        >
          {loading ? (
            <>
              {/* Simple Loading Spinner */}
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Memverifikasi...
            </>
          ) : (
            "Lanjutkan"
          )}
        </button>
      </div>
    </div>
  );
      }
