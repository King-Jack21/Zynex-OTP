import { redirect } from "next/navigation";
import { auth, isOwnerEmail } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate, formatIDR, safeNumber } from "@/lib/utils";
import AdminTable, { type AdminColumn } from "@/components/AdminTable";
import AdjustBalanceForm from "@/components/AdjustBalanceForm";
import type { UserRecord } from "@/types";

export default async function AdminUsersPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  if (!isOwnerEmail(session.user.email)) redirect("/dashboard");

  const emails = await redis.smembers(keys.usersIndex);
  const users = (
    await Promise.all(emails.map((email) => redis.hgetall<UserRecord>(keys.user(email))))
  ).filter((u): u is UserRecord => Boolean(u && u.email));
  users.sort((a, b) => (a.created_at > b.created_at ? 1 : -1));

  const columns: AdminColumn<UserRecord>[] = [
    { key: "email", header: "Email", render: (u) => <span className="font-bold break-all">{u.email}</span> },
    { key: "name", header: "Nama", render: (u) => u.name || "-" },
    {
      key: "role",
      header: "Role",
      render: (u) => <span className={`badge ${u.role === "owner" ? "badge-red" : "badge-blue"}`}>{u.role}</span>,
    },
    { key: "balance", header: "Saldo", render: (u) => formatIDR(safeNumber(u.balance)) },
    {
      key: "location",
      header: "Lokasi",
      render: (u) => `${u.city || "Unknown"}, ${u.country || "Unknown"}`,
    },
    { key: "last_login", header: "Login Terakhir", render: (u) => formatDate(u.last_login) },
    {
      key: "maps",
      header: "Maps",
      render: (u) =>
        u.lat !== "Unknown" && u.lon !== "Unknown" ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${u.lat},${u.lon}`}
            target="_blank"
            rel="noreferrer"
            className="font-bold underline text-biru_tua"
          >
            Buka
          </a>
        ) : (
          "-"
        ),
    },
    { key: "action", header: "Aksi", render: (u) => <AdjustBalanceForm email={u.email} /> },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <h1 className="text-3xl">Semua User</h1>
      <AdminTable columns={columns} rows={users} rowKey={(u) => u.email} emptyText="Belum ada user terdaftar." />
    </div>
  );
     }
