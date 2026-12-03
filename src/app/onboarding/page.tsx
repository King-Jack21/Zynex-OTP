"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function OnboardingPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Menyiapkan sistem...");

  useEffect(() => {
    // Simulasi loading progress bar
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95; // Berhenti di 95% nunggu popup GPS
        }
        return prev + Math.floor(Math.random() * 10) + 1;
      });
    }, 300);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress >= 90) {
      setStatusText("Memverifikasi keamanan perangkat...");
    }
    if (progress >= 95) {
      // Pas nyampe 95%, kita panggil popup GPS
      triggerGeolocation();
    }
  }, [progress]);

  const triggerGeolocation = () => {
    if (!navigator.geolocation) {
      finishOnboarding();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setStatusText("Menyinkronkan data...");
        try {
          const { latitude, longitude } = position.coords;
          await fetch("/api/auth/update-location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lat: latitude, lon: longitude }),
          });
        } catch (err) {
          console.error("Gagal update lokasi", err);
        } finally {
          setProgress(100);
          setTimeout(finishOnboarding, 800);
        }
      },
      (err) => {
        console.warn("User nolak/matiin GPS:", err);
        // Kalo nolak, tetep selesaiin loading
        setProgress(100);
        setTimeout(finishOnboarding, 800);
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 0 } // Set High Accuracy
    );
  };

  const finishOnboarding = () => {
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[linear-gradient(to_right,#E5E5E5_1px,transparent_1px),linear-gradient(to_bottom,#E5E5E5_1px,transparent_1px)] bg-[size:40px_40px]">
      <div className="max-w-md w-full bg-white border-4 border-black p-8 shadow-[8px_8px_0_0_#000] text-center">
        
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/logo/logo-full.svg" alt="ZYNEXOTP" width={200} height={50} className="w-auto h-12" />
        </div>

        <h1 className="text-xl font-black uppercase mb-2">Memverifikasi Sesi Anda</h1>
        <p className="text-xs font-bold text-gray-500 mb-8 uppercase">Mohon tunggu sebentar, jangan tutup halaman ini.</p>

        {/* Progress Bar Neobrutalis */}
        <div className="w-full h-8 border-4 border-black bg-white mb-4 relative overflow-hidden">
          <div 
            className="h-full bg-[#FDE047] border-r-4 border-black transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          ></div>
          <div className="absolute inset-0 flex items-center justify-center text-xs font-black">
            {progress}%
          </div>
        </div>

        <p className="text-sm font-bold animate-pulse">{statusText}</p>

      </div>
    </div>
  );
}
