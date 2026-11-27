"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivityEvent, Plan, Preferences } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";

export type ThemeMode = "light" | "dark";

export interface OutingDraft {
  city: Preferences["city"] | null;
  group: Preferences["group"];
  people: number;
  date: string;
  startTime: string;
  durationMinutes: number;
  budgetPerPersonCentimes: number;
  interests: string[];
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  openui?: string;
  activity?: ActivityEvent[];
  isStreaming?: boolean;
  createdAt: string;
}

interface OutingState {
  schemaVersion: number;
  _hasHydrated: boolean;
  locale: Locale;
  theme: ThemeMode;
  onboardingStep: number;
  draft: OutingDraft;
  plan: Plan | null;
  messages: ChatMessageItem[];
  conversationNotes: string[];
  selectedPlaceId: string | null;
  setHasHydrated: (hydrated: boolean) => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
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

const DEFAULT_DRAFT: OutingDraft = {
  city: null,
  group: "friends",
  people: 3,
  date: "",
  startTime: "15:00",
  durationMinutes: 240,
  budgetPerPersonCentimes: 20000,
  interests: [],
};

export const useOutingStore = create<OutingState>()(
  persist(
    (set) => ({
      schemaVersion: 1,
      _hasHydrated: false,
      locale: "fr",
      theme: "light",
      onboardingStep: 1,
      draft: DEFAULT_DRAFT,
      plan: null,
      messages: [],
      conversationNotes: [],
      selectedPlaceId: null,
      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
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
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        schemaVersion: state.schemaVersion,
        locale: state.locale,
        theme: state.theme,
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
