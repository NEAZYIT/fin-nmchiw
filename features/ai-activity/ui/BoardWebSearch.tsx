"use client";

import { ChevronDown, ExternalLink, Globe, Loader2, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { MockSearchStep } from "@/shared/api/fixtures/mock-outing";
import { cn } from "@/shared/lib/cn";

export interface WebSearchResultItem {
  id: string;
  title: string;
  domain: string;
  snippet: string;
  url: string;
}

export interface BoardWebSearchProps {
  title: string;
  sourcesLabel: string;
  thinkingLabel: string;
  steps: MockSearchStep[];
  revealedCount: number;
  results: WebSearchResultItem[];
  isThinking: boolean;
}

function SourceFavicon({ domain }: { domain: string }) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  if (failed) {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface text-[10px] font-bold text-accent">
        <Globe className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={faviconUrl}
      alt={domain}
      width={20}
      height={20}
      onError={() => setFailed(true)}
      className="h-5 w-5 rounded-full object-cover"
    />
  );
}

/**
 * BoardUI-pattern WebSearch with real website favicons, clickable overlapping
 * source stack, expandable/collapsible source list, and progressive search chips.
 */
export function BoardWebSearch({
  title,
  sourcesLabel,
  thinkingLabel,
  steps,
  results,
  isThinking,
}: BoardWebSearchProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="rounded-[22px] border border-border bg-background/90 p-5 sm:p-6 shadow-xs backdrop-blur-md">
      <div className="mb-4 flex items-center gap-2.5">
        <Search className="h-5 w-5 text-accent" />
        <h2 className="text-[18px] font-bold tracking-tight text-foreground">
          {title}
        </h2>
      </div>

      {/* Real Search Query Chips */}
      {steps.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {steps.map((step) => (
            <motion.span
              key={step.id}
              initial={{ opacity: 0, filter: "blur(6px)", scale: 0.96 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
              transition={{ duration: 0.24 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-selected px-3 py-1.5 text-[12px] font-medium text-accent"
            >
              <Search className="h-3 w-3 shrink-0" />
              <span>{step.query}</span>
            </motion.span>
          ))}
        </div>
      )}

      {/* Clickable Overlapping Favicon Source Stack */}
      {results.length > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="mb-3 flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface/75 px-3.5 py-2.5 transition-colors hover:border-accent/40 hover:bg-selected/50 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center -space-x-2">
              {results.slice(0, 6).map((item) => (
                <span
                  key={item.id}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background shadow-xs transition-transform duration-150 hover:-translate-y-0.5 hover:z-10"
                >
                  <SourceFavicon domain={item.domain} />
                </span>
              ))}
            </div>
            <span className="text-xs font-semibold text-foreground">
              {sourcesLabel} ({results.length})
            </span>
          </div>

          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted transition-transform duration-200",
              expanded && "rotate-180"
            )}
          />
        </button>
      )}

      {/* Expandable Search Result Cards */}
      <AnimatePresence initial={false}>
        {expanded && results.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-2.5 overflow-hidden"
          >
            {results.map((item) => (
              <motion.a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface/65 p-3.5 transition-colors hover:border-accent/40 hover:bg-surface"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-medium text-muted">
                    <SourceFavicon domain={item.domain} />
                    <span>{item.domain}</span>
                  </div>
                  <p className="truncate text-[14px] font-semibold text-foreground group-hover:text-accent">
                    {item.title}
                  </p>
                  {item.snippet && (
                    <p className="line-clamp-2 text-[12px] leading-relaxed text-muted">
                      {item.snippet}
                    </p>
                  )}
                </div>
                <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trailing Agent Thinking Indicator */}
      {isThinking && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          <span>{thinkingLabel}</span>
        </div>
      )}
    </div>
  );
}
