"use client";

import { Calendar, Map as MapIcon, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buildMockPlan } from "@/shared/api/fixtures/mock-outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { useOutingStore } from "@/shared/store";
import { ChatPanel } from "@/widgets/chat-panel";
import { Header } from "@/widgets/header";
import { ItineraryPanel } from "@/widgets/itinerary-panel";
import { MapPanel } from "@/widgets/map-panel";

type MobileTab = "plan" | "map" | "chat";

export function WorkspaceView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const draft = useOutingStore((s) => s.draft);
  const plan = useOutingStore((s) => s.plan);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);
  const selectedPlaceId = useOutingStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useOutingStore((s) => s.setSelectedPlaceId);
  const resetOuting = useOutingStore((s) => s.resetOuting);

  const [mobileTab, setMobileTab] = useState<MobileTab>("plan");
  const dict = dictionaries[locale];

  // Ensure a valid mock plan exists if user lands directly on /plan after hydration
  useEffect(() => {
    if (hasHydrated && !plan) {
      setPlan(buildMockPlan(draft, locale));
    }
  }, [draft, hasHydrated, locale, plan, setPlan]);

  const handleReset = () => {
    resetOuting();
    router.push("/");
  };

  const handleSendPrompt = (text: string) => {
    addMessage({
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    });
    addMessage({
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      content:
        locale === "darija"
          ? "فهمت الطلب ديالك! في المرحلة الجاية غنربطو التعديل المباشر مع Gemini."
          : "Bien reçu ! La modification en direct du programme sera connectée à l'étape suivante.",
      createdAt: new Date().toISOString(),
    });
  };

  if (!plan) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <Header />
        <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 px-4 py-6 lg:grid-cols-12">
          <div className="h-[75vh] animate-pulse rounded-[22px] bg-surface lg:col-span-3" />
          <div className="h-[75vh] animate-pulse rounded-[22px] bg-surface lg:col-span-5" />
          <div className="h-[75vh] animate-pulse rounded-[22px] bg-surface lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      {/* Desktop 3-Column Workspace */}
      <main className="mx-auto hidden w-full max-w-[1600px] flex-1 gap-5 px-6 pb-6 pt-2 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-3 h-[calc(100dvh-6.5rem)]">
          <ChatPanel plan={plan} onSendPrompt={handleSendPrompt} />
        </div>
        <div className="lg:col-span-5 h-[calc(100dvh-6.5rem)]">
          <ItineraryPanel
            plan={plan}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
            onReset={handleReset}
          />
        </div>
        <div className="lg:col-span-4 h-[calc(100dvh-6.5rem)]">
          <MapPanel
            plan={plan}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={setSelectedPlaceId}
          />
        </div>
      </main>

      {/* Mobile Tabbed Workspace */}
      <div className="flex flex-1 flex-col px-3 pb-24 pt-1 lg:hidden">
        <div className="flex-1">
          {mobileTab === "plan" && (
            <ItineraryPanel
              plan={plan}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={setSelectedPlaceId}
              onReset={handleReset}
            />
          )}
          {mobileTab === "map" && (
            <MapPanel
              plan={plan}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={setSelectedPlaceId}
            />
          )}
          {mobileTab === "chat" && (
            <ChatPanel plan={plan} onSendPrompt={handleSendPrompt} />
          )}
        </div>

        <nav
          aria-label="Workspace tabs"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
            {(
              [
                { id: "plan", label: dict.workspacePage.tabs.plan, icon: Calendar },
                { id: "map", label: dict.workspacePage.tabs.map, icon: MapIcon },
                { id: "chat", label: dict.workspacePage.tabs.chat, icon: MessageSquare },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileTab(tab.id)}
                  className={cn(
                    "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer",
                    active ? "bg-selected text-accent" : "text-muted"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
