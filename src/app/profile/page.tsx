import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { redis, keys } from "@/lib/redis";
import { formatDate } from "@/lib/utils";
import NeoCard from "@/components/NeoCard";
import NeoButton from "@/components/NeoButton";
import type { UserRecord } from "@/types";
import { signOut } from "@/auth"; // Sesuaikan dengan setup auth lo

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  
  const user = await redis.hgetall<UserRecord>(keys.user(session.user.email));

  if (!user) redirect("/login");

  async function doLogout() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 md:py-10 pb-24 md:pb-10">
      <h1 className="text-2xl md:text-3xl font-display uppercase mb-6">Profil Saya</h1>
      
      <NeoCard className="p-6 space-y-4">
        <div className="flex flex-col items-center gap-4 border-b-4 border-black pb-6 mb-2">
          {user.image ? (
            <img src={user.image} alt="Avatar" className="w-24 h-24 rounded-full border-4 border-black shadow-[4px_4px_0_0_#000]" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-[#7DD3FC] border-4 border-black flex items-center justify-center text-3xl font-black shadow-[4px_4px_0_0_#000]">
              {user.name?.charAt(0) || "U"}
            </div>
          )}
          <div className="text-center">
            <h2 className="text-xl font-black uppercase">{user.name}</h2>
            <p className="text-sm font-medium">{user.email}</p>
            <span className="badge badge-blue mt-2 inline-block uppercase">{user.role}</span>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between border-b-2 border-dashed border-gray-300 pb-2">
            <span className="font-bold">Lokasi Terdaftar</span>
            <span>{user.city || "Unknown"}, {user.country || "Unknown"}</span>
          </div>
          <div className="flex justify-between border-b-2 border-dashed border-gray-300 pb-2">
            <span className="font-bold">Terakhir Login</span>
            <span>{user.last_login ? formatDate(user.last_login) : "-"}</span>
          </div>
          <div className="flex justify-between pb-2">
            <span className="font-bold">Terdaftar Sejak</span>
            <span>{user.created_at ? formatDate(user.created_at) : "-"}</span>
          </div>
        </div>

        <form action={doLogout} className="pt-4">
          <button type="submit" className="neo-btn w-full bg-[#FCA5A5] text-black font-black uppercase">
            Keluar Akun
          </button>
        </form>
      </NeoCard>
    </div>
  );
          }
