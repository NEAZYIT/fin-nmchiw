import { searchCatalog } from "@/shared/config/city-catalog.server";
import { normalizeCityName } from "@/shared/config/city-search";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const cursor = Number(params.get("cursor") ?? 0);
  if (!Number.isSafeInteger(cursor) || cursor < 0) {
    return Response.json({ error: "Invalid cursor" }, { status: 400 });
  }
  return Response.json(searchCatalog(normalizeCityName((params.get("q") ?? "").slice(0, 100)), cursor));
}
