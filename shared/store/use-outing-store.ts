"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivityEvent, Plan, Preferences, ReplyLanguage, Source } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";
import { publishDebugRunSnapshot } from "@/shared/lib/debug-broadcast";

export type ThemeMode = "light" | "dark";

export interface LiveDebugRun {
  runId: string | null;
  active: boolean;
  mode: "generate" | "revise" | null;
  startedAt: number | null;
  finishedAt: number | null;
  events: ActivityEvent[];
}

export interface OutingDraft {
  city: Preferences["city"] | null;
  group: Preferences["group"];
  people: number;
  date: string;
  startTime: string;
  durationMinutes: number;
  budgetPerPersonCentimes: number | null;
  interests: string[];
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  openui?: string;
  activity?: ActivityEvent[];
  sources?: Source[];
  replyLanguage?: ReplyLanguage;
  runStartedAt?: number;
  textComplete?: boolean;
  isStreaming?: boolean;
  createdAt: string;
}

interface OutingState {
  schemaVersion: number;
  _hasHydrated: boolean;
  locale: Locale;
  theme: ThemeMode;
  debugMode: boolean;
  debugPanelOpen: boolean;
  liveDebugRun: LiveDebugRun;
  onboardingStep: number;
  draft: OutingDraft;
  plan: Plan | null;
  messages: ChatMessageItem[];
  conversationNotes: string[];
  selectedPlaceId: string | null;
  setHasHydrated: (hydrated: boolean) => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  setDebugMode: (enabled: boolean) => void;
  toggleDebugMode: () => void;
  setDebugPanelOpen: (open: boolean) => void;
  startLiveDebugRun: (mode: "generate" | "revise") => void;
  pushLiveDebugEvent: (event: ActivityEvent) => void;
  finishLiveDebugRun: () => void;
  syncLiveDebugRun: (run: LiveDebugRun) => void;
  setOnboardingStep: (step: number) => void;
  setCity: (city: Preferences["city"] | null) => void;
  updateDraft: (patch: Partial<OutingDraft>) => void;
  setPlan: (plan: Plan | null) => void;
  setConversationNotes: (notes: string[]) => void;
  addMessage: (msg: ChatMessageItem) => void;
  updateMessage: (id: string, patch: Partial<ChatMessageItem>) => void;
  setSelectedPlaceId: (placeId: string | null) => void;
  resetOuting: () => void;
}

const DEFAULT_LIVE_DEBUG_RUN: LiveDebugRun = {
  runId: null,
  active: false,
  mode: null,
  startedAt: null,
  finishedAt: null,
  events: [],
};

const DEFAULT_DRAFT: OutingDraft = {
  city: null,
  group: "friends",
  people: 3,
  date: "",
  startTime: "",
  durationMinutes: 0,
  budgetPerPersonCentimes: null,
  interests: [],
};

export const useOutingStore = create<OutingState>()(
  persist(
    (set) => ({
      schemaVersion: 3,
      _hasHydrated: false,
      locale: "fr",
      theme: "light",
      debugMode: false,
      debugPanelOpen: false,
      liveDebugRun: DEFAULT_LIVE_DEBUG_RUN,
      onboardingStep: 1,
      draft: DEFAULT_DRAFT,
      plan: null,
      messages: [],
      conversationNotes: [],
      selectedPlaceId: null,
      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
      setDebugMode: (debugMode) =>
        set({ debugMode, debugPanelOpen: debugMode }),
      toggleDebugMode: () =>
        set((state) => {
          const next = !state.debugMode;
          return { debugMode: next, debugPanelOpen: next };
        }),
      setDebugPanelOpen: (debugPanelOpen) => set({ debugPanelOpen }),
      startLiveDebugRun: (mode) => {
        const nextRun: LiveDebugRun = {
          runId: null,
          active: true,
          mode,
          startedAt: Date.now(),
          finishedAt: null,
          events: [],
        };
        publishDebugRunSnapshot(nextRun);
        set({ liveDebugRun: nextRun });
      },
      pushLiveDebugEvent: (event) =>
        set((state) => {
          const events = state.liveDebugRun.events;
          const prevLast = events[events.length - 1];
          // Coalesce noisy consecutive text.delta events into one counter update for smooth UI
          const nextEvents =
            event.type === "text.delta" && prevLast?.type === "text.delta"
              ? [
                  ...events.slice(0, -1),
                  {
                    ...event,
                    label: prevLast.label,
                    payload: {
                      chunks:
                        ((prevLast.payload as { chunks?: number } | undefined)
                          ?.chunks ?? 1) + 1,
                    },
                  },
                ]
              : [...events.slice(-149), event];
          const nextRun: LiveDebugRun = {
            ...state.liveDebugRun,
            runId: state.liveDebugRun.runId ?? event.runId,
            events: nextEvents,
          };
          publishDebugRunSnapshot(nextRun);
          return { liveDebugRun: nextRun };
        }),
      finishLiveDebugRun: () =>
        set((state) => {
          const nextRun: LiveDebugRun = {
            ...state.liveDebugRun,
            active: false,
            finishedAt: state.liveDebugRun.finishedAt ?? Date.now(),
          };
          publishDebugRunSnapshot(nextRun);
          return { liveDebugRun: nextRun };
        }),
      syncLiveDebugRun: (liveDebugRun) => set({ liveDebugRun }),
      setOnboardingStep: (step) => set({ onboardingStep: step }),
      setCity: (city) =>
        set((state) => ({
          draft: { ...state.draft, city },
        })),
      updateDraft: (patch) =>
        set((state) => ({
          draft: { ...state.draft, ...patch },
        })),
      setPlan: (plan) => set((state) => state.plan?.id === plan?.id
        ? { plan }
        : { plan, messages: [], conversationNotes: [], selectedPlaceId: null }),
      setConversationNotes: (conversationNotes) => set({ conversationNotes }),
      addMessage: (msg) =>
        set((state) => ({ messages: [...state.messages, msg] })),
      updateMessage: (id, patch) =>
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === id ? { ...m, ...patch } : m
          ),
        })),
      setSelectedPlaceId: (selectedPlaceId) => set({ selectedPlaceId }),
      resetOuting: () =>
        set({
          onboardingStep: 1,
          draft: DEFAULT_DRAFT,
          plan: null,
          messages: [],
          conversationNotes: [],
          selectedPlaceId: null,
        }),
    }),
    {
      name: "fin-nmchiw:v1",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState, version) => {
        if (!persistedState || typeof persistedState !== "object") {
          return persistedState as OutingState;
        }
        const state = persistedState as Partial<OutingState>;
        if (version < 3) {
          const cleanedMessages = Array.isArray(state.messages)
            ? state.messages.map((msg) =>
                msg && typeof msg === "object" && msg.openui && /PlaceCard\(/.test(msg.openui)
                  ? { ...msg, openui: undefined }
                  : msg
              )
            : [];
          return {
            ...state,
            schemaVersion: 3,
            messages: cleanedMessages,
          } as OutingState;
        }
        return state as OutingState;
      },
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        locale: state.locale,
        theme: state.theme,
        debugMode: state.debugMode,
        onboardingStep: state.onboardingStep,
        draft: state.draft,
        plan: state.plan,
        messages: state.messages.slice(-30),
        conversationNotes: state.conversationNotes,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
