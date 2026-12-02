import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate, formatIDR, safeNumber } from "@/lib/utils";
import NeoCard from "@/components/NeoCard";
import NeoButton from "@/components/NeoButton";
import type { OrderRecord, TransactionRecord, UserRecord } from "@/types";

const txLabel: Record<string, string> = {
  topup: "Topup",
  purchase: "Pembelian",
  refund: "Refund",
  adjustment: "Penyesuaian",
};

const txBadge: Record<string, string> = {
  topup: "badge-green",
  purchase: "badge-blue",
  refund: "badge-yellow",
  adjustment: "badge-red",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  const email = session.user.email;

  const rawUser = await redis.hgetall<UserRecord>(keys.user(email));
  const user: UserRecord = rawUser ?? {
    id: email,
    email,
    name: "",
    image: "",
    role: "user",
    balance: "0",
    created_at: "",
    last_login: "",
    ip: "",
    city: "",
    country: "",
    lat: "",
    lon: "",
  };
  const orderIds = await redis.smembers(keys.ordersByUser(email));
  const orders = (
    await Promise.all(orderIds.map((id) => redis.hgetall<OrderRecord>(keys.order(id))))
  ).filter((o): o is OrderRecord => Boolean(o && o.id));

  const active = orders.filter((o) => o.status === "WAIT_CODE" || o.status === "PENDING");
  const done = orders.filter((o) => o.status === "COMPLETED");

  const txIds = await redis.smembers(keys.transactionsByUser(email));
  const txns = (
    await Promise.all(txIds.map((id) => redis.hgetall<TransactionRecord>(keys.transaction(id))))
  )
    .filter((t): t is TransactionRecord => Boolean(t && t.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);

  const balance = safeNumber(user.balance);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10 space-y-6 md:space-y-8 pb-24 md:pb-10">
      {/* Header Section */}
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-xs md:text-sm font-bold uppercase tracking-wider mb-1">Selamat datang</p>
          <h1 className="text-2xl md:text-4xl font-display uppercase leading-tight break-words">
            {user.name || email}
          </h1>
          {user.role === "owner" && (
            <span className="badge badge-red mt-2 inline-block">OWNER</span>
          )}
        </div>
        
        {/* Tombol aksi */}
        <div className="grid grid-cols-2 md:flex md:flex-wrap gap-3 w-full md:w-auto">
          <NeoButton href="/topup" variant="yellow" className="w-full md:w-auto text-sm md:text-base py-2 md:py-3">
            Topup Saldo
          </NeoButton>
          <NeoButton href="/order" variant="primary" className="w-full md:w-auto text-sm md:text-base py-2 md:py-3">
            Order Nokos
          </NeoButton>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <NeoCard title="Saldo Anda" className="p-4 md:p-6">
          <p className="text-2xl md:text-3xl font-black">{formatIDR(balance)}</p>
        </NeoCard>
        <NeoCard title="Order Aktif" className="p-4 md:p-6">
          <p className="text-2xl md:text-3xl font-black">{active.length}</p>
        </NeoCard>
        <NeoCard title="Order Selesai" className="p-4 md:p-6">
          <p className="text-2xl md:text-3xl font-black">{done.length}</p>
        </NeoCard>
      </div>

      {/* Detail Section */}
      <div className="grid gap-6 md:gap-8 lg:grid-cols-2">
        {/* List Order Aktif */}
        <NeoCard title="Order Aktif">
          {active.length === 0 ? (
            <p className="text-sm font-medium">Tidak ada order berjalan. Mulai order baru kapan saja.</p>
          ) : (
            <ul className="space-y-3">
              {active.map((o) => (
                <li key={o.id} className="border-2 border-black/20 rounded-lg p-3 bg-krem_foto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="overflow-hidden">
                    <p className="font-bold text-sm break-all">{o.id}</p>
                    <p className="text-xs font-medium mt-1">{o.product_code} · {o.phone_number || "nomor belum tersedia"}</p>
                  </div>
                  <Link href={`/order/${o.id}`} className="neo-btn neo-btn-primary !px-4 !py-2 text-xs shrink-0 text-center">
                    Lihat
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </NeoCard>

        {/* List Transaksi */}
        <NeoCard title="5 Transaksi Terakhir">
          {txns.length === 0 ? (
            <p className="text-sm font-medium">Belum ada transaksi.</p>
          ) : (
            <ul className="space-y-3">
              {txns.map((t) => (
                <li key={t.id} className="border-2 border-black/20 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className={`badge ${txBadge[t.type] ?? "badge-blue"}`}>{txLabel[t.type] ?? t.type}</span>
                    <p className="text-xs font-medium mt-1">{formatDate(t.created_at)} · {t.reference}</p>
                  </div>
                  <p className={`font-black text-sm md:text-base ${t.type === "refund" ? "text-green-800" : ""}`}>
                    {t.type === "refund" ? "+" : "-"}{formatIDR(safeNumber(t.amount))}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/history" className="neo-btn neo-btn-outline w-full mt-4 text-center">Lihat Semua Riwayat</Link>
        </NeoCard>
      </div>
    </div>
  );
              }
