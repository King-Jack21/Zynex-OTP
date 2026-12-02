import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatIDR, safeNumber } from "@/lib/utils";
import NeoCard from "@/components/NeoCard";
import AdminPendingList from "@/components/AdminPendingList";
import type { OrderRecord, TopupRecord } from "@/types";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  if (!isOwnerEmail(session.user.email)) redirect("/dashboard");

  const [totalUsers, pendingCount, activeOrders, topupIds, orderIds] = await Promise.all([
    redis.scard(keys.usersIndex),
    redis.scard(keys.topupsPending),
    redis.scard(keys.ordersActive),
    redis.smembers(keys.topupsIndex),
    redis.smembers(keys.ordersIndex),
  ]);

  const topups = (
    await Promise.all(topupIds.map((id) => redis.hgetall<TopupRecord>(keys.topup(id))))
  ).filter((t): t is TopupRecord => Boolean(t && t.id));

  const orders = (
    await Promise.all(orderIds.map((id) => redis.hgetall<OrderRecord>(keys.order(id))))
  ).filter((o): o is OrderRecord => Boolean(o && o.id));

  const today = new Date().toISOString().slice(0, 10);
  const ordersToday = orders.filter((o) => o.created_at?.slice(0, 10) === today).length;
  const revenue = topups
    .filter((t) => t.status === "approved")
    .reduce((sum, t) => sum + safeNumber(t.amount_claimed), 0);

  const pendingItems = topups
    .filter((t) => t.status === "pending")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Dashboard Owner</h1>
        <div className="flex gap-2">
          <Link href="/admin/users" className="neo-btn neo-btn-outline !px-4 !py-2 text-xs">Users</Link>
          <Link href="/admin/topups" className="neo-btn neo-btn-outline !px-4 !py-2 text-xs">Topups</Link>
          <Link href="/admin/orders" className="neo-btn neo-btn-outline !px-4 !py-2 text-xs">Orders</Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <NeoCard title="Total User">
          <p className="text-3xl font-black">{totalUsers}</p>
        </NeoCard>
        <NeoCard title="Order Hari Ini">
          <p className="text-3xl font-black">{ordersToday}</p>
        </NeoCard>
        <NeoCard title="Topup Approved (Revenue)">
          <p className="text-3xl font-black">{formatIDR(revenue)}</p>
        </NeoCard>
        <NeoCard title="Order Aktif">
          <p className="text-3xl font-black">{activeOrders}</p>
        </NeoCard>
      </div>

      <NeoCard title={`Topup Pending (${pendingCount})`}>
        <AdminPendingList items={pendingItems} />
      </NeoCard>

      <NeoCard title="Catatan Saldo Provider">
        <p className="text-sm font-medium">
          Saldo provider RuangOTP tidak memiliki endpoint REST yang terdokumentasi pada paket ini,
          sehingga nilai provider diambil manual dari dashboard RuangOTP. Pastikan saldo provider
          cukup sebelum memasarkan layanan dengan volume tinggi.
        </p>
      </NeoCard>
    </div>
  );
}
