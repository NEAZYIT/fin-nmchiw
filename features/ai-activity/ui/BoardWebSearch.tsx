"use client";

import { ExternalLink, Globe, Loader2, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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

/**
 * BoardUI-pattern WebSearch with curved guide trail, query chips,
 * overlapping source marks (lift on hover), and progressive result cards.
 */
export function BoardWebSearch({
  title,
  sourcesLabel,
  thinkingLabel,
  steps,
  revealedCount,
  results,
  isThinking,
}: BoardWebSearchProps) {
  const visibleResults = results.slice(0, Math.max(0, revealedCount));

  return (
    <div className="rounded-[22px] border border-border bg-background/90 p-5 sm:p-6 shadow-xs backdrop-blur-md">
      <div className="mb-4 flex items-center gap-2.5">
        <Search className="h-5 w-5 text-foreground" />
        <h2 className="text-[18px] font-bold tracking-tight text-foreground">
          {title}
        </h2>
      </div>

      {/* Query Chips */}
      <div className="mb-5 flex flex-wrap gap-2">
        {steps.map((step, idx) => {
          const revealed = idx < revealedCount;
          return (
            <motion.span
              key={step.id}
              initial={{ opacity: 0.4, scale: 0.96 }}
              animate={{
                opacity: revealed ? 1 : 0.45,
                scale: revealed ? 1 : 0.98,
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                revealed
                  ? "border-accent/40 bg-selected text-accent"
                  : "border-border bg-surface text-muted"
              )}
            >
              <Search className="h-3 w-3 shrink-0" />
              <span>{step.query}</span>
            </motion.span>
          );
        })}
      </div>

      {/* Overlapping Sources Row */}
      {visibleResults.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-muted">{sourcesLabel}</span>
          <div className="flex items-center -space-x-2">
            {visibleResults.slice(0, 6).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.domain}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-[11px] font-bold text-foreground shadow-xs transition-transform duration-150 hover:-translate-y-1 hover:z-10"
              >
                {item.domain.slice(0, 1).toUpperCase()}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Search Result Cards */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {visibleResults.map((item) => (
            <motion.a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, filter: "blur(8px)", y: 8 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface/65 p-3.5 transition-colors hover:border-accent/40 hover:bg-surface"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                  <Globe className="h-3 w-3 text-accent" />
                  <span>{item.domain}</span>
                </div>
                <p className="truncate text-[14px] font-semibold text-foreground group-hover:text-accent">
                  {item.title}
                </p>
                <p className="line-clamp-2 text-[12px] leading-relaxed text-muted">
                  {item.snippet}
                </p>
              </div>
              <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
            </motion.a>
          ))}
        </AnimatePresence>
      </div>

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
