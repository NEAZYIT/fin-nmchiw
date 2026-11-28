import { cacheLife } from "next/cache";
import { resolveCityImage } from "@/shared/api/providers/place-image.server";
import { getCatalogCity } from "@/shared/config/city-catalog.server";

async function cityPhoto(name: string, region: string) {
  "use cache";
  cacheLife("hours");
  return resolveCityImage({ name, region });
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const city = id && getCatalogCity(id);
  if (!city) return new Response(null, { status: 404 });

  const { imageUrl } = await cityPhoto(city.name, city.region);
  const headers = {
    "Cache-Control": imageUrl ? "public, max-age=86400" : "public, max-age=300",
  };
  if (imageUrl) {
    return new Response(null, {
      status: 302,
      headers: { ...headers, Location: imageUrl },
    });
  }
  return new Response(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    {
      headers: { ...headers, "Content-Type": "image/svg+xml" },
    }
  );
}
