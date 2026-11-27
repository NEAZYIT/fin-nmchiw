import { z } from "zod";
import { getRouteMorocco } from "@/shared/api/providers";

const RouteRequestSchema = z.object({
  coordinates: z
    .array(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]))
    .min(2)
    .max(10),
  profile: z.enum(["driving-car", "foot-walking"]).default("driving-car"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = RouteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  try {
    const route = await getRouteMorocco({
      coordinates: parsed.data.coordinates,
      profile: parsed.data.profile,
    });
    return Response.json(route);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to compute street route",
      },
      { status: 502 }
    );
  }
}
