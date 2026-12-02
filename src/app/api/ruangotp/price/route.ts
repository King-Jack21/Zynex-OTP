import { auth } from "@/auth";
import { listPrices, RuangError } from "@/lib/ruangotp";
import { getSettings } from "@/lib/settings";
import { roundUpHundred } from "@/lib/utils";

/**
 * GET /api/ruangotp/price?service=<code>&country=<id>
 * Returns provider servers with the sell price (provider price + markup,
 * rounded up to the nearest 100) already computed for the user.
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const service = searchParams.get("service");
  const country = searchParams.get("country");
  if (!service || !country) {
    return Response.json({ success: false, error: "Parameter service dan country wajib diisi." }, { status: 400 });
  }

  try {
    const [{ servers }, settings] = await Promise.all([listPrices(service, country), getSettings()]);
    const markedUp = servers.map((s) => ({
      ...s,
      price_sell: roundUpHundred(s.price_buy * (1 + settings.markup_percent / 100)),
    }));
    return Response.json({ success: true, data: { servers: markedUp, markup_percent: settings.markup_percent } });
  } catch (err) {
    const status = err instanceof RuangError ? err.status : 500;
    return Response.json(
      { success: false, error: err instanceof Error ? err.message : "Gagal memuat harga provider." },
      { status },
    );
  }
}
