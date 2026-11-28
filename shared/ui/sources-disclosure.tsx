"use client";

import { ChevronDown, ExternalLink, Globe } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  type JSX,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { cn } from "@/shared/lib/cn";

export interface SourceDisclosureItem {
  id?: string;
  title: string;
  domain: string;
  url: string;
}

export interface SourcesDisclosureProps {
  sources: SourceDisclosureItem[];
  label?: string;
  seeMoreLabel?: string;
  seeLessLabel?: string;
  viewAllHintLabel?: string;
  initialVisible?: number;
  className?: string;
}

/**
 * Renders a 1px vertical trunk (for non-last siblings) plus a rounded 1px SVG
 * L-bend that mirrors horizontally in RTL via `rtl:-scale-x-100`.
 */
export function TrailBranchConnector({
  isLast,
  className,
}: {
  isLast: boolean;
  className?: string;
}) {
  return (
    <>
      {!isLast && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute start-2.5 top-0 bottom-0 w-px bg-border",
            className
          )}
        />
      )}
      <svg
        width="14"
        height="18"
        viewBox="0 0 14 18"
        fill="none"
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute start-2.5 top-0 text-border rtl:-scale-x-100",
          className
        )}
      >
        <path
          d="M 0.5 0 V 7.5 A 6 6 0 0 0 6.5 13.5 H 14"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
    </>
  );
}

function SourceFavicon({
  domain,
  stacked = false,
}: {
  domain: string;
  stacked?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={cn(
        "relative grid size-4 shrink-0 place-items-center overflow-hidden rounded-full bg-surface text-muted",
        stacked && "ring-2 ring-background"
      )}
    >
      <Globe aria-hidden="true" className="size-3" />
      {!failed && domain && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={`/api/source-icon?domain=${encodeURIComponent(domain)}`}
          alt=""
          width={16}
          height={16}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-4 rounded-full object-cover"
        />
      )}
    </span>
  );
}

/**
 * Shared accessible sources disclosure with overlapping favicon stack,
 * portal-positioned hover/focus preview card, shared-element favicon fly-out
 * layout animation, and continuous 1px tree connectors across every link row.
 */
export function SourcesDisclosure({
  sources,
  label = "Sources",
  seeMoreLabel = "Voir plus",
  seeLessLabel = "Voir moins",
  viewAllHintLabel = "Cliquer pour tout voir",
  initialVisible = OUTING_CONFIG.sources.initialVisibleCount,
  className,
}: SourcesDisclosureProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [tooltipCoords, setTooltipCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    placement: "above" | "below";
    isRtl: boolean;
  } | null>(null);

  const reducedMotion = useReducedMotion();
  const groupId = useId();
  const tooltipId = useId();
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const maxStack = OUTING_CONFIG.sources.maxCollapsedFavicons;
  const previewSources = sources.slice(0, maxStack);
  const showTooltip =
    sources.length > 0 && !expanded && !dismissed && (hovered || focused);
  const canPaginate = sources.length > initialVisible;
  const visibleSources =
    canPaginate && !showAll ? sources.slice(0, initialVisible) : sources;

  const updateTooltipPosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn || typeof window === "undefined") return;
    const rect = btn.getBoundingClientRect();
    const isRtl =
      window.getComputedStyle(btn).direction === "rtl" ||
      document.documentElement.dir === "rtl";
    const cardWidth = Math.min(300, window.innerWidth - 24);
    const estimatedHeight = Math.min(
      288,
      previewSources.length * 42 + (sources.length > maxStack ? 78 : 52)
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const placement: "above" | "below" =
      spaceAbove >= estimatedHeight + 16 || spaceAbove >= spaceBelow
        ? "above"
        : "below";

    const rawLeft = isRtl ? rect.right - cardWidth : rect.left;
    const clampedLeft = Math.max(
      12,
      Math.min(rawLeft, window.innerWidth - cardWidth - 12)
    );
    const coords =
      placement === "below"
        ? {
            top: Math.min(rect.bottom + 8, window.innerHeight - estimatedHeight - 12),
            left: clampedLeft,
            placement,
            isRtl,
          }
        : {
            bottom: Math.min(
              window.innerHeight - rect.top + 8,
              window.innerHeight - estimatedHeight - 12
            ),
            left: clampedLeft,
            placement,
            isRtl,
          };

    setTooltipCoords(coords);
  }, [maxStack, previewSources.length, sources.length]);

  useEffect(() => {
    if (!showTooltip) return;
    const frameId = window.requestAnimationFrame(updateTooltipPosition);
    const onViewportChange = () => updateTooltipPosition();
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [showTooltip, updateTooltipPosition]);

  if (sources.length === 0) {
    return <></>;
  }

  const handleToggle = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (!next) setShowAll(false);
      return next;
    });
    setDismissed(true);
  };

  const tooltipNode =
    showTooltip && tooltipCoords && typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            <motion.div
              key={`${tooltipId}-card`}
              id={tooltipId}
              role="tooltip"
              dir={tooltipCoords.isRtl ? "rtl" : "ltr"}
              initial={
                reducedMotion
                  ? false
                  : {
                      opacity: 0,
                      y: tooltipCoords.placement === "below" ? -4 : 4,
                      scale: 0.98,
                    }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: tooltipCoords.placement === "below" ? -3 : 3 }
              }
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: "fixed",
                top: tooltipCoords.top,
                bottom: tooltipCoords.bottom,
                left: tooltipCoords.left,
                width: "min(18.75rem, calc(100vw - 1.5rem))",
              }}
              className="pointer-events-none z-[90] rounded-xl border border-border-strong bg-background/95 p-3 shadow-2xl backdrop-blur-md"
            >
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-border/70 pb-1.5 text-[11px] font-medium text-muted">
                <span className="truncate">{label}</span>
                <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 tabular-nums text-foreground">
                  {sources.length}
                </span>
              </div>
              <ul className="space-y-1.5">
                {previewSources.map((source, idx) => (
                  <li
                    key={source.id ?? `${source.url}-tip-${idx}`}
                    className="flex items-center gap-2 text-xs"
                  >
                    <SourceFavicon domain={source.domain} />
                    <div className="min-w-0 flex-1">
                      <p
                        dir="auto"
                        className="truncate font-medium text-foreground"
                      >
                        {source.title}
                      </p>
                      <p className="truncate text-[11px] text-muted">
                        {source.domain}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/70 pt-1.5 text-[11px] text-muted">
                {sources.length > maxStack && (
                  <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-medium tabular-nums text-foreground/90">
                    +{sources.length - maxStack}
                  </span>
                )}
                <span className="truncate">{viewAllHintLabel}</span>
              </div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <LayoutGroup id={groupId}>
      <div
        className={cn("relative", className)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && showTooltip) {
            setDismissed(true);
          }
        }}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-describedby={showTooltip ? tooltipId : undefined}
          onMouseEnter={() => {
            setHovered(true);
            setDismissed(false);
          }}
          onMouseLeave={() => {
            setHovered(false);
            setDismissed(false);
          }}
          onFocus={() => {
            setFocused(true);
            setDismissed(false);
          }}
          onBlur={() => {
            setFocused(false);
            setDismissed(false);
          }}
          onClick={handleToggle}
          className="inline-flex min-h-7 max-w-full items-center gap-2 rounded-lg px-1.5 py-1 text-xs text-muted transition-colors hover:bg-surface/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          {!expanded && (
            <span
              aria-hidden="true"
              className="flex shrink-0 items-center -space-x-1.5 rtl:space-x-reverse"
            >
              {previewSources.map((source, idx) => (
                <motion.span
                  key={source.id ?? `${source.url}-stack-${idx}`}
                  layoutId={reducedMotion ? undefined : `${groupId}-icon-${idx}`}
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="inline-flex"
                >
                  <SourceFavicon domain={source.domain} stacked />
                </motion.span>
              ))}
            </span>
          )}
          <span className="truncate font-medium">
            {label} ({sources.length})
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-200",
              expanded && "rotate-180"
            )}
          />
        </button>

        {tooltipNode}

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              id={listId}
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, height: 0 }
              }
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <ul className="mt-1 space-y-0.5">
                {visibleSources.map((source, idx) => {
                  const isLastRow =
                    !canPaginate && idx === visibleSources.length - 1;
                  const sharesLayoutIcon = idx < maxStack;
                  const delayOffset =
                    showAll && idx >= initialVisible
                      ? (idx - initialVisible) * 0.025
                      : idx * 0.035;
                  return (
                    <motion.li
                      key={source.id ?? `${source.url}-${idx}`}
                      initial={
                        reducedMotion
                          ? false
                          : { opacity: 0, y: 4, filter: "blur(3px)" }
                      }
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.2,
                        delay: reducedMotion ? 0 : delayOffset,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="relative ps-6"
                    >
                      <TrailBranchConnector isLast={isLastRow} className="start-2" />
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/src flex min-h-8 items-center gap-2 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {sharesLayoutIcon ? (
                          <motion.span
                            layoutId={
                              reducedMotion ? undefined : `${groupId}-icon-${idx}`
                            }
                            transition={{
                              type: "spring",
                              stiffness: 360,
                              damping: 30,
                            }}
                            className="inline-flex shrink-0"
                          >
                            <SourceFavicon domain={source.domain} />
                          </motion.span>
                        ) : (
                          <SourceFavicon domain={source.domain} />
                        )}
                        <span
                          dir="auto"
                          className="min-w-0 flex-1 truncate font-medium text-foreground"
                        >
                          {source.title}
                        </span>
                        <span className="max-w-[36%] shrink-0 truncate text-[11px] text-muted">
                          {source.domain}
                        </span>
                        <ExternalLink
                          aria-hidden="true"
                          className="size-3 shrink-0 text-muted opacity-70 transition-opacity group-hover/src:opacity-100"
                        />
                      </a>
                    </motion.li>
                  );
                })}

                {canPaginate && (
                  <motion.li
                    initial={reducedMotion ? false : { opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: reducedMotion ? 0 : Math.min(visibleSources.length, 6) * 0.025,
                    }}
                    className="relative pt-0.5 ps-6"
                  >
                    <TrailBranchConnector isLast className="start-2" />
                    <button
                      type="button"
                      onClick={() => setShowAll((prev) => !prev)}
                      className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-border/80 bg-surface/65 px-2.5 py-1 text-[11px] font-medium text-foreground/90 transition-colors hover:border-accent/45 hover:bg-selected/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
                    >
                      <span>
                        {showAll
                          ? seeLessLabel
                          : `${seeMoreLabel} (+${sources.length - visibleSources.length})`}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-3 shrink-0 transition-transform duration-200",
                          showAll && "rotate-180"
                        )}
                      />
                    </button>
                  </motion.li>
                )}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
