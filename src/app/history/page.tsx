import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate, formatIDR, safeNumber } from "@/lib/utils";
import NeoCard from "@/components/NeoCard";
import type { OrderRecord, TransactionRecord } from "@/types";

const txLabel: Record<string, string> = {
  topup: "Topup",
  purchase: "Pembelian",
  refund: "Refund",
  adjustment: "Penyesuaian",
};

const orderBadge: Record<string, string> = {
  PENDING: "badge-blue",
  WAIT_CODE: "badge-yellow",
  COMPLETED: "badge-green",
  CANCELLED: "badge-red",
  EXPIRED: "badge-red",
  FAILED: "badge-red",
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  const email = session.user.email;
  const tab = searchParams.tab === "orders" ? "orders" : "transactions";

  const txIds = await redis.smembers(keys.transactionsByUser(email));
  const txns = (
    await Promise.all(txIds.map((id) => redis.hgetall<TransactionRecord>(keys.transaction(id))))
  )
    .filter((t): t is TransactionRecord => Boolean(t && t.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const orderIds = await redis.smembers(keys.ordersByUser(email));
  const orders = (
    await Promise.all(orderIds.map((id) => redis.hgetall<OrderRecord>(keys.order(id))))
  )
    .filter((o): o is OrderRecord => Boolean(o && o.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <h1 className="text-3xl">Riwayat</h1>

      <div className="flex gap-3">
        <Link
          href="/history?tab=transactions"
          className={`neo-btn !px-4 !py-2 text-xs ${tab === "transactions" ? "neo-btn-yellow" : "neo-btn-outline"}`}
        >
          Transaksi
        </Link>
        <Link
          href="/history?tab=orders"
          className={`neo-btn !px-4 !py-2 text-xs ${tab === "orders" ? "neo-btn-yellow" : "neo-btn-outline"}`}
        >
          Order
        </Link>
      </div>

      {tab === "transactions" ? (
        <NeoCard>
          {txns.length === 0 ? (
            <p className="font-medium text-sm">Belum ada transaksi.</p>
          ) : (
            <ul className="space-y-3">
              {txns.map((t) => (
                <li key={t.id} className="border-2 border-black/20 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="badge badge-blue">{txLabel[t.type] ?? t.type}</span>
                    <p className="text-xs font-medium mt-1">{formatDate(t.created_at)} · Referensi: {t.reference}</p>
                    {t.note ? <p className="text-xs font-medium">{t.note}</p> : null}
                  </div>
                  <div className="text-right">
                    <p className="font-black">{t.type === "refund" ? "+" : "-"}{formatIDR(safeNumber(t.amount))}</p>
                    <p className="text-xs font-medium">Saldo: {formatIDR(safeNumber(t.balance_after))}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </NeoCard>
      ) : (
        <NeoCard>
          {orders.length === 0 ? (
            <p className="font-medium text-sm">Belum ada order.</p>
          ) : (
            <ul className="space-y-3">
              {orders.map((o) => (
                <li key={o.id} className="border-2 border-black/20 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm break-all">{o.id}</span>
                      <span className={`badge ${orderBadge[o.status] ?? "badge-blue"}`}>{o.status}</span>
                    </div>
                    <p className="text-xs font-medium mt-1">
                      {o.product_code} · {o.country} · {o.phone_number || "-"}
                    </p>
                    <p className="text-xs font-medium">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-black">{formatIDR(safeNumber(o.price_sell))}</p>
                    <Link href={`/order/${o.id}`} className="text-xs font-bold underline">Lihat detail</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </NeoCard>
      )}
    </div>
  );
}
