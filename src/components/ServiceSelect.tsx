"use client";

import { useState, useRef, useEffect } from "react";
import type { ServiceItem } from "@/types";

interface ServiceSelectProps {
  services: ServiceItem[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export default function ServiceSelect({ services, value, onChange, disabled }: ServiceSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = services.find((s) => s.code === value);
  const filtered = services.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white border-4 border-black p-3 text-left font-bold uppercase flex justify-between items-center shadow-[4px_4px_0_0_#000] hover:bg-gray-50 transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
      >
        <span>{selected ? `${selected.name} (${selected.code})` : "Pilih Layanan"}</span>
        <svg className={`w-5 h-5 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white border-4 border-black shadow-[4px_4px_0_0_#000] flex flex-col max-h-[300px]">
          <div className="p-2 border-b-4 border-black bg-gray-100 shrink-0">
            <input
              type="text"
              placeholder="Cari layanan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border-2 border-black p-2 font-bold focus:outline-none focus:ring-2 focus:ring-[#FDE047]"
            />
          </div>
          <div className="overflow-y-auto">
            {filtered.length > 0 ? (
              filtered.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => {
                    onChange(s.code);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`w-full text-left p-3 font-bold uppercase border-b-2 border-black last:border-b-0 hover:bg-[#7DD3FC] transition-colors ${
                    value === s.code ? "bg-[#FDE047]" : ""
                  }`}
                >
                  {s.name} <span className="text-xs text-gray-600 block">{s.code}</span>
                </button>
              ))
            ) : (
              <div className="p-4 text-center font-bold text-gray-500">Tidak ditemukan</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
