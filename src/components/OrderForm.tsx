"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CountryItem, PriceServer, ServiceItem } from "@/types";
import { formatIDR } from "@/lib/utils";
import CountrySelect from "./CountrySelect";
import ServiceSelect from "./ServiceSelect";

export default function OrderForm({ balance }: { balance: number }) {
  const router = useRouter();
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [servers, setServers] = useState<PriceServer[]>([]);
  const [country, setCountry] = useState("");
  const [service, setService] = useState("");
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/ruangotp/products")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setCountries(j.data);
        else setError(j.error ?? "Gagal memuat daftar negara.");
      })
      .catch(() => setError("Gagal memuat daftar negara."))
      .finally(() => setLoadingCountries(false));
  }, []);

  async function onCountryChange(value: string) {
    setCountry(value);
    setService("");
    setServices([]);
    setServers([]);
    if (!value) return;
    setLoadingServices(true);
    try {
      const res = await fetch(`/api/ruangotp/products?country=${encodeURIComponent(value)}`);
      const json = await res.json();
      if (json.success) setServices(json.data);
      else setError(json.error ?? "Gagal memuat layanan.");
    } finally {
      setLoadingServices(false);
    }
  }

  async function onServiceChange(value: string) {
    setService(value);
    setServers([]);
    if (!value || !country) return;
    setLoadingPrices(true);
    setError("");
    try {
      const res = await fetch(`/api/ruangotp/price?service=${encodeURIComponent(value)}&country=${encodeURIComponent(country)}`);
      const json = await res.json();
      if (json.success) {
        setServers(json.data.servers || []);
      } else {
        setError(json.error ?? "Gagal memuat harga.");
      }
    } finally {
      setLoadingPrices(false);
    }
  }

  async function buy(server: PriceServer) {
    setError("");
    setBuyingId(server.provider_id);
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service,
          country,
          provider_id: server.provider_id,
          provider_price: server.price_buy,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error ?? "Gagal membuat order.");
        return;
      }
      router.push(`/order/${json.data.id}`);
    } finally {
      setBuyingId(null);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Info Saldo */}
      <div className="bg-[#FDE047] border-4 border-black p-4 shadow-[4px_4px_0_0_#000] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <span className="font-black uppercase text-sm md:text-base">Saldo Lo Saat Ini</span>
        <span className="font-black text-xl md:text-2xl">{formatIDR(balance)}</span>
      </div>

      {/* Card Form Pilih */}
      <div className="bg-white border-4 border-black p-4 md:p-6 shadow-[6px_6px_0_0_#000]">
        <h2 className="text-xl md:text-2xl font-black uppercase mb-5">Buat Order Nokos</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block font-black uppercase mb-2 text-sm">1. Pilih Negara</label>
            <CountrySelect
              countries={countries}
              value={country}
              onChange={onCountryChange}
              disabled={loadingCountries}
            />
          </div>
          <div>
            <label className="block font-black uppercase mb-2 text-sm">2. Pilih Layanan</label>
            <ServiceSelect
              services={services}
              value={service}
              onChange={onServiceChange}
              disabled={!country || loadingServices}
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-[#FCA5A5] border-2 border-black font-bold text-sm text-black">
            {error}
          </div>
        )}
      </div>

      {loadingPrices && (
        <div className="bg-white border-4 border-black p-6 shadow-[6px_6px_0_0_#000] animate-pulse text-center font-black">
          Memuat harga server...
        </div>
      )}

      {/* List Server (Grid 2-3 Kolom) */}
      {servers.length > 0 && (
        <div className="bg-white border-4 border-black p-4 md:p-6 shadow-[6px_6px_0_0_#000]">
          <h3 className="text-lg md:text-xl font-black uppercase mb-4">Pilih Server Provider</h3>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {servers.map((s) => {
              const affordable = s.price_sell <= balance;
              return (
                <div key={s.provider_id} className="border-4 border-black p-3 md:p-4 shadow-[3px_3px_0_0_#000] bg-krem_foto flex flex-col justify-between">
                  <div className="mb-3">
                    <div className="flex justify-between items-start mb-1 gap-1">
                      <h4 className="font-black text-sm md:text-base uppercase leading-tight line-clamp-2">{s.label}</h4>
                    </div>
                    <span className="inline-block bg-black text-white text-[10px] font-bold px-1.5 py-0.5 mt-1">
                      Stok: {s.stock}
                    </span>
                  </div>
                  
                  <div className="space-y-1 mb-3 text-xs md:text-sm font-medium">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-600 font-bold uppercase">Harga</span>
                      <span className="font-black text-sm md:text-base">{formatIDR(s.price_sell)}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-600 font-bold uppercase">OTP</span>
                      <span className="font-bold">{s.level || "-"}</span>
                    </div>
                  </div>
                  
                  {affordable ? (
                    <button
                      type="button"
                      onClick={() => buy(s)}
                      disabled={buyingId === s.provider_id}
                      className="w-full bg-[#86EFAC] border-2 border-black py-1.5 text-[10px] md:text-xs font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50"
                    >
                      {buyingId === s.provider_id ? "..." : "Beli"}
                    </button>
                  ) : (
                    <Link href="/topup" className="block text-center w-full bg-[#FCA5A5] border-2 border-black py-1.5 text-[10px] md:text-xs font-black uppercase shadow-[2px_2px_0_0_#000] active:translate-y-0.5 active:shadow-none transition-all">
                      Kurang
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
