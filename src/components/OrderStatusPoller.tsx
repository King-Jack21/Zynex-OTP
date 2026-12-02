"use client";

import { useCallback, useEffect, useState } from "react";
import type { OrderRecord, OrderStatus } from "@/types";
import { formatDate, formatIDR } from "@/lib/utils";

const statusBadge: Record<OrderStatus, string> = {
  PENDING: "badge-blue",
  WAIT_CODE: "badge-yellow",
  COMPLETED: "badge-green",
  CANCELLED: "badge-red",
  EXPIRED: "badge-red",
  FAILED: "badge-red",
};

const statusLabel: Record<OrderStatus, string> = {
  PENDING: "Menunggu Provider",
  WAIT_CODE: "Menunggu OTP",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  FAILED: "Gagal",
};

export default function OrderStatusPoller({ initial }: { initial: OrderRecord }) {
  const [order, setOrder] = useState<OrderRecord>(initial);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState<"" | "cancel" | "complete">("");
  const [copied, setCopied] = useState(false);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${initial.id}/status`, { cache: "no-store" });
      const json = await res.json();
      if (json.success) setOrder(json.data as OrderRecord);
    } catch {
      /* polling hiccup: keep showing last known state */
    }
  }, [initial.id]);

  useEffect(() => {
    const pollTimer = setInterval(poll, 5000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(pollTimer);
      clearInterval(clock);
    };
  }, [poll]);

  const remainingMs = Math.max(0, new Date(order.expires_at).getTime() - now);
  const remainingSec = Math.floor(remainingMs / 1000);
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");

  async function cancel() {
    setBusy("cancel");
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, { method: "POST" });
      const json = await res.json();
      if (json.success) setOrder((o) => ({ ...o, status: "CANCELLED" }));
      else alert(json.error ?? "Gagal membatalkan order.");
    } finally {
      setBusy("");
    }
  }

  async function complete() {
    setBusy("complete");
    try {
      const res = await fetch(`/api/orders/${order.id}/complete`, { method: "POST" });
      const json = await res.json();
      if (json.success) setOrder((o) => ({ ...o, status: "COMPLETED" }));
    } finally {
      setBusy("");
    }
  }

  async function copyOtp() {
    if (!order.otp_code) return;
    await navigator.clipboard.writeText(order.otp_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const active = order.status === "WAIT_CODE" || order.status === "PENDING";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="neo-card p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-xl">Status Order</h2>
          <span className={`badge ${statusBadge[order.status]}`}>{statusLabel[order.status]}</span>
        </div>

        <div>
          <p className="neo-label">Nomor Telepon</p>
          <p className="text-2xl font-black border-4 border-black rounded-lg bg-krem_foto px-4 py-3 break-all">
            {order.phone_number || "Menunggu nomor dari provider..."}
          </p>
        </div>

        <div>
          <p className="neo-label">Timer Berakhir</p>
          <p className="text-2xl font-black border-4 border-black rounded-lg bg-kuning px-4 py-3">
            {mm}:{ss}
          </p>
        </div>

        <div className="text-sm font-medium space-y-1">
          <p>ID Order: <span className="font-bold break-all">{order.id}</span></p>
          <p>Layanan: <span className="font-bold">{order.product_code}</span> · Negara: <span className="font-bold">{order.country}</span></p>
          <p>Harga Jual: <span className="font-bold">{formatIDR(Number(order.price_sell))}</span></p>
          <p>Dibuat: {formatDate(order.created_at)}</p>
        </div>

        {active && (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={cancel} disabled={busy === "cancel"} className="neo-btn neo-btn-red">
              {busy === "cancel" ? "Membatalkan..." : "Batalkan & Refund"}
            </button>
          </div>
        )}
      </div>

      <div className="neo-card p-6 space-y-4">
        <h2 className="text-xl">Kode OTP</h2>
        {order.otp_code ? (
          <>
            <div className="border-4 border-black rounded-lg bg-aksen_hijau px-4 py-6 text-center">
              <p className="neo-label">OTP Masuk</p>
              <p className="text-4xl font-black tracking-widest">{order.otp_code}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={copyOtp} className="neo-btn neo-btn-yellow">
                {copied ? "Tersalin!" : "Salin OTP"}
              </button>
              {(order.status === "WAIT_CODE" || order.status === "PENDING") && (
                <button type="button" onClick={complete} disabled={busy === "complete"} className="neo-btn neo-btn-green">
                  {busy === "complete" ? "Memproses..." : "Tandai Selesai"}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="border-4 border-dashed border-black/40 rounded-lg p-8 text-center">
            <p className="font-bold">OTM belum masuk.</p>
            <p className="text-sm font-medium mt-1">Halaman ini memperbarui otomatis setiap 5 detik. Pantau hingga kode muncul.</p>
          </div>
        )}
        {order.status === "CANCELLED" && (
          <p className="text-sm font-bold">Order dibatalkan. Saldo telah dikembalikan ke akun Anda.</p>
        )}
      </div>
    </div>
  );
}
