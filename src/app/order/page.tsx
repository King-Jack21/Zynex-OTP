import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { safeNumber } from "@/lib/utils";
import OrderForm from "@/components/OrderForm";

export default async function OrderPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  const email = session.user.email;

  const rawUser = await redis.hgetall(keys.user(email));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-10 pb-24 md:pb-10">
      <h1 className="text-2xl md:text-3xl font-display uppercase mb-6">Order Nomor Kosong</h1>
      <OrderForm balance={safeNumber(rawUser?.balance)} />
    </div>
  );
}
