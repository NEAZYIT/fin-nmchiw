import { z } from "zod";
import {
  MAX_OUTING_MESSAGE_LENGTH,
  OutingConversationSchema,
  PlanSchema,
  PreferencesSchema,
  type ActivityEvent,
} from "@/entities/outing";
import { runOutingOrchestrator } from "@/shared/api/agents/orchestrator.server";
import { getServerEnv } from "@/shared/config/env.server";

export const maxDuration = 300;

const RequestSchema = z.object({
  mode: z.enum(["generate", "revise"]).default("generate"),
  preferences: PreferencesSchema,
  currentPlan: PlanSchema.nullable().optional(),
  instruction: z.string().max(MAX_OUTING_MESSAGE_LENGTH).optional(),
  conversation: OutingConversationSchema.optional(),
  replacePlaceId: z.string().max(100).optional(),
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
  const runId = crypto.randomUUID();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sequence = 0;
      let streamClosed = false;
      const emit = (
        partial: Omit<ActivityEvent, "runId" | "sequence" | "timestamp">
      ) => {
        if (req.signal.aborted || streamClosed) return;
        sequence += 1;
        const event: ActivityEvent = {
          runId,
          sequence,
          timestamp: new Date().toISOString(),
          ...partial,
        };
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      let runTimedOut = false;
      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => {
        runTimedOut = true;
        timeoutController.abort(new Error("Outing run timed out"));
      }, env.RUN_TIMEOUT_MS);

      const onAbort = () => timeoutController.abort(req.signal.reason);
      req.signal.addEventListener("abort", onAbort, { once: true });

      try {
        await runOutingOrchestrator({
          runId,
          mode: parsed.data.mode,
          preferences: parsed.data.preferences,
          currentPlan: parsed.data.currentPlan,
          instruction: parsed.data.instruction,
          conversation: parsed.data.conversation,
          replacePlaceId: parsed.data.replacePlaceId,
          locale: parsed.data.locale,
          signal: timeoutController.signal,
          emit,
        });
      } catch (error) {
        if (!req.signal.aborted) {
          const status = (error as { statusCode?: unknown } | null)?.statusCode;
          const timedOut =
            runTimedOut ||
            (error instanceof Error && error.name === "TimeoutError");
          const category = timedOut ? "timeout" : status === 429 ? "quota" : "provider";
          const safeDetail =
            error instanceof Error
              ? error.message.replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED]").slice(0, 180)
              : "";
          console.warn(
            `[outing] ${runId} failed: ${category} ${error instanceof Error ? error.name : ""} ${typeof status === "number" ? status : ""} ${safeDetail}`
          );
          const darija = parsed.data.locale === "darija";
          emit({
            type: "run.failed",
            label: timedOut
              ? (darija ? "التخطيط خدا وقت طويل. عاود جرّب." : "La préparation a pris trop de temps. Réessayez.")
              : status === 429
                ? (darija ? "الخدمة مشغولة دابا. عاود جرّب من بعد." : "Le service est très sollicité. Réessayez dans un instant.")
                : (darija ? "ما قدرناش نوجدو الخرجة دابا. عاود جرّب من بعد." : "Le service de planification est momentanément indisponible. Réessayez dans un instant."),
          });
        }
      } finally {
        clearTimeout(timeoutId);
        req.signal.removeEventListener("abort", onAbort);
        streamClosed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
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
