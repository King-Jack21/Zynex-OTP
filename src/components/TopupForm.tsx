"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TopupRecord } from "@/types";
import { formatDate, formatIDR } from "@/lib/utils";

const PRESETS = [10000, 25000, 50000, 100000];

const badge: Record<string, string> = {
  pending: "badge-yellow",
  approved: "badge-green",
  rejected: "badge-red",
};

const label: Record<string, string> = {
  pending: "Menunggu Verifikasi",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function TopupForm({
  initialTopups,
  minTopup,
}: {
  initialTopups: TopupRecord[];
  minTopup: number;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [created, setCreated] = useState<TopupRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value < minTopup) {
      setError(`Minimal topup adalah ${formatIDR(minTopup)}.`);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/topup/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error ?? "Gagal membuat topup.");
        return;
      }
      setCreated({
        id: json.data.id,
        user_email: "",
        amount_claimed: String(value),
        proof_url: "",
        status: "pending",
        created_at: new Date().toISOString(),
        verified_at: "",
        verified_by: "",
        note: "",
      });
      setMessage("Buat pembayaran sesuai nominal, lalu unggah bukti di bawah.");
    } finally {
      setLoading(false);
    }
  }

  async function submitUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!created) return;
    if (!file) {
      setError("Pilih file bukti pembayaran terlebih dahulu.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("topup_id", created.id);
      fd.append("proof", file);
      const res = await fetch("/api/topup/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!json.success) {
        setError(json.error ?? "Upload gagal. Coba lagi.");
        return;
      }
      setMessage("Bukti terkirim. Saldo bertambah setelah owner menyetujui via Telegram.");
      setFile(null);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        {!created ? (
          <div className="neo-card p-6">
            <h2 className="text-xl mb-4">Isi Saldo</h2>
            <form onSubmit={submitCreate} className="space-y-4">
              <div>
                <label className="neo-label" htmlFor="amount">Nominal Topup</label>
                <input
                  id="amount"
                  className="neo-input"
                  inputMode="numeric"
                  placeholder={`Minimal ${formatIDR(minTopup)}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmount(String(p))}
                    className="neo-btn neo-btn-outline !px-3 !py-1.5 text-xs"
                  >
                    {formatIDR(p)}
                  </button>
                ))}
              </div>
              {error && <p className="text-sm font-bold text-red-700">{error}</p>}
              <button type="submit" disabled={loading} className="neo-btn neo-btn-primary w-full">
                {loading ? "Memproses..." : "Lanjut ke Pembayaran QRIS"}
              </button>
            </form>
          </div>
        ) : (
          <div className="neo-card p-6 space-y-4">
            <h2 className="text-xl">Pembayaran QRIS</h2>
            <div className="border-4 border-black rounded-lg p-3 bg-krem_foto">
              <Image
                src="/assets/qris-owner.png"
                alt="QRIS Owner"
                width={320}
                height={380}
                className="mx-auto w-full max-w-[320px] h-auto"
              />
            </div>
            <p className="text-sm font-medium">
              Scan QRIS di atas, transfer sesuai nominal. Setelah bayar, upload bukti di bawah.
            </p>
            <div className="border-4 border-black rounded-lg bg-kuning p-3">
              <p className="text-xs font-bold uppercase">Nomor Referensi Topup</p>
              <p className="text-lg font-bold break-all">{created.id}</p>
              <p className="text-xs font-medium mt-1">Tulis referensi ini di berita transfer (opsional).</p>
            </div>
            <p className="text-sm font-bold">Nominal: {formatIDR(Number(created.amount_claimed))}</p>

            <form onSubmit={submitUpload} className="space-y-3">
              <label className="neo-label" htmlFor="proof">Bukti Pembayaran (PNG/JPG/WEBP, maks 5MB)</label>
              <input
                id="proof"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="neo-input !py-2 text-sm"
              />
              {error && <p className="text-sm font-bold text-red-700">{error}</p>}
              {message && <p className="text-sm font-bold text-green-800">{message}</p>}
              <button type="submit" disabled={uploading} className="neo-btn neo-btn-yellow w-full">
                {uploading ? "Mengunggah..." : "Upload Bukti Bayar"}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="neo-card p-6">
        <h2 className="text-xl mb-4">Riwayat Topup Anda</h2>
        {initialTopups.length === 0 ? (
          <p className="text-sm font-medium">Belum ada topup. Saldo bisa diisi lewat form di samping.</p>
        ) : (
          <ul className="space-y-3">
            {initialTopups.map((t) => (
              <li key={t.id} className="border-2 border-black/20 rounded-lg p-3 bg-krem_foto">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-bold text-sm break-all">{t.id}</span>
                  <span className={`badge ${badge[t.status] ?? "badge-blue"}`}>{label[t.status] ?? t.status}</span>
                </div>
                <div className="mt-1 text-sm font-medium flex justify-between">
                  <span>{formatIDR(Number(t.amount_claimed))}</span>
                  <span>{formatDate(t.created_at)}</span>
                </div>
                {t.proof_url && (
                  <a href={t.proof_url} target="_blank" rel="noreferrer" className="text-xs font-bold underline">
                    Lihat bukti pembayaran
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        <Link href="/order" className="neo-btn neo-btn-outline w-full mt-6">
          Lanjut Order Nokos
        </Link>
      </div>
    </div>
  );
}
