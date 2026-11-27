"use client";

import {
  Calendar,
  ChevronRight,
  Clock,
  Coffee,
  Coins,
  Compass,
  Landmark,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Plus,
  RotateCcw,
  Send,
  Tag,
  Utensils,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Place } from "@/entities/outing";
import { buildMockPlan } from "@/shared/api/fixtures/mock-outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Button } from "@/shared/ui";
import { Header } from "@/widgets/header";
import { MapPanel } from "@/widgets/map-panel";

function getPlaceIcon(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes("restaurant") || lower.includes("مطعم")) return Utensils;
  if (lower.includes("café") || lower.includes("قهوة")) return Coffee;
  if (lower.includes("historique") || lower.includes("ثقافة")) return Landmark;
  return MapPin;
}

function formatCost(place: Place, freeLabel: string): string {
  const min = place.cost.minCentimes;
  const max = place.cost.maxCentimes;
  if (min === 0 && (max === 0 || max === null)) return freeLabel;
  if (min !== null && max !== null && min !== max) {
    return `${centimesToMad(min)}–${centimesToMad(max)} DH`;
  }
  if (max !== null) return `${centimesToMad(max)} DH`;
  if (min !== null) return `${centimesToMad(min)} DH`;
  return "~";
}

export function WorkspaceView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const draft = useOutingStore((s) => s.draft);
  const plan = useOutingStore((s) => s.plan);
  const messages = useOutingStore((s) => s.messages);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);
  const selectedPlaceId = useOutingStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useOutingStore((s) => s.setSelectedPlaceId);
  const resetOuting = useOutingStore((s) => s.resetOuting);

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const dict = dictionaries[locale];

  useEffect(() => {
    if (hasHydrated && !plan) {
      setPlan(buildMockPlan(draft, locale));
    }
  }, [draft, hasHydrated, locale, plan, setPlan]);

  const handleReset = () => {
    resetOuting();
    router.push("/");
  };

  const handleSendPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    addMessage({
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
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
    setInput("");
  };

  if (!plan) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <Header />
        <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8">
          <div className="h-14 w-72 animate-pulse rounded-2xl bg-surface" />
          <div className="h-44 animate-pulse rounded-3xl bg-surface" />
          <div className="h-64 animate-pulse rounded-3xl bg-surface" />
        </div>
      </div>
    );
  }

  const durationHours = Math.round(plan.preferences.durationMinutes / 60);
  const maxPerPerson = centimesToMad(plan.budget.maxPerPersonCentimes ?? 0);
  const suggestions = [
    { id: "cheaper", label: dict.workspacePage.suggestions.cheaper, icon: Coins },
    { id: "add", label: dict.workspacePage.suggestions.addActivity, icon: Plus },
    { id: "duration", label: dict.workspacePage.suggestions.changeDuration, icon: Calendar },
  ];

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      {/* Max 2 Columns: 1 centered ChatGPT-style flow, or 2-column split when Map is opened */}
      <main
        className={cn(
          "mx-auto flex w-full flex-1 flex-col px-4 pb-6 pt-2 sm:px-8",
          isMapOpen ? "max-w-[1600px] lg:grid lg:grid-cols-12 lg:gap-6" : "max-w-3xl"
        )}
      >
        {/* Column 1: Unified Conversational Itinerary + Bottom Composer */}
        <div
          className={cn(
            "flex flex-col justify-between",
            isMapOpen
              ? "lg:col-span-6 lg:h-[calc(100dvh-6.2rem)]"
              : "flex-1 min-h-[calc(100dvh-6.2rem)]"
          )}
        >
          <div className="flex-1 space-y-5 overflow-y-auto pb-6 pr-1">
            {/* Outing Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-[28px] leading-tight font-bold tracking-tight text-foreground sm:text-[34px]">
                  {dict.workspacePage.itineraryTitlePrefix}{" "}
                  <span className="text-accent">{plan.preferences.city.name}</span>
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
                  <span>{dict.workspacePage.stopsLabel(plan.stops.length)}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {durationHours} h
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Tag className="h-3.5 w-3.5 text-accent" />
                    {maxPerPerson} DH / pers.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsMapOpen((prev) => !prev)}
                  className="rounded-full"
                >
                  <MapIcon className="h-3.5 w-3.5 text-accent" />
                  <span>
                    {isMapOpen
                      ? locale === "darija"
                        ? "سد الخريطة"
                        : "Masquer la carte"
                      : locale === "darija"
                        ? "شوف الخريطة"
                        : "Voir la carte"}
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="rounded-full"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-muted" />
                  <span>{dict.common.reset}</span>
                </Button>
              </div>
            </div>

            {/* AI Intro Message */}
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface">
                <Compass className="h-4 w-4 text-foreground" />
              </span>
              <div className="rounded-2xl bg-selected/75 px-4 py-3 text-[14px] leading-relaxed text-foreground">
                <p className="font-semibold">
                  {locale === "darija"
                    ? `هاهو البرنامج ديالك في ${plan.preferences.city.name}!`
                    : `Voici votre plan à ${plan.preferences.city.name} !`}
                </p>
                <p className="mt-0.5 text-muted">
                  {locale === "darija"
                    ? `برنامج متوازن ديال ${durationHours} سوايع بـ ${maxPerPerson} درهم تقريباً للواحد.`
                    : `Un itinéraire équilibré de ${durationHours} heures autour de ${maxPerPerson} DH / pers.`}
                </p>
              </div>
            </div>

            {/* Itinerary Cards inside the flow */}
            <div className="space-y-3">
              {plan.stops.map((stop, idx) => {
                const place = plan.places.find((p) => p.id === stop.placeId);
                if (!place) return null;
                const isSelected = selectedPlaceId === place.id;
                const isHovered = hoveredPlaceId === place.id;
                const Icon = getPlaceIcon(place.category);

                return (
                  <motion.div
                    key={stop.id}
                    initial={{ opacity: 0, filter: "blur(6px)", y: 8 }}
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    onMouseEnter={() => setHoveredPlaceId(place.id)}
                    onMouseLeave={() => setHoveredPlaceId(null)}
                    className="flex items-stretch gap-3"
                  >
                    <div className="flex flex-col items-center pt-3">
                      <span className="rounded-full bg-selected px-2.5 py-1 text-[11px] font-bold tabular-nums text-accent">
                        {stop.startsAt}
                      </span>
                      {idx < plan.stops.length - 1 && (
                        <span className="mt-2 w-px flex-1 border-l border-dashed border-border" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <BeamSurface
                        active={isSelected || isHovered}
                        rounded="2xl"
                        className="group"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlaceId(place.id);
                            if (!isMapOpen) setIsMapOpen(true);
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-[15px] p-3.5 text-left cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={cn(
                                "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                                isSelected || isHovered
                                  ? "border-accent/40 bg-accent text-white"
                                  : "border-border bg-surface text-accent"
                              )}
                            >
                              <Icon className="h-4.5 w-4.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-accent">
                                  #{idx + 1}
                                </span>
                                <p className="truncate text-[15px] font-bold text-foreground">
                                  {place.name}
                                </p>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
                                {place.description}
                              </p>
                              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                                <Tag className="h-3 w-3 text-accent" />
                                <span>
                                  {formatCost(place, dict.workspacePage.freeLabel)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </BeamSurface>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Inline Map Preview Card (when map split is closed) */}
            {!isMapOpen && (
              <BeamSurface rounded="2xl" className="group">
                <button
                  type="button"
                  onClick={() => setIsMapOpen(true)}
                  className="flex w-full items-center justify-between gap-4 rounded-[15px] p-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-selected text-accent">
                      <MapIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[15px] font-bold text-foreground">
                        {locale === "darija"
                          ? `الخريطة التفاعلية ديال ${plan.preferences.city.name}`
                          : `Carte interactive — ${plan.preferences.city.name}`}
                      </p>
                      <p className="text-xs text-muted">
                        {locale === "darija"
                          ? "كليكي باش تفتح الخريطة وتشوف المسار والمحطات"
                          : "Cliquez pour ouvrir la carte et explorer l'itinéraire"}
                      </p>
                    </div>
                  </div>
                  <Maximize2 className="h-4.5 w-4.5 shrink-0 text-accent transition-transform group-hover:scale-110" />
                </button>
              </BeamSurface>
            )}

            {/* Chat follow-up messages */}
            {messages.length > 0 && (
              <div className="space-y-2.5 pt-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed",
                      msg.role === "user"
                        ? "ml-auto max-w-[85%] bg-foreground text-background"
                        : "mr-auto max-w-[85%] bg-surface text-foreground"
                    )}
                  >
                    {msg.content}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Bottom ChatGPT-style Composer */}
          <div className="sticky bottom-0 z-20 bg-gradient-to-t from-background via-background to-background/80 pt-3 pb-[env(safe-area-inset-bottom)]">
            <div className="mb-2.5 flex flex-wrap gap-2">
              {suggestions.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setInput(s.label)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/85 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/45 hover:bg-selected cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 text-accent" />
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSendPrompt}>
              <BeamSurface rounded="2xl">
                <div className="flex items-center gap-2 px-3.5 py-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={dict.workspacePage.chatPlaceholder}
                    aria-label={dict.workspacePage.chatPlaceholder}
                    className="h-10 flex-1 bg-transparent px-1 text-[15px] text-foreground placeholder:text-muted focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Envoyer"
                    disabled={!input.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-35 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </BeamSurface>
            </form>
          </div>
        </div>

        {/* Column 2: Expandable Split Map Panel (only when opened, max 2 columns) */}
        <AnimatePresence>
          {isMapOpen && (
            <motion.div
              initial={{ opacity: 0, filter: "blur(8px)", x: 24 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
              exit={{ opacity: 0, filter: "blur(8px)", x: 24 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 lg:col-span-6 lg:mt-0 lg:h-[calc(100dvh-6.2rem)]"
            >
              <MapPanel
                plan={plan}
                selectedPlaceId={selectedPlaceId}
                hoveredPlaceId={hoveredPlaceId}
                onSelectPlace={setSelectedPlaceId}
                onHoverPlace={setHoveredPlaceId}
                onClose={() => setIsMapOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
