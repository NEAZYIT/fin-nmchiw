"use client";

import {
  ArrowDown,
  Clock,
  Map as MapIcon,
  RotateCcw,
  Tag,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_OUTING_HISTORY,
  MAX_OUTING_MESSAGE_LENGTH,
  type ActivityEvent,
  type Place,
  type Plan,
  type PlanCommittedPayload,
  type ReplyLanguage,
} from "@/entities/outing";
import { BoardTaskList } from "@/features/ai-activity";
import { LiveComposer } from "@/features/live-composer";
import { PlaceDetailSheet } from "@/features/place-detail";
import { streamOutingRun } from "@/shared/api/outing-stream";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { dictionaries, type Locale } from "@/shared/i18n";
import { getReplyStrings, localeToReplyLanguage } from "@/shared/i18n/reply-language";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { type ChatMessageItem, useOutingStore } from "@/shared/store";
import { Button, StreamingText } from "@/shared/ui";
import { OutingOpenUIRenderer } from "@/shared/ui/openui";
import { Header } from "@/widgets/header";
import { MapPanel } from "@/widgets/map-panel";

function formatPlaceCostLabel(place: Place, freeLabel: string, unconfirmedLabel: string): string {
  const min = place.cost.minCentimes;
  const max = place.cost.maxCentimes;
  if (min === 0 && (max === 0 || max === null)) return freeLabel;
  if (min !== null && max !== null && min !== max) {
    return `${centimesToMad(min)}–${centimesToMad(max)} DH`;
  }
  if (max !== null) return `${centimesToMad(max)} DH`;
  if (min !== null) return `${centimesToMad(min)} DH`;
  return unconfirmedLabel;
}

function buildFallbackPlanMessage(plan: Plan, locale: Locale): ChatMessageItem {
  const replyLanguage = localeToReplyLanguage(locale);
  const strings = getReplyStrings(replyLanguage, locale);
  const cityName = plan.preferences.city.name;
  const title = strings.summaryTitle(cityName);

  const refs: string[] = [];
  const lines: string[] = [];

  plan.stops.forEach((stop, idx) => {
    const place = plan.places.find((p) => p.id === stop.placeId);
    if (!place) return;
    const refId = `p${idx}`;
    refs.push(refId);

    const timeRange = `${stop.startsAt}–${stop.endsAt}`;
    const costLabel = formatPlaceCostLabel(place, strings.free, strings.unconfirmed);
    const reason = place.reason || place.description || "";
    const nextStop = plan.stops[idx + 1];
    const nextTravel = nextStop?.travelFromPreviousMinutes;
    const isDriving = plan.route.mode === "driving-car";
    const travelNote =
      typeof nextTravel === "number" && nextTravel > 0
        ? isDriving
          ? strings.driveToNext(nextTravel)
          : strings.walkToNext(nextTravel)
        : "";
    const hoursNote = place.openingHours
      ? `${strings.hoursLabel}: ${place.openingHours}`
      : `${strings.hoursLabel}: ${strings.unconfirmed}`;
    const metaNote = [travelNote, hoursNote].filter(Boolean).join(" · ");

    lines.push(
      `${refId} = PlaceCard(${JSON.stringify(place.id)}, ${JSON.stringify(place.name)}, ${JSON.stringify(
        place.category
      )}, ${JSON.stringify(place.address ?? cityName)}, ${JSON.stringify(timeRange)}, ${JSON.stringify(
        costLabel
      )}, ${JSON.stringify(reason)}, ${JSON.stringify(metaNote)}, ${JSON.stringify(
        place.imageUrl ?? ""
      )}, ${JSON.stringify(place.imageAttribution ?? "")})`
    );
  });

  const gallery = plan.places
    .filter((p) => Boolean(p.imageUrl))
    .map((p) => ({
      url: p.imageUrl!,
      name: p.name,
      city: cityName,
      attribution: p.imageAttribution,
    }));
  if (gallery.length > 0) {
    refs.push("photos");
    lines.push(`photos = PhotoCarousel(${JSON.stringify(gallery)})`);
  }

  const perPersonMad = centimesToMad(
    plan.budget.maxPerPersonCentimes ?? plan.preferences.budgetPerPersonCentimes
  );
  const groupTotalMad = centimesToMad(
    plan.budget.maxGroupCentimes ??
      (plan.budget.maxPerPersonCentimes ?? plan.preferences.budgetPerPersonCentimes) *
        plan.preferences.people
  );
  const budgetStatusLabel =
    plan.budget.status === "within_estimate"
      ? strings.withinBudget
      : plan.budget.status === "over_estimate"
        ? strings.overBudget
        : strings.unconfirmed;
  const transportNote =
    plan.transport.length > 0 && plan.transport.every((t) => t.status !== "unknown")
      ? strings.transportIncluded
      : strings.transportUnconfirmed;

  refs.push("budget");
  lines.push(
    `budget = BudgetSummary(${perPersonMad}, ${groupTotalMad}, ${plan.preferences.people}, ${JSON.stringify(
      budgetStatusLabel
    )}, ${JSON.stringify(transportNote)}, "DH")`
  );

  if (
    plan.route.status === "verified" &&
    plan.route.distanceMeters !== null &&
    plan.route.durationSeconds !== null
  ) {
    const modeLabel =
      plan.route.mode === "driving-car" ? strings.drivingMode : strings.walkingMode;
    const distanceKm =
      plan.route.distanceMeters >= 1000
        ? `${(plan.route.distanceMeters / 1000).toFixed(1)} km`
        : `${Math.round(plan.route.distanceMeters)} m`;
    const durationMin = `${Math.max(1, Math.round(plan.route.durationSeconds / 60))} min`;
    refs.push("route");
    lines.push(
      `route = RouteSummary(${JSON.stringify(modeLabel)}, ${JSON.stringify(
        distanceKm
      )}, ${JSON.stringify(durationMin)}, ${JSON.stringify(strings.routeSummaryTitle)})`
    );
  }

  if (plan.sources.length > 0) {
    refs.push("sources");
    lines.push(
      `sources = SourceGroup(${JSON.stringify(
        plan.sources.map((s) => ({ title: s.title, domain: s.domain, url: s.url }))
      )}, ${JSON.stringify(strings.sourcesLabel)}, ${JSON.stringify(
        strings.seeMoreLabel
      )}, ${JSON.stringify(strings.seeLessLabel)}, ${JSON.stringify(
        strings.viewAllHintLabel
      )})`
    );
  }

  const openui = [
    `root = OutingSummary(${JSON.stringify(title)}, [${refs.join(", ")}])`,
    ...lines,
  ].join("\n");

  const summary =
    locale === "darija"
      ? `هاهو البرنامج ديالك في ${cityName} (${plan.stops.length} محطات).`
      : `Voici votre programme à ${cityName} (${plan.stops.length} étapes).`;

  return {
    id: `fallback-${plan.id}-${plan.revision}`,
    role: "assistant",
    content: summary,
    openui,
    sources: plan.sources,
    replyLanguage,
    textComplete: true,
    isStreaming: false,
    createdAt: plan.generatedAt,
  };
}

function ChatEdgeFade({ side, visible }: { side: "top" | "bottom"; visible: boolean }) {
  return (
    <span aria-hidden="true" className="outing-chat-edge" data-side={side} data-visible={visible}>
      <span className="outing-chat-edge-tint" />
    </span>
  );
}

export function WorkspaceView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const plan = useOutingStore((s) => s.plan);
  const messages = useOutingStore((s) => s.messages);
  const setPlan = useOutingStore((s) => s.setPlan);
  const addMessage = useOutingStore((s) => s.addMessage);
  const updateMessage = useOutingStore((s) => s.updateMessage);
  const selectedPlaceId = useOutingStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useOutingStore((s) => s.setSelectedPlaceId);
  const resetOuting = useOutingStore((s) => s.resetOuting);

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [splitPercent, setSplitPercent] = useState<number>(OUTING_CONFIG.ui.splitDefaultPercent);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<string | null>(null);
  const [isRevising, setIsRevising] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [hasScrollBelow, setHasScrollBelow] = useState(false);
  const reviseAbortRef = useRef<AbortController | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const followsLatest = useRef(true);
  const lastScrollTopRef = useRef(0);
  const dict = dictionaries[locale];

  useEffect(() => {
    if (hasHydrated && !plan) router.replace("/onboarding");
  }, [hasHydrated, plan, router]);

  useEffect(() => () => reviseAbortRef.current?.abort(), []);
  const hasPlan = plan !== null;
  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    const observer = new ResizeObserver(() => {
      if (followsLatest.current) {
        scroller.scrollTop = scroller.scrollHeight;
        lastScrollTopRef.current = scroller.scrollTop;
      }
      setHasScrollBelow(
        scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop >
          OUTING_CONFIG.ui.scrollBelowThresholdPx
      );
    });
    observer.observe(content);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [hasPlan, messages.length, isRevising]);

  const fallbackMessage = useMemo(() => {
    if (!plan || messages.length > 0) return null;
    return buildFallbackPlanMessage(plan, locale);
  }, [locale, messages.length, plan]);

  const handleReset = () => {
    reviseAbortRef.current?.abort();
    resetOuting();
    router.push("/");
  };

  const handleRevisionSubmit = async (text: string, replacePlaceId?: string) => {
    if (!plan || reviseAbortRef.current) return;
    const controller = new AbortController();
    reviseAbortRef.current = controller;
    const id = crypto.randomUUID();
    const runStartedAt = Date.now();
    const createdAt = new Date().toISOString();
    const events: ActivityEvent[] = [];
    let content = "";
    let bufferedOpenUI = "";
    let isTextDone = false;
    let committed = false;
    let completed = false;
    let failed = false;
    const failure =
      locale === "darija"
        ? "ما قدرناش نبدلو الخرجة دابا. البرنامج السابق باقي محفوظ."
        : "La modification est momentanément indisponible. Votre plan précédent est conservé.";

    const { messages: previousMessages, conversationNotes } = useOutingStore.getState();
    const conversation = {
      history: previousMessages
        .filter((message) => !message.isStreaming && message.content.trim())
        .slice(-MAX_OUTING_HISTORY)
        .map(({ role, content: msgContent }) => ({
          role,
          content: msgContent.trim().slice(0, MAX_OUTING_MESSAGE_LENGTH),
        })),
      notes: conversationNotes,
    };
    followsLatest.current = true;
    setShowLatest(false);
    setIsRevising(true);
    addMessage({ id: crypto.randomUUID(), role: "user", content: text, createdAt });
    addMessage({
      id,
      role: "assistant",
      content: "",
      activity: [],
      runStartedAt,
      textComplete: false,
      isStreaming: true,
      createdAt,
    });
    window.requestAnimationFrame(() => {
      const scroller = scrollRef.current;
      if (scroller) {
        scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
        lastScrollTopRef.current = scroller.scrollHeight;
      }
    });

    const fail = (message: string) => {
      failed = true;
      updateMessage(id, {
        content: message,
        openui: undefined,
        textComplete: true,
        isStreaming: false,
      });
    };

    try {
      await streamOutingRun({
        mode: "revise",
        preferences: plan.preferences,
        currentPlan: plan,
        instruction: text,
        conversation,
        replacePlaceId,
        locale,
        signal: controller.signal,
        onEvent: (event) => {
          if (controller.signal.aborted) return;
          if (event.type === "openui.delta") {
            bufferedOpenUI = (event.payload as { openui: string }).openui;
            if (isTextDone) {
              updateMessage(id, { openui: bufferedOpenUI });
            }
          } else if (event.type === "text.delta") {
            content += (event.payload as { delta: string }).delta;
            updateMessage(id, { content });
          } else if (event.type === "text.done") {
            isTextDone = true;
            updateMessage(id, {
              textComplete: true,
              ...(bufferedOpenUI ? { openui: bufferedOpenUI } : {}),
            });
          } else if (event.type === "plan.preview") {
            const result = event.payload as { plan: Plan };
            if (result?.plan) {
              setPlan(result.plan);
              const validIds = new Set(result.plan.places.map((p) => p.id));
              const currentSelected = useOutingStore.getState().selectedPlaceId;
              if (currentSelected && !validIds.has(currentSelected)) {
                setSelectedPlaceId(null);
              }
            }
          } else if (event.type === "plan.committed") {
            const result = event.payload as PlanCommittedPayload;
            committed = true;
            isTextDone = true;
            setPlan(result.plan);
            const validIds = new Set(result.plan.places.map((p) => p.id));
            const currentSelected = useOutingStore.getState().selectedPlaceId;
            if (currentSelected && !validIds.has(currentSelected)) {
              setSelectedPlaceId(null);
            }
            updateMessage(id, {
              ...(content ? {} : { content: result.summary }),
              ...(result.replyLanguage ? { replyLanguage: result.replyLanguage } : {}),
              ...(result.sources ? { sources: result.sources } : {}),
              ...(bufferedOpenUI ? { openui: bufferedOpenUI } : {}),
              textComplete: true,
            });
          } else if (event.type === "conversation.updated") {
            const { notes } = event.payload as { notes: string[] };
            useOutingStore.getState().setConversationNotes(notes);
          } else {
            if (event.type === "run.completed") {
              completed = true;
              isTextDone = true;
              const completedPayload = event.payload as
                | { replyLanguage?: ReplyLanguage }
                | undefined;
              updateMessage(id, {
                textComplete: true,
                ...(completedPayload?.replyLanguage
                  ? { replyLanguage: completedPayload.replyLanguage }
                  : {}),
                ...(bufferedOpenUI ? { openui: bufferedOpenUI } : {}),
                ...(!committed && !content && event.label ? { content: event.label } : {}),
              });
            }
            events.push(event);
            updateMessage(id, { activity: [...events] });
            if (event.type === "run.failed") fail(event.label ?? failure);
          }
        },
      });
      if (!controller.signal.aborted && !completed && !committed && !failed) fail(failure);
    } catch {
      if (!controller.signal.aborted) fail(failure);
    } finally {
      if (!controller.signal.aborted) {
        updateMessage(id, {
          isStreaming: false,
          textComplete: true,
          ...(bufferedOpenUI ? { openui: bufferedOpenUI } : {}),
        });
        setIsRevising(false);
      }
      if (reviseAbortRef.current === controller) reviseAbortRef.current = null;
    }
  };

  const handleFindAlternative = (place: Place) => {
    setDetailPlaceId(null);
    handleRevisionSubmit(
      locale === "darija"
        ? `بدل ليا ${place.name} بشي بلاصة أخرى أرخص`
        : `Trouver une alternative moins chère à ${place.name}`,
      place.id
    );
  };

  if (!plan) {
    return (
      <div className="flex min-h-dvh flex-col bg-background lg:h-dvh lg:overflow-hidden">
        <Header compact />
        <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8">
          <div className="h-14 w-72 animate-pulse rounded-2xl bg-surface" />
          <div className="h-44 animate-pulse rounded-3xl bg-surface" />
          <div className="h-64 animate-pulse rounded-3xl bg-surface" />
        </div>
      </div>
    );
  }

  const durationLabel =
    plan.preferences.durationMinutes >= 60
      ? `${Math.round((plan.preferences.durationMinutes / 60) * 10) / 10} h`
      : `${plan.preferences.durationMinutes} min`;
  const maxPerPerson = centimesToMad(
    plan.budget.maxPerPersonCentimes ?? plan.preferences.budgetPerPersonCentimes
  );
  const detailPlace = plan.places.find((p) => p.id === detailPlaceId) ?? null;
  const renderedMessages = messages.length > 0 ? messages : fallbackMessage ? [fallbackMessage] : [];

  return (
    <div
      dir={dict.dir}
      className="flex h-dvh flex-col overflow-hidden bg-background text-foreground"
    >
      <Header compact />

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
        className="relative mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-4 pb-4 sm:px-8 lg:flex-row lg:justify-center lg:overflow-hidden"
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
            "relative flex min-h-0 flex-1 flex-col justify-between min-w-0 lg:h-full",
            !isDraggingSplit &&
              "lg:transition-[width] lg:duration-300 lg:ease-[cubic-bezier(0.22,1,0.36,1)]",
            isMapOpen
              ? "lg:w-[var(--split)] lg:flex-none lg:shrink-0 lg:pe-3"
              : "lg:w-[48rem] lg:max-w-full lg:flex-none"
          )}
        >
          {/* Pinned Workspace Summary & Quick Map Header (always visible without scrolling) */}
          <div className="relative z-20 shrink-0 border-b border-border/60 bg-background pb-3 pt-1">
            <ChatEdgeFade side="top" visible={hasScrolled} />
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <h1 className="truncate text-xl leading-tight font-bold tracking-tight text-foreground sm:text-2xl">
                  {dict.workspacePage.itineraryTitlePrefix}{" "}
                  <span className="text-accent">{plan.preferences.city.name}</span>
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-muted">
                  <span>{dict.workspacePage.stopsLabel(plan.stops.length)}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {durationLabel}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Tag className="h-3.5 w-3.5 text-accent" />
                    {maxPerPerson === 0
                      ? `0 DH (${dict.workspacePage.freeLabel})`
                      : `${maxPerPerson} DH / pers.`}
                  </span>
                  {plan.revision > 1 && (
                    <span className="rounded-full bg-selected px-2 py-0.5 text-[11px] font-semibold text-accent">
                      v{plan.revision}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant={isMapOpen ? "outline" : "primary"}
                  size="sm"
                  onClick={() => setIsMapOpen((prev) => !prev)}
                  className="rounded-full shadow-xs"
                >
                  <MapIcon className="h-3.5 w-3.5" />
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
                  <span className="hidden sm:inline">{dict.common.reset}</span>
                </Button>
              </div>
            </div>
          </div>

          <div
            ref={scrollRef}
            onWheel={(event) => {
              if (event.deltaY < 0) {
                followsLatest.current = false;
                setShowLatest(true);
              }
            }}
            onTouchMove={() => {
              const node = scrollRef.current;
              if (!node) return;
              if (node.scrollTop < lastScrollTopRef.current - 2) {
                followsLatest.current = false;
                setShowLatest(true);
              }
            }}
            onScroll={(event) => {
              const node = event.currentTarget;
              const prevTop = lastScrollTopRef.current;
              lastScrollTopRef.current = node.scrollTop;
              setHasScrolled(node.scrollTop > 4);
              setHasScrollBelow(
                node.scrollHeight - node.clientHeight - node.scrollTop >
                  OUTING_CONFIG.ui.scrollBelowThresholdPx
              );
              const atEnd =
                node.scrollHeight - node.clientHeight - node.scrollTop <
                OUTING_CONFIG.ui.autoScrollThresholdPx;
              if (node.scrollTop < prevTop - 4 && !atEnd) {
                followsLatest.current = false;
                setShowLatest(true);
                return;
              }
              followsLatest.current = atEnd;
              setShowLatest(!atEnd);
            }}
            className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pt-4 scroll-pb-16 pt-4"
          >
            <div ref={contentRef} className="space-y-6 pb-16">

              {/* Unified Chat Flow (strict turn order: BoardTaskList -> StreamingText -> OpenUI) */}
              {renderedMessages.length > 0 && (
                <div className="space-y-6">
                  {renderedMessages.map((msg) =>
                    msg.role === "user" ? (
                      <div key={msg.id} className="flex justify-end">
                        <div
                          dir="auto"
                          className="max-w-[85%] rounded-2xl rounded-ee-sm bg-foreground px-4 py-2.5 text-[14px] leading-relaxed text-background shadow-xs"
                        >
                          {msg.content}
                        </div>
                      </div>
                    ) : (
                      <article
                        key={msg.id}
                        className="w-full space-y-4 border-b border-border/45 pb-6 last:border-b-0 last:pb-0 text-[15px] leading-relaxed text-foreground sm:text-[16px]"
                      >
                        {(Boolean(msg.isStreaming) ||
                          (msg.activity && msg.activity.length > 0)) && (
                          <BoardTaskList
                            events={msg.activity ?? []}
                            running={
                              Boolean(msg.isStreaming) && !msg.content && !msg.textComplete
                            }
                            waiting={Boolean(msg.isStreaming) && !msg.content}
                            locale={locale}
                            replyLanguage={msg.replyLanguage}
                            startedAt={msg.runStartedAt}
                          />
                        )}
                        {msg.content && (
                          <StreamingText
                            text={msg.content}
                            isStreaming={Boolean(msg.isStreaming) && !msg.textComplete}
                            className="text-[15px] leading-relaxed text-foreground sm:text-[16px]"
                          />
                        )}
                        {msg.openui && (msg.textComplete || !msg.isStreaming) && (
                          <OutingOpenUIRenderer
                            response={msg.openui}
                            isStreaming={Boolean(msg.isStreaming)}
                            onActionPrompt={handleRevisionSubmit}
                            onInspectPlace={(placeId) => {
                              setSelectedPlaceId(placeId);
                              setDetailPlaceId(placeId);
                            }}
                          />
                        )}
                      </article>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {showLatest && (
            <Button
              variant="outline"
              size="sm"
              className="absolute bottom-24 start-1/2 z-30 -translate-x-1/2 rounded-full rtl:translate-x-1/2"
              onClick={() => {
                followsLatest.current = true;
                const scroller = scrollRef.current;
                if (scroller) {
                  scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
                  lastScrollTopRef.current = scroller.scrollHeight;
                }
                setShowLatest(false);
              }}
            >
              <ArrowDown className="size-4" />
              {dict.workspacePage.latestMessageLabel}
            </Button>
          )}

          {/* Sticky Bottom Expandable Composer */}
          <div className="sticky bottom-0 z-20 shrink-0 bg-background pt-3 pb-[env(safe-area-inset-bottom)]">
            <ChatEdgeFade side="bottom" visible={hasScrollBelow} />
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
                    setSplitPercent(
                      Math.min(
                        OUTING_CONFIG.ui.splitMaxPercent,
                        Math.max(OUTING_CONFIG.ui.splitMinPercent, adjusted)
                      )
                    );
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

              <div className="min-w-0 flex-1 lg:h-full lg:min-h-0 lg:ps-1">
                <MapPanel
                  plan={plan}
                  selectedPlaceId={selectedPlaceId}
                  hoveredPlaceId={hoveredPlaceId}
                  isUpdating={isRevising}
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
