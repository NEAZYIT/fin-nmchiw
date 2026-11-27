"use client";

import {
  createLibrary,
  defineComponent,
  Renderer,
  useTriggerAction,
} from "@openuidev/react-lang";
import { ExternalLink, Globe, MapPin, Tag } from "lucide-react";
import { useState } from "react";
import { z } from "zod/v4";

function PlaceCardThumb({
  imageUrl,
  name,
}: {
  imageUrl?: string;
  name: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  if (showImage && imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setFailedUrl(imageUrl)}
        className="h-16 w-16 shrink-0 rounded-xl border border-border/60 object-cover"
      />
    );
  }

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-selected text-accent">
      <MapPin className="h-5 w-5" />
    </div>
  );
}

const OpenUIPlaceCard = defineComponent({
  name: "PlaceCard",
  description: "Displays a validated Moroccan outing stop with optional photo and cost.",
  props: z.object({
    name: z.string(),
    category: z.string(),
    address: z.string().optional(),
    costLabel: z.string(),
    reason: z.string().optional(),
    imageUrl: z.string().optional(),
  }),
  component: ({ props }) => (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface/75 p-3">
      <PlaceCardThumb imageUrl={props.imageUrl} name={props.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words text-sm font-bold text-foreground">{props.name}</p>
          <span className="shrink-0 rounded-full bg-selected px-2 py-0.5 text-[11px] font-semibold text-accent">
            {props.costLabel}
          </span>
        </div>
        <p className="text-xs text-muted">
          {props.category}
          {props.address ? ` · ${props.address}` : ""}
        </p>
        {props.reason && (
          <p className="mt-1 text-xs leading-relaxed text-muted">{props.reason}</p>
        )}
      </div>
    </div>
  ),
});

const OpenUIBudgetSummary = defineComponent({
  name: "BudgetSummary",
  description: "Displays deterministic per-person and group budget summary in MAD.",
  props: z.object({
    perPersonMad: z.number(),
    groupTotalMad: z.number(),
    people: z.number(),
    statusLabel: z.string(),
  }),
  component: ({ props }) => (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/25 bg-selected/80 px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2 font-semibold text-foreground">
        <Tag className="h-3.5 w-3.5 text-accent" />
        <span>
          {props.perPersonMad} DH / pers. · {props.groupTotalMad} DH ({props.people} pers.)
        </span>
      </div>
      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-white">
        {props.statusLabel}
      </span>
    </div>
  ),
});

const OpenUISourceGroup = defineComponent({
  name: "SourceGroup",
  description: "Displays verified web sources with real favicons.",
  props: z.object({
    sources: z.array(
      z.object({
        title: z.string(),
        domain: z.string(),
        url: z.string(),
      })
    ),
  }),
  component: ({ props }) => (
    <div className="flex flex-wrap gap-2">
      {props.sources.map((src, idx) => (
        <a
          key={`${src.url}-${idx}`}
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-accent/40"
        >
          <Globe className="h-3 w-3 text-accent" />
          <span className="max-w-[140px] truncate">{src.domain}</span>
          <ExternalLink className="h-2.5 w-2.5 text-muted" />
        </a>
      ))}
    </div>
  ),
});

function ActionChipsList({
  actions,
}: {
  actions: Array<{ label: string; prompt: string }>;
}) {
  const triggerAction = useTriggerAction();

  return (
    <div className="flex flex-wrap gap-2">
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
          className="rounded-full border border-border bg-surface/90 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent/45 hover:bg-selected cursor-pointer"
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

const OpenUIOutingSummary = defineComponent({
  name: "OutingSummary",
  description: "Root container composing OpenUI blocks for an outing response.",
  props: z.object({
    title: z.string(),
    children: z.array(z.any()),
  }),
  component: ({ props, renderNode }) => (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">
        {props.title}
      </p>
      <div className="space-y-2">
        {props.children.map((child, idx) => (
          <div key={idx} className="openui-arrival" style={{ animationDelay: `${Math.min(idx, 6) * 85}ms` }}>{renderNode(child)}</div>
        ))}
      </div>
    </div>
  ),
});

const OpenUIPhotoCarousel = defineComponent({
  name: "PhotoCarousel",
  description: "Photos of the verified itinerary stops.",
  props: z.object({ photos: z.array(z.object({ url: z.string(), name: z.string() })) }),
  component: ({ props }) => {

    return <div className="relative">
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-xl [scrollbar-width:thin]"
        tabIndex={0} aria-label="Photos">
        {props.photos.map((photo) => <figure key={`${photo.name}:${photo.url}`} className="relative aspect-video w-4/5 shrink-0 snap-start overflow-hidden rounded-xl bg-selected sm:w-[48%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" loading="lazy" className="size-full object-cover"
            onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-6 text-sm font-medium text-white">{photo.name}</figcaption>
        </figure>)}
      </div>
    </div>;
  },
});

export const outingOpenUILibrary = createLibrary({
  root: "OutingSummary",
  components: [
    OpenUIOutingSummary,
    OpenUIPlaceCard,
    OpenUIPhotoCarousel,
    OpenUIBudgetSummary,
    OpenUISourceGroup,
    OpenUIActionChips,
  ],
});

interface OutingOpenUIRendererProps {
  response: string | null;
  isStreaming?: boolean;
  onActionPrompt?: (prompt: string) => void;
}

export function OutingOpenUIRenderer({
  response,
  isStreaming = false,
  onActionPrompt,
}: OutingOpenUIRendererProps) {
  if (!response) return null;

  return (
    <Renderer
      library={outingOpenUILibrary}
      response={response}
      isStreaming={isStreaming}
      onAction={(event) => {
        const prompt =
          typeof event.params?.prompt === "string"
            ? event.params.prompt
            : event.type;
        if (prompt) onActionPrompt?.(prompt);
      }}
    />
  );
}
