"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import NeoButton from "@/components/NeoButton";

export default function LoginPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="neo-card p-8 text-center">
        <Image
          src="/logo/logo-full.svg"
          alt="ZYNEXOTP"
          width={200}
          height={48}
          className="mx-auto mb-6"
        />
        <h1 className="text-2xl mb-2">Masuk ke Akun Anda</h1>
        <p className="mb-8 text-sm font-medium">
          Gunakan akun Google untuk login cepat. Data akun dan saldo tersimpan otomatis.
        </p>
        <NeoButton
          variant="primary"
          className="w-full"
          onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
        >
          Login dengan Google
        </NeoButton>
        <p className="mt-6 text-xs font-bold uppercase text-black/50">
          Dengan login, Anda menyetujui saldo dipakai untuk pembelian nomor kosong.
        </p>
      </div>
    </div>
  );
}
