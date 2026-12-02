/** Miscellaneous formatting and ID helpers shared across server routes. */

const idChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomSegment(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += idChars[Math.floor(Math.random() * idChars.length)];
  }
  return out;
}

/** Human-readable internal ID, e.g. ORD-LX3K9F2A-Q7T2. */
export function newId(prefix: "ORD" | "TOP" | "TXN"): string {
  const time = Date.now().toString(36).toUpperCase();
  return `${prefix}-${time}-${randomSegment(4)}`;
}

/** Indonesian Rupiah formatter, no decimals. */
export function formatIDR(value: number | string | undefined | null): string {
  const n = typeof value === "string" ? Number(value) : value ?? 0;
  if (Number.isNaN(n)) return "Rp0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Round a provider sell price up to the nearest 100. */
export function roundUpHundred(value: number): number {
  return Math.ceil(value / 100) * 100;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** ISO string -> "12 Des 2026 14:32" style label (id-ID). */
export function formatDate(iso: string | undefined | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function safeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
