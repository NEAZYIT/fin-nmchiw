"use client";

import { ChevronDown, ExternalLink, Globe } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { WebSearchStepPayload } from "@/entities/outing";
import type { Locale } from "@/shared/i18n";

export type WebSearchResultItem = NonNullable<WebSearchStepPayload["sources"]>[number];

function SourceFavicon({ domain }: { domain: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Globe aria-hidden="true" className="size-4 shrink-0" />;
  return (
    <span className="relative grid size-4 shrink-0 place-items-center">
      <Globe aria-hidden="true" className="size-3.5" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/source-icon?domain=${encodeURIComponent(domain)}`}
        alt="" width={16} height={16} loading="lazy" onError={() => setFailed(true)}
        className="absolute inset-0 size-4 rounded" />
    </span>
  );
}

export function BoardWebSearch({ steps, locale }: {
  steps: { id: string; label: string; sources: WebSearchResultItem[]; pending: boolean }[];
  locale: Locale;
}) {
  const reducedMotion = useReducedMotion();
  return (
    <ul className="ms-2 space-y-1 border-s border-border pb-1 ps-3">
      {steps.map(({ id, label, sources, pending }) => (
        <motion.li key={id} initial={reducedMotion ? false : { opacity: 0, filter: "blur(4px)", y: 4 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} className="space-y-0.5 text-xs text-muted">
          <p dir="auto" className={`break-words py-1 ${pending ? "live-shimmer text-foreground" : ""}`}>{label}</p>
          {sources.length > 0 && <details className="group/sources ms-1 border-s border-border ps-2.5">
            <summary className="flex min-h-7 cursor-pointer list-none flex-wrap items-center gap-1.5 [&::-webkit-details-marker]:hidden">
              {sources.slice(0, 3).map((source) => <SourceFavicon key={source.url} domain={source.domain} />)}
              <span>{locale === "darija" ? "المصادر" : "Sources"} ({sources.length})</span>
              <ChevronDown aria-hidden="true" className="size-3 group-open/sources:rotate-180" />
            </summary>
            <ul>
              {sources.map((source) => <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer" className="flex min-h-8 items-center gap-2 py-1 hover:text-foreground">
                  <SourceFavicon domain={source.domain} />
                  <span dir="auto" className="min-w-0 flex-1 break-words">{source.title}</span>
                  <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
                </a>
              </li>)}
            </ul>
          </details>}
        </motion.li>
      ))}
    </ul>
  );
}
