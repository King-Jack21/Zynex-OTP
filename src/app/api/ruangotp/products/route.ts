import { auth } from "@/auth";
import { listCountries, listServices, RuangError } from "@/lib/ruangotp";

/**
 * GET /api/ruangotp/products            -> country list
 * GET /api/ruangotp/products?country=ID -> service list for that country
 * Server-side only: RUANGOTP_USER_ID never reaches the browser.
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const country = new URL(req.url).searchParams.get("country");
  try {
    const data = country ? await listServices(country) : await listCountries();
    return Response.json({ success: true, data });
  } catch (err) {
    const status = err instanceof RuangError ? err.status : 500;
    return Response.json(
      { success: false, error: err instanceof Error ? err.message : "Gagal memuat data provider." },
      { status },
    );
  }
      }
