import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate, formatIDR, safeNumber } from "@/lib/utils";
import AdminTable, { type AdminColumn } from "@/components/AdminTable";
import type { OrderRecord } from "@/types";

const badge: Record<string, string> = {
  PENDING: "badge-blue",
  WAIT_CODE: "badge-yellow",
  COMPLETED: "badge-green",
  CANCELLED: "badge-red",
  EXPIRED: "badge-red",
  FAILED: "badge-red",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  if (!isOwnerEmail(session.user.email)) redirect("/dashboard");

  const ids = await redis.smembers(keys.ordersIndex);
  let rows = (
    await Promise.all(ids.map((id) => redis.hgetall<OrderRecord>(keys.order(id))))
  ).filter((o): o is OrderRecord => Boolean(o && o.id));

  if (searchParams.status && searchParams.status !== "all") {
    rows = rows.filter((o) => o.status === searchParams.status);
  }
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const columns: AdminColumn<OrderRecord>[] = [
    { key: "id", header: "ID", render: (o) => <span className="font-bold break-all">{o.id}</span> },
    { key: "user_email", header: "User", render: (o) => <span className="break-all">{o.user_email}</span> },
    { key: "product_code", header: "Layanan", render: (o) => `${o.product_code} / ${o.country}` },
    { key: "phone_number", header: "Nomor", render: (o) => o.phone_number || "-" },
    { key: "status", header: "Status", render: (o) => <span className={`badge ${badge[o.status] ?? "badge-blue"}`}>{o.status}</span> },
    { key: "price_sell", header: "Harga Jual", render: (o) => formatIDR(safeNumber(o.price_sell)) },
    { key: "created_at", header: "Dibuat", render: (o) => formatDate(o.created_at) },
    {
      key: "detail",
      header: "Detail",
      render: (o) => (
        <Link href={`/order/${o.id}`} className="font-bold underline text-biru_tua">
          Buka
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <h1 className="text-3xl">Semua Order</h1>
      <AdminTable columns={columns} rows={rows} rowKey={(o) => o.id} emptyText="Belum ada order." />
    </div>
  );
}
