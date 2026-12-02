"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TopupRecord } from "@/types";
import { formatDate, formatIDR } from "@/lib/utils";

export default function AdminPendingList({ items }: { items: TopupRecord[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");

  async function act(id: string, action: "approve" | "reject") {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/topups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json();
      if (json.success) router.refresh();
      else alert(json.error ?? "Gagal memproses topup.");
    } finally {
      setBusyId("");
    }
  }

  if (items.length === 0) {
    return <p className="text-sm font-medium">Tidak ada topup pending. Semua sudah diproses.</p>;
  }

  return (
    <ul className="space-y-4">
      {items.map((t) => (
        <li key={t.id} className="border-4 border-black rounded-lg p-4 bg-krem_foto flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[220px]">
            <p className="font-bold break-all">{t.id}</p>
            <p className="text-sm font-medium">{t.user_name || t.user_email}</p>
            <p className="text-xs font-medium">{t.user_email}</p>
            <p className="text-xs font-medium mt-1">
              {formatIDR(Number(t.amount_claimed))} · {formatDate(t.created_at)}
            </p>
            <p className="text-xs font-medium">
              {t.city}, {t.country} · IP {t.ip}
            </p>
            {t.proof_url && (
              <a href={t.proof_url} target="_blank" rel="noreferrer" className="text-xs font-bold underline block mt-1">
                Lihat bukti pembayaran
              </a>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => act(t.id, "approve")}
              disabled={busyId === t.id}
              className="neo-btn neo-btn-green !px-4 !py-2 text-xs"
            >
              {busyId === t.id ? "..." : "Approve"}
            </button>
            <button
              type="button"
              onClick={() => act(t.id, "reject")}
              disabled={busyId === t.id}
              className="neo-btn neo-btn-red !px-4 !py-2 text-xs"
            >
              {busyId === t.id ? "..." : "Reject"}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
