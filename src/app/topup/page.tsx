import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { getSettings } from "@/lib/settings";
import TopupForm from "@/components/TopupForm";
import type { TopupRecord } from "@/types";

export default async function TopupPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  const email = session.user.email;

  const settings = await getSettings();
  const topIds = await redis.smembers(keys.topupsByUser(email));
  const topups = (
    await Promise.all(topIds.map((id) => redis.hgetall<TopupRecord>(keys.topup(id))))
  )
    .filter((t): t is TopupRecord => Boolean(t && t.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl mb-6">Topup Saldo</h1>
      <TopupForm initialTopups={topups} minTopup={settings.min_topup} />
    </div>
  );
}
