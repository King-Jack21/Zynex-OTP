"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdjustBalanceForm({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, amount: value, note }),
      });
      const json = await res.json();
      if (json.success) {
        setOpen(false);
        setAmount("");
        setNote("");
        router.refresh();
      } else {
        alert(json.error ?? "Gagal mengubah saldo.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="neo-btn neo-btn-yellow !px-3 !py-1.5 text-xs">
        Ubah Saldo
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2 border-2 border-black rounded-lg p-2 bg-white min-w-[220px]">
      <input
        className="neo-input !py-1.5 text-xs"
        placeholder="Nominal (boleh minus)"
        inputMode="numeric"
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/[^0-9-]/g, ""))}
      />
      <input
        className="neo-input !py-1.5 text-xs"
        placeholder="Catatan (opsional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="neo-btn neo-btn-green !px-3 !py-1 text-xs">
          {busy ? "..." : "Simpan"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="neo-btn neo-btn-red !px-3 !py-1 text-xs">
          Batal
        </button>
      </div>
    </form>
  );
}
