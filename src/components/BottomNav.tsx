"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { name: "Deposit", path: "/topup", icon: "M12 4v16m8-8H4" },
  { name: "Order", path: "/order", icon: "M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" },
  { name: "Home", path: "/dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
  { name: "Activity", path: "/history", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" },
  { name: "Profile", path: "/profile", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
];

export default function BottomNav() {
  const pathname = usePathname();

  // KALAU DI HALAMAN LANDING, JANGAN TAMPILIN NAVBAR BAWAH
  if (pathname === "/") {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t-4 border-black pb-safe md:hidden">
      <div className="flex justify-around items-end h-16 px-1">
        {navItems.map((item) => {
          const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname.startsWith(item.path));
          const isHome = item.name === "Home";
          
          return (
            <Link
              key={item.name}
              href={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-0.5 ${
                isActive ? "text-[#1E3A8A]" : "text-black"
              }`}
            >
              <div className={`${isHome ? "bg-[#FDE047] border-2 border-black rounded-full p-1.5 -mt-5 shadow-[2px_2px_0_0_#000]" : ""}`}>
                <svg
                  className={`${isHome ? "w-6 h-6" : "w-5 h-5"}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                </svg>
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-tighter ${isHome ? "mt-1" : "mt-0.5"}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
              }
