import { z } from "zod";
import {
  PlanSchema,
  PreferencesSchema,
  type ActivityEvent,
} from "@/entities/outing";
import { runOutingOrchestrator } from "@/shared/api/agents/orchestrator.server";
import { getServerEnv } from "@/shared/config/env.server";

const RequestSchema = z.object({
  mode: z.enum(["generate", "revise"]).default("generate"),
  preferences: PreferencesSchema,
  currentPlan: PlanSchema.nullable().optional(),
  instruction: z.string().max(600).optional(),
  locale: z.enum(["fr", "darija"]).default("fr"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const env = getServerEnv();
  const runId = `run-${Date.now()}`;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sequence = 0;
      const emit = (
        partial: Omit<ActivityEvent, "runId" | "sequence" | "timestamp">
      ) => {
        sequence += 1;
        const event: ActivityEvent = {
          runId,
          sequence,
          timestamp: new Date().toISOString(),
          ...partial,
        };
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      const timeoutController = new AbortController();
      const timeoutId = setTimeout(
        () => timeoutController.abort(),
        env.RUN_TIMEOUT_MS
      );

      const onAbort = () => timeoutController.abort();
      req.signal.addEventListener("abort", onAbort);

      try {
        await runOutingOrchestrator({
          runId,
          mode: parsed.data.mode,
          preferences: parsed.data.preferences,
          currentPlan: parsed.data.currentPlan,
          instruction: parsed.data.instruction,
          locale: parsed.data.locale,
          signal: timeoutController.signal,
          emit,
        });
      } catch (err) {
        emit({
          type: "run.failed",
          label:
            err instanceof Error
              ? err.message
              : "Une erreur est survenue pendant la préparation.",
        });
      } finally {
        clearTimeout(timeoutId);
        req.signal.removeEventListener("abort", onAbort);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
