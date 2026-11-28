"use client";

import type { LiveDebugRun } from "@/shared/store";

const CHANNEL_NAME = "fin-nmchiw:ai-debug";
const STORAGE_KEY = "fin-nmchiw:debug-run";

export type DebugSyncMessage =
  | { type: "sync"; run: LiveDebugRun };

export function publishDebugRunSnapshot(run: LiveDebugRun): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      const payload: DebugSyncMessage = { type: "sync", run };
      channel.postMessage(payload);
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts
    }
  }
}

export function readDebugRunSnapshot(): LiveDebugRun | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveDebugRun;
    if (!parsed || !Array.isArray(parsed.events)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function subscribeToDebugRunSync(
  onUpdate: (run: LiveDebugRun) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<DebugSyncMessage>) => {
        if (event.data?.type === "sync" && event.data.run) {
          onUpdate(event.data.run);
        }
      };
    } catch {
      channel = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue) as LiveDebugRun;
        if (parsed && Array.isArray(parsed.events)) {
          onUpdate(parsed);
        }
      } catch {
        // Ignore malformed storage payload
      }
    }
  };

  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
}
