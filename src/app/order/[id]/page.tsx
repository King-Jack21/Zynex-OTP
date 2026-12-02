import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import OrderStatusPoller from "@/components/OrderStatusPoller";
import NeoCard from "@/components/NeoCard";
import type { OrderRecord } from "@/types";

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");

  const order = await redis.hgetall<OrderRecord>(keys.order(params.id));
  if (!order || !order.id) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <NeoCard>
          <h1 className="text-2xl mb-3">Order tidak ditemukan</h1>
          <Link href="/dashboard" className="neo-btn neo-btn-primary">Kembali ke Dashboard</Link>
        </NeoCard>
      </div>
    );
  }

  if (order.user_email !== session.user.email && !isOwnerEmail(session.user.email)) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl">Detail Order</h1>
        <Link href="/dashboard" className="neo-btn neo-btn-outline !px-4 !py-2 text-xs">Kembali</Link>
      </div>
      <OrderStatusPoller initial={order} />
    </div>
  );
}
