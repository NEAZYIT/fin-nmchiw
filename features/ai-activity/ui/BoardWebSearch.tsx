"use client";

import { AlertCircle, Globe, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReplyLanguage, WebSearchStepPayload } from "@/entities/outing";
import { getReplyStrings, localeToReplyLanguage, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { AnimatedShinyText } from "@/shared/ui/animated-shiny-text";
import { SourcesDisclosure, TrailBranchConnector } from "@/shared/ui/sources-disclosure";

export type WebSearchResultItem = NonNullable<WebSearchStepPayload["sources"]>[number];

export interface WebSearchStepItem {
  id: string;
  label: string;
  query?: string;
  resultsCount?: number;
  hasSourcesPayload?: boolean;
  sources: WebSearchResultItem[];
  pending: boolean;
  failed?: boolean;
  kind?: "search" | "fetch";
}

export interface BoardWebSearchProps {
  steps: WebSearchStepItem[];
  locale: Locale;
  replyLanguage?: ReplyLanguage;
}

const SEARCH_STRINGS: Record<
  ReplyLanguage,
  {
    searchAction: string;
    resultsCountLabel: (count: number) => string;
  }
> = {
  fr: {
    searchAction: "Recherche",
    resultsCountLabel: (count) =>
      count === 1 ? "1 résultat" : `${count} résultats`,
  },
  en: {
    searchAction: "Search",
    resultsCountLabel: (count) =>
      count === 1 ? "1 result" : `${count} results`,
  },
  darija_arabic: {
    searchAction: "بحث",
    resultsCountLabel: (count) =>
      count === 1 ? "نتيجة وحدة" : `${count} نتائج`,
  },
  darija_latin: {
    searchAction: "Ba7t",
    resultsCountLabel: (count) =>
      count === 1 ? "1 natija" : `${count} nata2ij`,
  },
  ar: {
    searchAction: "بحث",
    resultsCountLabel: (count) =>
      count === 1 ? "نتيجة واحدة" : `${count} نتائج`,
  },
};

export { TrailBranchConnector };

export function BoardWebSearch({
  steps,
  locale,
  replyLanguage,
}: BoardWebSearchProps) {
  const reducedMotion = useReducedMotion();
  const effectiveLang = replyLanguage ?? localeToReplyLanguage(locale);
  const searchStrings = SEARCH_STRINGS[effectiveLang];
  const replyStrings = getReplyStrings(effectiveLang, locale);

  return (
    <ul className="space-y-0.5 pb-1">
      {steps.map((step, index) => {
        const isLastStep = index === steps.length - 1;
        const isFetch = step.kind === "fetch";
        const isSearch = !isFetch;
        const queryText = step.query ?? step.label;
        const hasCount =
          typeof step.resultsCount === "number" ||
          Boolean(step.hasSourcesPayload) ||
          (!step.pending && step.sources.length > 0);
        const actualCount = step.resultsCount ?? step.sources.length;

        return (
          <motion.li
            key={step.id}
            initial={
              reducedMotion ? false : { opacity: 0, filter: "blur(5px)", y: 4 }
            }
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            transition={{ duration: 0.22 }}
            className="relative ps-6 text-xs text-muted"
          >
            <TrailBranchConnector isLast={isLastStep} className="start-2" />

            <div className="flex min-h-7 items-start gap-1.5 py-1">
              <span className="mt-0.5 flex size-3.5 shrink-0 items-center justify-center text-muted">
                {step.failed ? (
                  <AlertCircle
                    aria-hidden="true"
                    className="size-3.5 text-red-500"
                  />
                ) : isSearch ? (
                  <Search aria-hidden="true" className="size-3" />
                ) : (
                  <Globe aria-hidden="true" className="size-3" />
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                {isSearch ? (
                  <>
                    <span className="shrink-0 text-muted">
                      {searchStrings.searchAction}
                    </span>
                    {step.pending ? (
                      <AnimatedShinyText
                        dir="auto"
                        className="min-w-0 break-words font-mono text-[11px]"
                      >
                        {queryText}
                      </AnimatedShinyText>
                    ) : (
                      <span
                        dir="auto"
                        className={cn(
                          "min-w-0 break-words font-mono text-[11px]",
                          step.failed ? "text-red-500" : "text-foreground/85"
                        )}
                      >
                        {queryText}
                      </span>
                    )}
                    {hasCount && (
                      <span className="ms-auto shrink-0 text-[11px] tabular-nums text-muted">
                        {searchStrings.resultsCountLabel(actualCount)}
                      </span>
                    )}
                  </>
                ) : step.pending ? (
                  <AnimatedShinyText dir="auto" className="min-w-0 break-words">
                    {step.label}
                  </AnimatedShinyText>
                ) : (
                  <span
                    dir="auto"
                    className={cn(
                      "min-w-0 break-words",
                      step.failed ? "text-red-500" : "text-foreground/85"
                    )}
                  >
                    {step.label}
                  </span>
                )}
              </div>
            </div>

            {step.sources.length > 0 && (
              <div className="relative ps-5 pb-0.5">
                <TrailBranchConnector isLast className="start-1.5" />
                <SourcesDisclosure
                  sources={step.sources}
                  label={replyStrings.sourcesLabel}
                  seeMoreLabel={replyStrings.seeMoreLabel}
                  seeLessLabel={replyStrings.seeLessLabel}
                  viewAllHintLabel={replyStrings.viewAllHintLabel}
                />
              </div>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}
