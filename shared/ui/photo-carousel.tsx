"use client";

import { Camera, ChevronLeft, ChevronRight, Expand, MapPin, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type FocusEvent,
  type JSX,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { OUTING_CONFIG } from "@/shared/config/outing-config";
import { cn } from "@/shared/lib/cn";

export interface CarouselPhotoItem {
  url: string;
  name: string;
  city?: string;
  attribution?: string | null;
}

export interface PhotoCarouselProps {
  photos: CarouselPhotoItem[];
  variant?: "outing" | "place";
  dir?: "ltr" | "rtl";
  emptyLabel?: string;
  className?: string;
}

const AUTOPLAY_MS = OUTING_CONFIG.ui.carouselAutoplayMs;
const PROGRESS_INTERVAL_MS = OUTING_CONFIG.ui.carouselMinProgressIntervalMs;
const SWIPE_THRESHOLD_PX = OUTING_CONFIG.ui.carouselSwipeThresholdPx;

export function PhotoCarousel({
  photos,
  variant = "outing",
  dir = "ltr",
  emptyLabel,
  className,
}: PhotoCarouselProps): JSX.Element {
  const isRtl = dir === "rtl";
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrollEdges, setScrollEdges] = useState<{ start: boolean; end: boolean }>({
    start: false,
    end: false,
  });

  const updateScrollEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll <= 2) {
      setScrollEdges((prev) =>
        !prev.start && !prev.end ? prev : { start: false, end: false }
      );
      return;
    }
    const pos = Math.abs(track.scrollLeft);
    const start = pos > 6;
    const end = pos < maxScroll - 6;
    setScrollEdges((prev) =>
      prev.start === start && prev.end === end ? prev : { start, end }
    );
  }, []);

  const elapsedMsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const lightboxPointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const didDragStripRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  const activePhotos = useMemo(
    () =>
      photos.filter(
        (photo) => Boolean(photo.url?.trim()) && !failedUrls.has(photo.url)
      ),
    [photos, failedUrls]
  );

  const total = activePhotos.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const currentPhoto = total > 0 ? activePhotos[safeIndex] : null;
  const hasMultiple = total > 1;
  const isOutingStrip = variant === "outing" && hasMultiple;
  const isLightboxOpen = lightboxIndex !== null && total > 0;
  const safeLightboxIndex = isLightboxOpen ? ((lightboxIndex % total) + total) % total : 0;
  const lightboxPhoto = isLightboxOpen ? activePhotos[safeLightboxIndex] : null;

  const isPaused =
    !hasMultiple ||
    prefersReducedMotion ||
    isHoverPaused ||
    isFocusPaused ||
    isLightboxOpen;

  const resetTimerState = useCallback(() => {
    elapsedMsRef.current = 0;
    lastTickRef.current = performance.now();
    setProgress(0);
  }, []);

  const syncElapsedSnapshot = useCallback(() => {
    if (lastTickRef.current !== null) {
      const now = performance.now();
      elapsedMsRef.current = Math.min(
        AUTOPLAY_MS,
        elapsedMsRef.current + (now - lastTickRef.current)
      );
      lastTickRef.current = null;
      setProgress(Math.min(1, elapsedMsRef.current / AUTOPLAY_MS));
    }
  }, []);

  const scrollCardIntoView = useCallback(
    (index: number) => {
      if (!isOutingStrip) return;
      const track = trackRef.current;
      const card = cardRefs.current[index];
      if (!track || !card) return;
      const cardRect = card.getBoundingClientRect();
      const trackRect = track.getBoundingClientRect();
      const targetOffset = isRtl
        ? cardRect.right - trackRect.right + (trackRect.width - cardRect.width) / 4
        : cardRect.left - trackRect.left - (trackRect.width - cardRect.width) / 4;
      track.scrollBy({
        left: targetOffset,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [isOutingStrip, isRtl, prefersReducedMotion]
  );

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (total <= 1) return;
      const wrapped = ((nextIndex % total) + total) % total;
      resetTimerState();
      setActiveIndex(wrapped);
      scrollCardIntoView(wrapped);
    },
    [resetTimerState, scrollCardIntoView, total]
  );

  const goNext = useCallback(() => {
    goToIndex(safeIndex + 1);
  }, [goToIndex, safeIndex]);

  const goPrev = useCallback(() => {
    goToIndex(safeIndex - 1);
  }, [goToIndex, safeIndex]);

  const openLightboxAt = useCallback(
    (index: number) => {
      if (total <= 0) return;
      syncElapsedSnapshot();
      setLightboxIndex(((index % total) + total) % total);
    },
    [syncElapsedSnapshot, total]
  );

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setLightboxIndex((prev) => {
        const current = prev ?? safeIndex;
        const next = ((current + delta) % total + total) % total;
        setActiveIndex(next);
        return next;
      });
    },
    [safeIndex, total]
  );

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(isRtl ? -1 : 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(isRtl ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeLightbox, isLightboxOpen, isRtl, stepLightbox]);

  useEffect(() => {
    if (isOutingStrip) {
      scrollCardIntoView(safeIndex);
      const id = window.requestAnimationFrame(updateScrollEdges);
      return () => window.cancelAnimationFrame(id);
    }
  }, [isOutingStrip, safeIndex, scrollCardIntoView, updateScrollEdges]);

  useEffect(() => {
    if (isPaused) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta =
        lastTickRef.current !== null ? now - lastTickRef.current : 0;
      lastTickRef.current = now;
      elapsedMsRef.current += delta;

      if (elapsedMsRef.current >= AUTOPLAY_MS) {
        elapsedMsRef.current = 0;
        setProgress(0);
        setActiveIndex((prev) => (prev + 1) % total);
      } else {
        setProgress(Math.min(1, elapsedMsRef.current / AUTOPLAY_MS));
      }
    }, PROGRESS_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      lastTickRef.current = null;
    };
  }, [isPaused, total]);

  const handleImageError = useCallback(
    (brokenUrl: string) => {
      resetTimerState();
      setFailedUrls((prev) => {
        if (prev.has(brokenUrl)) return prev;
        const next = new Set(prev);
        next.add(brokenUrl);
        return next;
      });
    },
    [resetTimerState]
  );

  const handleMouseEnter = () => {
    syncElapsedSnapshot();
    setIsHoverPaused(true);
  };

  const handleMouseLeave = () => {
    setIsHoverPaused(false);
  };

  const handleFocus = () => {
    syncElapsedSnapshot();
    setIsFocusPaused(true);
  };

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    const nextTarget = e.relatedTarget as Node | null;
    if (!e.currentTarget.contains(nextTarget)) {
      setIsFocusPaused(false);
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (isRtl) goPrev();
      else goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (isRtl) goNext();
      else goPrev();
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || isOutingStrip) return;
    if ((e.target as HTMLElement).closest("button")) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (isOutingStrip) return;
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start || !hasMultiple) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) <= Math.abs(dy)) {
      return;
    }

    if (isRtl) {
      if (dx < 0) goPrev();
      else goNext();
    } else {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
  };

  if (!currentPhoto) {
    return (
      <div
        dir={dir}
        className={cn(
          "flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-border/80 bg-surface px-4 text-center text-muted sm:h-48",
          className
        )}
      >
        <Camera className="h-6 w-6 text-muted/70" aria-hidden="true" />
        <p className="text-xs font-medium">
          {emptyLabel ?? (isRtl ? "ما كايناش صورة متوفرة" : "Aucune photo disponible")}
        </p>
      </div>
    );
  }

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const lightboxNode =
    isLightboxOpen && lightboxPhoto && typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            <motion.div
              key="photo-lightbox"
              dir={dir}
              role="dialog"
              aria-modal="true"
              aria-label={lightboxPhoto.name}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeLightbox}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("button")) return;
                lightboxPointerStartRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const start = lightboxPointerStartRef.current;
                lightboxPointerStartRef.current = null;
                if (!start || total <= 1) return;
                const dx = e.clientX - start.x;
                const dy = e.clientY - start.y;
                if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) <= Math.abs(dy)) {
                  return;
                }
                e.stopPropagation();
                if (isRtl) {
                  stepLightbox(dx < 0 ? -1 : 1);
                } else {
                  stepLightbox(dx < 0 ? 1 : -1);
                }
              }}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md select-none touch-pan-y"
            >
              {/* Top Lightbox Header */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="mb-3 flex w-full max-w-5xl items-center justify-between gap-3 text-white"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {total > 1 && (
                    <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold tabular-nums">
                      {safeLightboxIndex + 1} / {total}
                    </span>
                  )}
                  {lightboxPhoto.city && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                      <MapPin className="h-3 w-3" />
                      {lightboxPhoto.city}
                    </span>
                  )}
                  <p dir="auto" className="truncate text-sm font-semibold">
                    {lightboxPhoto.name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label={isRtl ? "سد الصورة" : "Fermer"}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Center Image + Arrows */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative flex max-h-[78dvh] w-full max-w-5xl items-center justify-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightboxPhoto.url}
                  alt={lightboxPhoto.name}
                  draggable={false}
                  className="max-h-[78dvh] max-w-full rounded-2xl object-contain shadow-2xl"
                />

                {total > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      aria-label={isRtl ? "الصورة السابقة" : "Photo précédente"}
                      className="absolute start-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer sm:start-4"
                    >
                      <PrevIcon className="h-5 w-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      aria-label={isRtl ? "الصورة التالية" : "Photo suivante"}
                      className="absolute end-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer sm:end-4"
                    >
                      <NextIcon className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {lightboxPhoto.attribution && (
                <p
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 max-w-xl truncate rounded-full bg-white/10 px-3 py-1 text-xs text-white/85"
                >
                  {lightboxPhoto.attribution}
                </p>
              )}
            </motion.div>
          </AnimatePresence>,
          document.body
        )
      : null;

  // Multi-card horizontal strip for outing galleries
  if (isOutingStrip) {
    return (
      <>
        <div
          dir={dir}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={isRtl ? "معرض صور الخرجة" : "Galerie photos de la sortie"}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className={cn(
            "group/carousel relative w-full select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-2xl",
            className
          )}
        >
          <div className="relative">
            {/* Subtle edge fade only on sides that actually have overflowed cards — never blurs photo 1 */}
            {scrollEdges.start && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-0 z-10 w-5 bg-gradient-to-r from-background/70 to-transparent rtl:bg-gradient-to-l"
              />
            )}
            {scrollEdges.end && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-0 z-10 w-5 bg-gradient-to-l from-background/70 to-transparent rtl:bg-gradient-to-r"
              />
            )}

            <div
              ref={trackRef}
              onScroll={() => {
                updateScrollEdges();
                didDragStripRef.current = true;
                window.setTimeout(() => {
                  didDragStripRef.current = false;
                }, 120);
              }}
              className="scrollbar-hidden flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {activePhotos.map((photo, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <div
                    key={`${photo.url}-${idx}`}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${photo.name} — ${isRtl ? "كبر الصورة" : "Agrandir"}`}
                    onClick={() => {
                      if (didDragStripRef.current) return;
                      setActiveIndex(idx);
                      openLightboxAt(idx);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveIndex(idx);
                        openLightboxAt(idx);
                      }
                    }}
                    className={cn(
                      "group/card relative aspect-[16/10] w-[76%] shrink-0 snap-start overflow-hidden rounded-2xl border bg-surface transition-all duration-200 cursor-zoom-in focus:outline-none focus-visible:border-accent sm:w-[46%] md:w-[42%]",
                      isActive
                        ? "border-accent/65 shadow-sm"
                        : "border-border/80 opacity-90 hover:opacity-100"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.name}
                      loading="lazy"
                      draggable={false}
                      onError={() => handleImageError(photo.url)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-[1.03]"
                    />

                    {/* Expand indicator on hover */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute end-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover/card:opacity-100 group-focus-visible/card:opacity-100"
                    >
                      <Expand className="h-3.5 w-3.5" />
                    </span>

                    {/* Subtle bottom readability scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10"
                    />

                    {/* City pill + place name + attribution */}
                    <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        {photo.city && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                            <MapPin className="h-2.5 w-2.5 shrink-0" />
                            <span>{photo.city}</span>
                          </span>
                        )}
                        {photo.attribution && (
                          <span className="max-w-[65%] truncate rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs">
                            {photo.attribution}
                          </span>
                        )}
                      </div>
                      <p dir="auto" className="truncate text-xs font-semibold text-white drop-shadow-xs">
                        {photo.name}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prev / Next floating buttons */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label={isRtl ? "الصورة السابقة" : "Photo précédente"}
            className="absolute start-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white shadow-sm backdrop-blur-xs transition-opacity hover:bg-black/70 focus:outline-none focus-visible:border-white cursor-pointer sm:opacity-0 sm:group-hover/carousel:opacity-100 sm:group-focus-within/carousel:opacity-100"
          >
            <PrevIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label={isRtl ? "الصورة التالية" : "Photo suivante"}
            className="absolute end-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white shadow-sm backdrop-blur-xs transition-opacity hover:bg-black/70 focus:outline-none focus-visible:border-white cursor-pointer sm:opacity-0 sm:group-hover/carousel:opacity-100 sm:group-focus-within/carousel:opacity-100"
          >
            <NextIcon className="h-4 w-4" />
          </button>

          {/* Compact pagination dots with active charging pill progress bar */}
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            {activePhotos.map((photo, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`${photo.url}-dot-${idx}`}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-label={
                    isRtl
                      ? `الصورة ${idx + 1} من ${total}`
                      : `Afficher la photo ${idx + 1} sur ${total}`
                  }
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative h-1.5 overflow-hidden rounded-full transition-all duration-200 cursor-pointer",
                    isActive
                      ? "w-8 bg-border-strong/55"
                      : "w-1.5 bg-border-strong/70 hover:bg-muted"
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="block h-full w-full rounded-full bg-accent transition-transform duration-75 ease-linear"
                      style={{
                        transform: `scaleX(${prefersReducedMotion ? 1 : Math.max(0.08, progress)})`,
                        transformOrigin: isRtl ? "right center" : "left center",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {lightboxNode}
      </>
    );
  }

  // Single-card or place-detail gallery
  return (
    <>
      <div
        dir={dir}
        tabIndex={0}
        role={hasMultiple ? "region" : "button"}
        aria-roledescription={hasMultiple ? "carousel" : undefined}
        aria-label={`${currentPhoto.name} — ${isRtl ? "كبر الصورة" : "Agrandir"}`}
        onMouseEnter={hasMultiple ? handleMouseEnter : undefined}
        onMouseLeave={hasMultiple ? handleMouseLeave : undefined}
        onFocus={hasMultiple ? handleFocus : undefined}
        onBlur={hasMultiple ? handleBlur : undefined}
        onKeyDown={(e) => {
          handleKeyDown(e);
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openLightboxAt(safeIndex);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          openLightboxAt(safeIndex);
        }}
        className={cn(
          "group relative h-44 w-full overflow-hidden rounded-2xl border border-border/80 bg-surface select-none touch-pan-y cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-48",
          className
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={currentPhoto.url}
            src={currentPhoto.url}
            alt={currentPhoto.name}
            loading="lazy"
            draggable={false}
            onError={() => handleImageError(currentPhoto.url)}
            initial={prefersReducedMotion ? false : { opacity: 0.25 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0.25 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </AnimatePresence>

        {/* Top inset progress bar removed from inside image; charging indicator lives in the bottom active pill */}

        {/* Subtle readability gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/10"
        />

        {/* Expand cue */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute end-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Expand className="h-3.5 w-3.5" />
        </span>

        {/* Counter badge for place variant when multiple photos exist */}
        {hasMultiple && variant === "place" && (
          <span className="pointer-events-none absolute top-2.5 start-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-white backdrop-blur-xs">
            {safeIndex + 1} / {total}
          </span>
        )}

        {/* Prev / Next navigation buttons */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label={isRtl ? "الصورة السابقة" : "Photo précédente"}
              className="absolute start-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-xs transition-opacity hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            >
              <PrevIcon className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label={isRtl ? "الصورة التالية" : "Photo suivante"}
              className="absolute end-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-xs transition-opacity hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            >
              <NextIcon className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Bottom caption overlay */}
        <div
          className={cn(
            "pointer-events-none absolute inset-x-3 z-10 flex items-end justify-between gap-2",
            hasMultiple ? "bottom-4" : "bottom-2.5"
          )}
        >
          <div className="min-w-0 flex-1">
            {variant === "outing" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {currentPhoto.city && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                    <MapPin className="h-2.5 w-2.5 shrink-0" />
                    <span>{currentPhoto.city}</span>
                  </span>
                )}
                <p dir="auto" className="truncate text-xs font-semibold text-white drop-shadow-xs">
                  {currentPhoto.name}
                </p>
              </div>
            ) : (
              <p dir="auto" className="truncate text-xs font-semibold text-white/95 drop-shadow-xs">
                {currentPhoto.name}
              </p>
            )}
          </div>

          {currentPhoto.attribution && (
            <span className="max-w-[55%] shrink-0 truncate rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs">
              {currentPhoto.attribution}
            </span>
          )}
        </div>

        {/* Charging pill dot indicators */}
        {hasMultiple && (
          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
            {activePhotos.map((photo, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`${photo.url}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToIndex(idx);
                  }}
                  aria-label={
                    isRtl
                      ? `الصورة ${idx + 1} من ${total}`
                      : `Afficher la photo ${idx + 1} sur ${total}`
                  }
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative h-1.5 overflow-hidden rounded-full transition-all duration-200 cursor-pointer",
                    isActive
                      ? "w-8 bg-white/35"
                      : "w-1.5 bg-white/55 hover:bg-white/80"
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="block h-full w-full rounded-full bg-accent transition-transform duration-75 ease-linear"
                      style={{
                        transform: `scaleX(${prefersReducedMotion ? 1 : Math.max(0.08, progress)})`,
                        transformOrigin: isRtl ? "right center" : "left center",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {lightboxNode}
    </>
  );
}
