"use client";

import {
  createLibrary,
  defineComponent,
  Renderer,
  useTriggerAction,
} from "@openuidev/react-lang";
import { ChevronRight, Clock, Info, MapPin, Route, Tag } from "lucide-react";
import { type ReactNode, useState } from "react";
import { z } from "zod/v4";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { PhotoCarousel } from "@/shared/ui/photo-carousel";
import { SourcesDisclosure } from "@/shared/ui/sources-disclosure";

function PlaceCardThumb({
  imageUrl,
  name,
  attribution,
}: {
  imageUrl?: string;
  name: string;
  attribution?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const validUrl =
    imageUrl && /^https?:\/\//i.test(imageUrl.trim()) ? imageUrl.trim() : undefined;
  const showImage = Boolean(validUrl) && failedUrl !== validUrl;

  if (showImage && validUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={validUrl}
        alt={name}
        title={attribution ?? undefined}
        loading="lazy"
        onError={() => setFailedUrl(validUrl)}
        className="h-14 w-14 shrink-0 rounded-xl object-cover sm:h-16 sm:w-16"
      />
    );
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-selected text-accent sm:h-16 sm:w-16">
      <MapPin className="h-5 w-5" />
    </div>
  );
}

const placeCardPropsSchema = z.object({
  placeId: z.string(),
  name: z.string(),
  category: z.string(),
  address: z.string().optional(),
  timeRange: z.string().optional(),
  costLabel: z.string(),
  reason: z.string().optional(),
  metaNote: z.string().optional(),
  imageUrl: z.string().optional(),
  imageAttribution: z.string().optional(),
});

function PlaceCardItem(props: z.infer<typeof placeCardPropsSchema>) {
  const triggerAction = useTriggerAction();
  const safeCostLabel = /^https?:\/\//i.test(props.costLabel) ? "~" : props.costLabel;
  const safeTimeRange =
    props.timeRange && /^\d{1,2}:\d{2}/.test(props.timeRange.trim())
      ? props.timeRange
      : undefined;

  return (
    <button
      type="button"
      onClick={() =>
        triggerAction(props.name, undefined, {
          type: "inspect_place",
          params: { placeId: props.placeId },
        })
      }
      className="group flex w-full items-start gap-3 rounded-2xl border border-border bg-surface/65 p-3.5 text-start transition-colors hover:border-accent/45 hover:bg-surface focus:outline-none focus-visible:border-accent cursor-pointer"
    >
      <PlaceCardThumb
        imageUrl={props.imageUrl}
        name={props.name}
        attribution={props.imageAttribution}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p dir="auto" className="break-words text-[15px] font-bold leading-snug text-foreground">
              {props.name}
            </p>
            <p dir="auto" className="mt-0.5 text-xs text-muted">
              {props.category}
              {props.address ? ` · ${props.address}` : ""}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-selected px-2.5 py-0.5 text-[11px] font-semibold text-accent">
            {safeCostLabel}
          </span>
        </div>

        {props.reason && (
          <p dir="auto" className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
            {props.reason}
          </p>
        )}

        {(safeTimeRange || props.metaNote) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-muted">
            {safeTimeRange && (
              <span className="inline-flex items-center gap-1 text-foreground/85 tabular-nums">
                <Clock className="h-3 w-3 text-accent" />
                {safeTimeRange}
              </span>
            )}
            {props.metaNote && (
              <span dir="auto" className="inline-flex items-center gap-1">
                <Info className="h-3 w-3 shrink-0 text-accent" />
                <span>{props.metaNote}</span>
              </span>
            )}
          </div>
        )}
      </div>

      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
    </button>
  );
}

const OpenUIPlaceCard = defineComponent({
  name: "PlaceCard",
  description: "Displays a validated Moroccan outing stop with schedule, cost, and optional photo.",
  props: placeCardPropsSchema,
  component: ({ props }) => <PlaceCardItem {...props} />,
});

const OpenUIBudgetSummary = defineComponent({
  name: "BudgetSummary",
  description: "Displays deterministic per-person and group budget summary in MAD.",
  props: z.object({
    perPersonMad: z.number(),
    groupTotalMad: z.number(),
    people: z.number(),
    statusLabel: z.string(),
    transportNote: z.string().optional(),
    currencyUnit: z.string().optional(),
  }),
  component: ({ props }) => {
    const unit = props.currencyUnit ?? "DH";
    return (
      <div className="flex h-full flex-col justify-between gap-1.5 rounded-2xl border border-accent/25 bg-selected/65 px-3.5 py-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Tag className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span dir="auto">
              {props.perPersonMad} {unit} / pers. · {props.groupTotalMad} {unit} ({props.people})
            </span>
          </div>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {props.statusLabel}
          </span>
        </div>
        {props.transportNote && (
          <p dir="auto" className="text-[11px] text-muted">
            {props.transportNote}
          </p>
        )}
      </div>
    );
  },
});

const OpenUIRouteSummary = defineComponent({
  name: "RouteSummary",
  description: "Displays verified transport mode, distance, duration, status, and route impact note.",
  props: z.object({
    modeLabel: z.string(),
    distanceText: z.string(),
    durationText: z.string(),
    statusLabel: z.string(),
    impactNote: z.string().optional(),
  }),
  component: ({ props }) => (
    <div className="flex h-full flex-col justify-between gap-1.5 rounded-2xl border border-border bg-surface/75 px-3.5 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
          <Route className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span dir="auto">{props.modeLabel}</span>
          <span className="text-muted">·</span>
          <span className="tabular-nums">{props.distanceText}</span>
          <span className="text-muted">·</span>
          <span className="tabular-nums">{props.durationText}</span>
        </div>
        <span className="rounded-full bg-selected px-2.5 py-0.5 text-[11px] font-semibold text-accent">
          {props.statusLabel}
        </span>
      </div>
      {props.impactNote && (
        <p dir="auto" className="text-[11px] leading-relaxed text-muted">
          {props.impactNote}
        </p>
      )}
    </div>
  ),
});

function OutingCarouselBlock({
  photos,
}: {
  photos: Array<{
    url: string;
    name: string;
    city?: string;
    attribution?: string | null;
  }>;
}) {
  const locale = useOutingStore((s) => s.locale);
  const dir = dictionaries[locale].dir;
  return <PhotoCarousel photos={photos} variant="outing" dir={dir} />;
}

const OpenUIPhotoCarousel = defineComponent({
  name: "PhotoCarousel",
  description: "Photos of the verified itinerary stops.",
  props: z.object({
    photos: z.array(
      z.object({
        url: z.string(),
        name: z.string(),
        city: z.string().optional(),
        attribution: z.string().nullable().optional(),
      })
    ),
  }),
  component: ({ props }) => <OutingCarouselBlock photos={props.photos} />,
});

const OpenUISourceGroup = defineComponent({
  name: "SourceGroup",
  description: "Displays verified web sources with disclosure.",
  props: z.object({
    sources: z.array(
      z.object({
        title: z.string(),
        domain: z.string(),
        url: z.string(),
      })
    ),
    label: z.string().optional(),
    seeMoreLabel: z.string().optional(),
    seeLessLabel: z.string().optional(),
    viewAllHintLabel: z.string().optional(),
  }),
  component: ({ props }) => (
    <SourcesDisclosure
      sources={props.sources}
      label={props.label}
      seeMoreLabel={props.seeMoreLabel}
      seeLessLabel={props.seeLessLabel}
      viewAllHintLabel={props.viewAllHintLabel}
    />
  ),
});

function ActionChipsList({
  actions,
}: {
  actions: Array<{ label: string; prompt: string }>;
}) {
  const triggerAction = useTriggerAction();

  return (
    <div className="flex flex-wrap gap-2 pt-0.5">
      {actions.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() =>
            triggerAction(item.prompt, undefined, {
              type: "revise",
              params: { prompt: item.prompt },
            })
          }
          className="rounded-full border border-border bg-surface/85 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/45 hover:bg-selected focus:outline-none focus-visible:border-accent cursor-pointer"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const OpenUIActionChips = defineComponent({
  name: "ActionChips",
  description: "Contextual quick actions connected to the outing workspace.",
  props: z.object({
    actions: z.array(
      z.object({
        label: z.string(),
        prompt: z.string(),
      })
    ),
  }),
  component: ({ props }) => <ActionChipsList actions={props.actions} />,
});

interface ElementLike {
  type?: string;
  typeName?: string;
  props?: Record<string, unknown>;
}

function extractStartTime(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  const el = node as ElementLike;
  if (el.typeName !== "PlaceCard" || !el.props) return null;
  const raw = typeof el.props.timeRange === "string" ? el.props.timeRange.trim() : "";
  const match = raw.match(/^(\d{1,2}:\d{2})/);
  return match ? match[1] : null;
}

function getNodeTypeName(node: unknown): string | null {
  if (!node || typeof node !== "object") return null;
  const el = node as ElementLike;
  return typeof el.typeName === "string" ? el.typeName : null;
}

const OpenUIOutingSummary = defineComponent({
  name: "OutingSummary",
  description: "Root container composing OpenUI blocks for an outing response.",
  props: z.object({
    title: z.string(),
    children: z.array(z.any()),
  }),
  component: ({ props, renderNode }) => {
    const children = props.children ?? [];
    const blocks: ReactNode[] = [];
    let i = 0;

    while (i < children.length) {
      const typeName = getNodeTypeName(children[i]);

      // Group consecutive PlaceCards into a vertical timeline with time rail + dashed line
      if (typeName === "PlaceCard") {
        const startIdx = i;
        while (i < children.length && getNodeTypeName(children[i]) === "PlaceCard") {
          i += 1;
        }
        const placeNodes = children.slice(startIdx, i);
        blocks.push(
          <div key={`timeline-${startIdx}`} className="space-y-3">
            {placeNodes.map((node, stepIdx) => {
              const startsAt = extractStartTime(node) ?? `#${stepIdx + 1}`;
              const hasNext = stepIdx < placeNodes.length - 1;
              return (
                <div
                  key={`tl-${startIdx + stepIdx}`}
                  className="openui-arrival flex items-stretch gap-3"
                  style={{ animationDelay: `${Math.min(startIdx + stepIdx, 6) * 50}ms` }}
                >
                  <div className="flex flex-col items-center pt-3">
                    <span className="rounded-full bg-selected px-2.5 py-1 text-[11px] font-bold tabular-nums text-accent">
                      {startsAt}
                    </span>
                    {hasNext && (
                      <span
                        aria-hidden="true"
                        className="mt-2 w-px flex-1 border-s border-dashed border-border"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">{renderNode(node)}</div>
                </div>
              );
            })}
          </div>
        );
        continue;
      }

      // Group BudgetSummary & RouteSummary into a clean 2-column responsive grid
      if (typeName === "BudgetSummary" || typeName === "RouteSummary") {
        const startIdx = i;
        while (
          i < children.length &&
          (getNodeTypeName(children[i]) === "BudgetSummary" ||
            getNodeTypeName(children[i]) === "RouteSummary")
        ) {
          i += 1;
        }
        const summaryNodes = children.slice(startIdx, i);
        blocks.push(
          <div
            key={`summary-grid-${startIdx}`}
            className={
              summaryNodes.length > 1
                ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                : "space-y-2.5"
            }
          >
            {summaryNodes.map((node, subIdx) => (
              <div
                key={`sum-${startIdx + subIdx}`}
                className="openui-arrival"
                style={{ animationDelay: `${Math.min(startIdx + subIdx, 6) * 50}ms` }}
              >
                {renderNode(node)}
              </div>
            ))}
          </div>
        );
        continue;
      }

      const currentIdx = i;
      const node = children[currentIdx];
      blocks.push(
        <div
          key={`block-${currentIdx}`}
          className="openui-arrival"
          style={{ animationDelay: `${Math.min(currentIdx, 6) * 50}ms` }}
        >
          {renderNode(node)}
        </div>
      );
      i += 1;
    }

    return (
      <div className="space-y-3.5 pt-1">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          <p dir="auto" className="text-xs font-semibold uppercase tracking-wider text-accent">
            {props.title}
          </p>
        </div>
        <div className="space-y-3.5">{blocks}</div>
      </div>
    );
  },
});

export const outingOpenUILibrary = createLibrary({
  root: "OutingSummary",
  components: [
    OpenUIOutingSummary,
    OpenUIPlaceCard,
    OpenUIPhotoCarousel,
    OpenUIBudgetSummary,
    OpenUIRouteSummary,
    OpenUISourceGroup,
    OpenUIActionChips,
  ],
});

interface OutingOpenUIRendererProps {
  response: string | null;
  isStreaming?: boolean;
  onActionPrompt?: (prompt: string) => void;
  onInspectPlace?: (placeId: string) => void;
}

export function OutingOpenUIRenderer({
  response,
  isStreaming = false,
  onActionPrompt,
  onInspectPlace,
}: OutingOpenUIRendererProps) {
  if (!response) return null;

  return (
    <Renderer
      library={outingOpenUILibrary}
      response={response}
      isStreaming={isStreaming}
      onAction={(event) => {
        if (event.type === "inspect_place" && typeof event.params?.placeId === "string") {
          onInspectPlace?.(event.params.placeId);
          return;
        }
        const prompt =
          typeof event.params?.prompt === "string"
            ? event.params.prompt
            : event.type;
        if (prompt) onActionPrompt?.(prompt);
      }}
    />
  );
}
