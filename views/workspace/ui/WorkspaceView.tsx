"use client";

import {
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  Landmark,
  Loader2,
  Map as MapIcon,
  MapPin,
  Maximize2,
  RotateCcw,
  Tag,
  Utensils,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Place, PlanCommittedPayload } from "@/entities/outing";
import { LiveComposer } from "@/features/live-composer";
import { PlaceDetailSheet } from "@/features/place-detail";
import { buildMockPlan } from "@/shared/api/fixtures/mock-outing";
import { streamOutingRun } from "@/shared/api/outing-stream";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Button, StreamingText } from "@/shared/ui";
import { OutingOpenUIRenderer } from "@/shared/ui/openui";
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
  const updateMessage = useOutingStore((s) => s.updateMessage);
  const selectedPlaceId = useOutingStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useOutingStore((s) => s.setSelectedPlaceId);
  const resetOuting = useOutingStore((s) => s.resetOuting);

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<string | null>(null);
  const [isRevising, setIsRevising] = useState(false);
  const [revisionStatus, setRevisionStatus] = useState<string | null>(null);
  const reviseAbortRef = useRef<AbortController | null>(null);

  const dict = dictionaries[locale];

  useEffect(() => {
    if (hasHydrated && !plan) {
      setPlan(buildMockPlan(draft, locale));
    }
  }, [draft, hasHydrated, locale, plan, setPlan]);

  const handleReset = () => {
    reviseAbortRef.current?.abort();
    resetOuting();
    router.push("/");
  };

  const handleRevisionSubmit = async (text: string) => {
    if (!plan || isRevising) return;

    addMessage({
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    });

    reviseAbortRef.current?.abort();
    const controller = new AbortController();
    reviseAbortRef.current = controller;

    setIsRevising(true);
    setRevisionStatus(
      locale === "darija" ? "كنعدل البرنامج ديالك..." : "Mise à jour du programme..."
    );

    const assistantMsgId = `a-${Date.now() + 1}`;
    let streamedText = "";
    let streamedOpenUI = "";
    let messageAdded = false;

    try {
      await streamOutingRun({
        mode: "revise",
        preferences: plan.preferences,
        currentPlan: plan,
        instruction: text,
        locale,
        signal: controller.signal,
        onEvent: (event) => {
          if (
            (event.type === "task.started" || event.type === "tool.started") &&
            event.label
          ) {
            setRevisionStatus(event.label);
          }

          if (event.type === "openui.delta" && event.payload) {
            const p = event.payload as { openui?: string };
            if (p.openui) {
              streamedOpenUI = p.openui;
              if (!messageAdded) {
                messageAdded = true;
                addMessage({
                  id: assistantMsgId,
                  role: "assistant",
                  content: "",
                  openui: streamedOpenUI,
                  isStreaming: true,
                  createdAt: new Date().toISOString(),
                });
              } else {
                updateMessage(assistantMsgId, { openui: streamedOpenUI });
              }
            }
          }

          if (event.type === "text.delta" && event.payload) {
            const p = event.payload as { delta?: string };
            if (p.delta) {
              streamedText += p.delta;
              if (!messageAdded) {
                messageAdded = true;
                addMessage({
                  id: assistantMsgId,
                  role: "assistant",
                  content: streamedText,
                  openui: streamedOpenUI || undefined,
                  isStreaming: true,
                  createdAt: new Date().toISOString(),
                });
              } else {
                updateMessage(assistantMsgId, {
                  content: streamedText,
                  isStreaming: true,
                });
              }
            }
          }

          if (event.type === "plan.committed" && event.payload) {
            const committed = event.payload as PlanCommittedPayload;
            setPlan(committed.plan);
            if (!messageAdded) {
              messageAdded = true;
              addMessage({
                id: assistantMsgId,
                role: "assistant",
                content: committed.summary,
                openui: streamedOpenUI || undefined,
                isStreaming: false,
                createdAt: new Date().toISOString(),
              });
            } else {
              updateMessage(assistantMsgId, {
                content: streamedText || committed.summary,
                isStreaming: false,
              });
            }
          }

          if (event.type === "run.failed") {
            addMessage({
              id: `a-err-${Date.now() + 1}`,
              role: "assistant",
              content:
                event.label ??
                (locale === "darija"
                  ? "وقع مشكل في التعديل، البرنامج القديم بقى محفوظ."
                  : "La modification a échoué, votre programme précédent est conservé."),
              createdAt: new Date().toISOString(),
            });
          }
        },
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        addMessage({
          id: `a-err-${Date.now() + 1}`,
          role: "assistant",
          content:
            locale === "darija"
              ? "تعذر الاتصال بالخادم، البرنامج السابق بقى محفوظ."
              : "Erreur réseau pendant la mise à jour. Le plan précédent est conservé.",
          createdAt: new Date().toISOString(),
        });
      }
    } finally {
      if (messageAdded) {
        updateMessage(assistantMsgId, { isStreaming: false });
      }
      setIsRevising(false);
      setRevisionStatus(null);
    }
  };

  const handleFindAlternative = (place: Place) => {
    setDetailPlaceId(null);
    handleRevisionSubmit(
      locale === "darija"
        ? `بدل ليا ${place.name} بشي بلاصة أخرى أرخص`
        : `Trouver une alternative moins chère à ${place.name}`
    );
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
  const detailPlace = plan.places.find((p) => p.id === detailPlaceId) ?? null;

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      {/* Screen 09: Place Details Drawer (desktop) / Bottom Sheet (mobile) */}
      <PlaceDetailSheet
        place={detailPlace}
        sources={plan.sources}
        onClose={() => setDetailPlaceId(null)}
        onFocusMap={(placeId) => {
          setSelectedPlaceId(placeId);
          setIsMapOpen(true);
        }}
        onFindAlternative={handleFindAlternative}
      />

      {/* Max 2 Columns: 1 centered ChatGPT-style flow, or mouse-resizable 2-column split */}
      <main
        className={cn(
          "mx-auto flex w-full flex-1 flex-col px-4 pb-6 pt-2 sm:px-8",
          isMapOpen ? "max-w-[1600px] lg:flex-row lg:gap-0" : "max-w-3xl"
        )}
      >
        {/* Column 1: Unified Conversational Itinerary + Bottom Composer */}
        <div
          style={isMapOpen ? { flexBasis: `${splitPercent}%` } : undefined}
          className={cn(
            "flex flex-col justify-between min-w-0",
            isMapOpen
              ? "lg:h-[calc(100dvh-6.2rem)] lg:shrink-0 lg:pr-3"
              : "flex-1 min-h-[calc(100dvh-6.2rem)]"
          )}
        >
          <div className="scrollbar-modern flex-1 space-y-5 overflow-y-auto pb-6 pr-1">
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
                  {plan.revision > 1 && (
                    <span className="rounded-full bg-selected px-2 py-0.5 text-[11px] font-semibold text-accent">
                      v{plan.revision}
                    </span>
                  )}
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
                            if (isSelected) {
                              setSelectedPlaceId(null);
                              setDetailPlaceId(null);
                              return;
                            }
                            setSelectedPlaceId(place.id);
                            setDetailPlaceId(place.id);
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

            {/* Chat follow-up messages + OpenUI Renderer + inline revision activity */}
            {(messages.length > 0 || isRevising) && (
              <div className="space-y-3 pt-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "rounded-2xl px-4 py-3 text-[14px] leading-relaxed",
                      msg.role === "user"
                        ? "ml-auto max-w-[85%] bg-foreground text-background"
                        : "mr-auto w-full max-w-[95%] bg-surface/85 border border-border/80 text-foreground space-y-3"
                    )}
                  >
                    {msg.role === "assistant" ? (
                      <>
                        {msg.content && (
                          <StreamingText
                            text={msg.content}
                            isStreaming={Boolean(msg.isStreaming)}
                          />
                        )}
                        {msg.openui && (
                          <OutingOpenUIRenderer
                            response={msg.openui}
                            isStreaming={Boolean(msg.isStreaming)}
                            onActionPrompt={handleRevisionSubmit}
                          />
                        )}
                      </>
                    ) : (
                      msg.content
                    )}
                  </div>
                ))}
                {isRevising && (
                  <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    <span>
                      {revisionStatus ??
                        (locale === "darija"
                          ? "كنعدل البرنامج ديالك..."
                          : "Mise à jour du programme en cours...")}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Bottom Expandable Composer */}
          <div className="sticky bottom-0 z-20 bg-gradient-to-t from-background via-background to-background/80 pt-3 pb-[env(safe-area-inset-bottom)]">
            <LiveComposer
              locale={locale}
              isUpdating={isRevising}
              onSubmit={handleRevisionSubmit}
            />
          </div>
        </div>

        {/* Draggable Split Handle (desktop) */}
        {isMapOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Redimensionner la carte"
            onPointerDown={(e) => {
              const container = e.currentTarget.parentElement;
              if (!container) return;
              const rect = container.getBoundingClientRect();
              const onMove = (ev: PointerEvent) => {
                const next = ((ev.clientX - rect.left) / rect.width) * 100;
                const adjusted = dict.dir === "rtl" ? 100 - next : next;
                setSplitPercent(Math.min(68, Math.max(34, adjusted)));
              };
              const onUp = () => {
                window.removeEventListener("pointermove", onMove);
                window.removeEventListener("pointerup", onUp);
              };
              window.addEventListener("pointermove", onMove);
              window.addEventListener("pointerup", onUp);
            }}
            className="hidden lg:flex w-4 shrink-0 cursor-col-resize items-center justify-center group select-none"
          >
            <span className="h-14 w-1 rounded-full bg-border transition-colors group-hover:bg-accent" />
          </div>
        )}

        {/* Column 2: Expandable Split Map Panel (only when opened, max 2 columns) */}
        <AnimatePresence>
          {isMapOpen && (
            <motion.div
              initial={{ opacity: 0, filter: "blur(8px)", x: 24 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
              exit={{ opacity: 0, filter: "blur(8px)", x: 24 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 min-w-0 flex-1 lg:mt-0 lg:h-[calc(100dvh-6.2rem)] lg:pl-1"
            >
              <MapPanel
                plan={plan}
                selectedPlaceId={selectedPlaceId}
                hoveredPlaceId={hoveredPlaceId}
                onSelectPlace={(id) => {
                  if (selectedPlaceId === id) {
                    setSelectedPlaceId(null);
                    setDetailPlaceId(null);
                    return;
                  }
                  setSelectedPlaceId(id);
                  setDetailPlaceId(id);
                }}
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
