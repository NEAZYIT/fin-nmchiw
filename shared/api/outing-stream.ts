import type { ActivityEvent, OutingConversation, Plan, Preferences } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";

export async function streamOutingRun(params: {
  mode: "generate" | "revise";
  preferences: Preferences;
  currentPlan?: Plan | null;
  instruction?: string;
  conversation?: OutingConversation;
  replacePlaceId?: string;
  locale: Locale;
  signal: AbortSignal;
  onEvent: (event: ActivityEvent) => void;
}): Promise<void> {
  const store = useOutingStore.getState();
  store.startLiveDebugRun(params.mode);

  try {
    const response = await fetch("/api/outing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: params.mode,
        preferences: params.preferences,
        currentPlan: params.currentPlan ?? null,
        instruction: params.instruction,
        conversation: params.conversation,
        replacePlaceId: params.replacePlaceId,
        locale: params.locale,
      }),
      signal: params.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status} from /api/outing`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIdx = buffer.indexOf("\n");
      while (newlineIdx !== -1) {
        const line = buffer.slice(0, newlineIdx).trim();
        buffer = buffer.slice(newlineIdx + 1);
        if (line) {
          const event = JSON.parse(line) as ActivityEvent;
          store.pushLiveDebugEvent(event);
          params.onEvent(event);
        }
        newlineIdx = buffer.indexOf("\n");
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      const event = JSON.parse(buffer.trim()) as ActivityEvent;
      store.pushLiveDebugEvent(event);
      params.onEvent(event);
    }
  } finally {
    store.finishLiveDebugRun();
  }
}
