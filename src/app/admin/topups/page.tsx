import Image from "next/image";
import { redirect } from "next/navigation";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate, formatIDR } from "@/lib/utils";
import AdminTable, { type AdminColumn } from "@/components/AdminTable";
import type { TopupRecord } from "@/types";

const badge: Record<string, string> = {
  pending: "badge-yellow",
  approved: "badge-green",
  rejected: "badge-red",
};

export default async function AdminTopupsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  if (!isOwnerEmail(session.user.email)) redirect("/dashboard");

  const ids = await redis.smembers(keys.topupsIndex);
  let rows = (
    await Promise.all(ids.map((id) => redis.hgetall<TopupRecord>(keys.topup(id))))
  ).filter((t): t is TopupRecord => Boolean(t && t.id));

  if (searchParams.status && searchParams.status !== "all") {
    rows = rows.filter((t) => t.status === searchParams.status);
  }
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const columns: AdminColumn<TopupRecord>[] = [
    { key: "id", header: "ID", render: (t) => <span className="font-bold break-all">{t.id}</span> },
    { key: "user_email", header: "User", render: (t) => <span className="break-all">{t.user_name || ""}<br />{t.user_email}</span> },
    { key: "amount_claimed", header: "Nominal", render: (t) => formatIDR(Number(t.amount_claimed)) },
    { key: "status", header: "Status", render: (t) => <span className={`badge ${badge[t.status] ?? "badge-blue"}`}>{t.status}</span> },
    {
      key: "proof_url",
      header: "Bukti",
      render: (t) =>
        t.proof_url ? (
          <a href={t.proof_url} target="_blank" rel="noreferrer">
            <Image src={t.proof_url} alt="bukti" width={64} height={64} className="border-2 border-black object-cover" unoptimized />
          </a>
        ) : (
          "-"
        ),
    },
    { key: "created_at", header: "Tanggal", render: (t) => formatDate(t.created_at) },
    { key: "verified_at", header: "Diproses", render: (t) => formatDate(t.verified_at) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <h1 className="text-3xl">Semua Topup</h1>
      <AdminTable columns={columns} rows={rows} rowKey={(t) => t.id} emptyText="Belum ada data topup." />
    </div>
  );
}
