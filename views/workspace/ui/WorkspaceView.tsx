"use client";

import {
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  Landmark,
  Map as MapIcon,
  MapPin,
  Maximize2,
  RotateCcw,
  Tag,
  Utensils,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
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
import { AIPresenceIndicator, type AIPresenceStage } from "@/shared/ui/ai-presence";
import { OutingOpenUIRenderer } from "@/shared/ui/openui";
import { Header } from "@/widgets/header";
import { MapPanel } from "@/widgets/map-panel";

function renderPlaceIcon(category: string, className: string) {
  const lower = category.toLowerCase();
  if (lower.includes("restaurant") || lower.includes("مطعم")) {
    return <Utensils className={className} />;
  }
  if (lower.includes("café") || lower.includes("قهوة")) {
    return <Coffee className={className} />;
  }
  if (lower.includes("historique") || lower.includes("ثقافة")) {
    return <Landmark className={className} />;
  }
  return <MapPin className={className} />;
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

function ItineraryPlaceThumbnail({
  place,
  isActive,
}: {
  place: Place;
  isActive: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(place.imageUrl) && failedUrl !== place.imageUrl;

  if (showImage && place.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={place.imageUrl}
        alt={place.name}
        onError={() => setFailedUrl(place.imageUrl)}
        className={cn(
          "mt-0.5 h-14 w-14 shrink-0 rounded-xl border object-cover transition-all",
          isActive
            ? "border-accent ring-2 ring-accent/25"
            : "border-border/70"
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors",
        isActive
          ? "border-accent/40 bg-accent text-white"
          : "border-border bg-surface text-accent"
      )}
    >
      {renderPlaceIcon(place.category, "h-4.5 w-4.5")}
    </div>
  );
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
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<string | null>(null);
  const [isRevising, setIsRevising] = useState(false);
  const [revisionStatus, setRevisionStatus] = useState<string | null>(null);
  const [revisionStage, setRevisionStage] = useState<AIPresenceStage | string>("revise");
  const reviseAbortRef = useRef<AbortController | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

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
    setRevisionStage("revise");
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
          if (event.taskId) {
            setRevisionStage(event.taskId);
          } else if (event.type === "search.sources") {
            setRevisionStage("search");
          } else if (event.type === "text.delta") {
            setRevisionStage("thinking");
          }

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
      setRevisionStage("revise");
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
      <div className="flex min-h-dvh flex-col bg-background lg:h-dvh lg:overflow-hidden">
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
    <div
      dir={dict.dir}
      className="flex min-h-dvh flex-col bg-background text-foreground lg:h-dvh lg:overflow-hidden"
    >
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
        ref={mainRef}
        className="relative mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-4 pb-4 pt-2 sm:px-8 lg:flex-row lg:justify-center lg:overflow-hidden"
      >
        {/* Column 1: Unified Conversational Itinerary + Bottom Composer */}
        <motion.div
          layout="position"
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          style={
            isMapOpen
              ? ({ "--split": `${splitPercent}%` } as CSSProperties)
              : undefined
          }
          className={cn(
            "flex min-h-0 flex-1 flex-col justify-between min-w-0 lg:h-full",
            !isDraggingSplit &&
              "lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)]",
            isMapOpen
              ? "lg:w-[var(--split)] lg:flex-none lg:shrink-0 lg:pr-3"
              : "lg:w-[48rem] lg:max-w-full lg:flex-none"
          )}
        >
          <div className="scrollbar-modern min-h-0 flex-1 space-y-5 overflow-y-auto pb-6 pr-1">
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
                            if (isSelected && detailPlaceId === place.id) {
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
                            <ItineraryPlaceThumbnail
                              place={place}
                              isActive={isSelected || isHovered}
                            />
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
              <div className="space-y-5 pt-2">
                {messages.map((msg) =>
                  msg.role === "user" ? (
                    <div
                      key={msg.id}
                      className="ms-auto max-w-[85%] rounded-2xl bg-foreground px-4 py-2.5 text-[14px] leading-relaxed text-background"
                    >
                      {msg.content}
                    </div>
                  ) : (
                    <div
                      key={msg.id}
                      className="w-full space-y-3.5 text-[16px] leading-relaxed text-foreground"
                    >
                      {msg.content && (
                        <StreamingText
                          text={msg.content}
                          isStreaming={Boolean(msg.isStreaming)}
                          className="text-[16px] leading-relaxed text-foreground"
                        />
                      )}
                      {msg.openui && (
                        <OutingOpenUIRenderer
                          response={msg.openui}
                          isStreaming={Boolean(msg.isStreaming)}
                          onActionPrompt={handleRevisionSubmit}
                        />
                      )}
                    </div>
                  )
                )}
                {isRevising && (
                  <div className="pt-1">
                    <AIPresenceIndicator
                      stage={revisionStage}
                      label={
                        revisionStatus ??
                        (locale === "darija"
                          ? "كنعدل البرنامج ديالك..."
                          : "Mise à jour du programme en cours...")
                      }
                      isActive={true}
                      compact
                      size={32}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Bottom Expandable Composer */}
          <div className="sticky bottom-0 z-20 shrink-0 bg-gradient-to-t from-background via-background to-background/80 pt-3 pb-[env(safe-area-inset-bottom)]">
            <LiveComposer
              locale={locale}
              isUpdating={isRevising}
              onSubmit={handleRevisionSubmit}
            />
          </div>
        </motion.div>

        {/* Column 2: Expandable Split Map Panel + Draggable Handle (smooth popLayout + blur) */}
        <AnimatePresence mode="popLayout" initial={false}>
          {isMapOpen && (
            <motion.div
              key="split-map-panel"
              initial={{ opacity: 0, filter: "blur(10px)", x: 24, scale: 0.985 }}
              animate={{ opacity: 1, filter: "blur(0px)", x: 0, scale: 1 }}
              exit={{ opacity: 0, filter: "blur(10px)", x: 24, scale: 0.985 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 flex min-w-0 flex-1 items-stretch lg:mt-0 lg:h-full lg:min-h-0"
            >
              {/* Draggable Split Handle (desktop) */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Redimensionner la carte"
                onPointerDown={() => {
                  const container = mainRef.current;
                  if (!container) return;
                  const rect = container.getBoundingClientRect();
                  setIsDraggingSplit(true);
                  const onMove = (ev: PointerEvent) => {
                    const next = ((ev.clientX - rect.left) / rect.width) * 100;
                    const adjusted = dict.dir === "rtl" ? 100 - next : next;
                    setSplitPercent(Math.min(68, Math.max(34, adjusted)));
                  };
                  const onUp = () => {
                    setIsDraggingSplit(false);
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

              <div className="min-w-0 flex-1 lg:h-full lg:min-h-0 lg:pl-1">
                <MapPanel
                  plan={plan}
                  selectedPlaceId={selectedPlaceId}
                  hoveredPlaceId={hoveredPlaceId}
                  onSelectPlace={(id) => {
                    if (selectedPlaceId === id && detailPlaceId === id) {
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
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
