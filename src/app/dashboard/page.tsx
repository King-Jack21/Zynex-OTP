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
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase">Selamat datang</p>
          <h1 className="text-3xl md:text-4xl">{user.name || email}</h1>
          {user.role === "owner" && <span className="badge badge-red mt-2 inline-block">OWNER</span>}
        </div>
        <div className="flex flex-wrap gap-3">
          <NeoButton href="/topup" variant="yellow">Topup Saldo</NeoButton>
          <NeoButton href="/order" variant="primary">Order Nokos</NeoButton>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <NeoCard title="Saldo Anda">
          <p className="text-3xl font-black">{formatIDR(balance)}</p>
        </NeoCard>
        <NeoCard title="Order Aktif">
          <p className="text-3xl font-black">{active.length}</p>
        </NeoCard>
        <NeoCard title="Order Selesai">
          <p className="text-3xl font-black">{done.length}</p>
        </NeoCard>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <NeoCard title="Order Aktif">
          {active.length === 0 ? (
            <p className="text-sm font-medium">Tidak ada order berjalan. Mulai order baru kapan saja.</p>
          ) : (
            <ul className="space-y-3">
              {active.map((o) => (
                <li key={o.id} className="border-2 border-black/20 rounded-lg p-3 bg-krem_foto flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm break-all">{o.id}</p>
                    <p className="text-xs font-medium">{o.product_code} · {o.phone_number || "nomor belum tersedia"}</p>
                  </div>
                  <Link href={`/order/${o.id}`} className="neo-btn neo-btn-primary !px-3 !py-1.5 text-xs shrink-0">
                    Lihat
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </NeoCard>

        <NeoCard title="5 Transaksi Terakhir">
          {txns.length === 0 ? (
            <p className="text-sm font-medium">Belum ada transaksi.</p>
          ) : (
            <ul className="space-y-3">
              {txns.map((t) => (
                <li key={t.id} className="border-2 border-black/20 rounded-lg p-3 flex items-center justify-between gap-3">
                  <div>
                    <span className={`badge ${txBadge[t.type] ?? "badge-blue"}`}>{txLabel[t.type] ?? t.type}</span>
                    <p className="text-xs font-medium mt-1">{formatDate(t.created_at)} · {t.reference}</p>
                  </div>
                  <p className={`font-black ${t.type === "refund" ? "text-green-800" : ""}`}>
                    {t.type === "refund" ? "+" : "-"}{formatIDR(safeNumber(t.amount))}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/history" className="neo-btn neo-btn-outline w-full mt-4">Lihat Semua Riwayat</Link>
        </NeoCard>
      </div>
    </div>
  );
    }
                  
