"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CountryItem, PriceServer, ServiceItem } from "@/types";
import { formatIDR } from "@/lib/utils";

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
      if (json.success) setServers(json.data.servers);
      else setError(json.error ?? "Gagal memuat harga.");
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
    <div className="space-y-6">
      <div className="neo-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-xl">Buat Order Nokos</h2>
          <div className="badge badge-green">Saldo: {formatIDR(balance)}</div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="neo-label">Negara</label>
            <select
              className="neo-input"
              value={country}
              onChange={(e) => onCountryChange(e.target.value)}
              disabled={loadingCountries}
            >
              <option value="">{loadingCountries ? "Memuat negara..." : "Pilih negara"}</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ""}{c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="neo-label">Layanan</label>
            <select
              className="neo-input"
              value={service}
              onChange={(e) => onServiceChange(e.target.value)}
              disabled={!country || loadingServices}
            >
              <option value="">{loadingServices ? "Memuat layanan..." : country ? "Pilih layanan" : "Pilih negara dulu"}</option>
              {services.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && <p className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      </div>

      {loadingPrices && <p className="font-bold">Memuat harga server...</p>}

      {servers.length > 0 && (
        <div className="neo-card p-6">
          <h3 className="text-lg mb-4">Pilih Server Provider</h3>
          <div className="overflow-x-auto">
            <table className="neo-table min-w-[640px]">
              <thead>
                <tr>
                  <th className="neo-th">Server</th>
                  <th className="neo-th">Harga Provider</th>
                  <th className="neo-th">Harga Jual</th>
                  <th className="neo-th">Stok</th>
                  <th className="neo-th">Level OTP</th>
                  <th className="neo-th">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {servers.map((s) => {
                  const affordable = s.price_sell <= balance;
                  return (
                    <tr key={s.provider_id} className="hover:bg-biru_muda/30">
                      <td className="neo-td font-bold">{s.label}</td>
                      <td className="neo-td">{formatIDR(s.price_buy)}</td>
                      <td className="neo-td font-bold">{formatIDR(s.price_sell)}</td>
                      <td className="neo-td">{s.stock}</td>
                      <td className="neo-td">{s.level || "-"}</td>
                      <td className="neo-td">
                        {affordable ? (
                          <button
                            type="button"
                            onClick={() => buy(s)}
                            disabled={buyingId === s.provider_id}
                            className="neo-btn neo-btn-green !px-3 !py-1.5 text-xs"
                          >
                            {buyingId === s.provider_id ? "Memproses..." : "Beli"}
                          </button>
                        ) : (
                          <Link href="/topup" className="neo-btn neo-btn-red !px-3 !py-1.5 text-xs">
                            Saldo Kurang
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
