"use client";

import {
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { useMemo } from "react";
import type { Place, Source } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { Button, CurveDrawer } from "@/shared/ui";
import {
  type CarouselPhotoItem,
  PhotoCarousel,
} from "@/shared/ui/photo-carousel";

interface PlaceDetailSheetProps {
  place: Place | null;
  sources: Source[];
  onClose: () => void;
  onFocusMap: (placeId: string) => void;
  onFindAlternative: (place: Place) => void;
}

function formatCheckedAt(checkedAt: string, locale: "fr" | "darija"): string {
  const parsed = new Date(checkedAt);
  if (Number.isNaN(parsed.getTime())) return checkedAt;
  try {
    return new Intl.DateTimeFormat(locale === "darija" ? "ar-MA" : "fr-MA", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Casablanca",
    }).format(parsed);
  } catch {
    return checkedAt;
  }
}

export function PlaceDetailSheet({
  place,
  sources,
  onClose,
  onFocusMap,
  onFindAlternative,
}: PlaceDetailSheetProps) {
  const locale = useOutingStore((s) => s.locale);
  const dict = dictionaries[locale];

  const placeSources = useMemo(() => {
    if (!place || place.sourceIds.length === 0) return [];
    const allowedIds = new Set(place.sourceIds);
    const seenIds = new Set<string>();
    const seenUrls = new Set<string>();
    const deduped: Source[] = [];

    for (const src of sources) {
      if (!allowedIds.has(src.id)) continue;
      const normalizedUrl = src.url.trim().toLowerCase();
      if (seenIds.has(src.id) || seenUrls.has(normalizedUrl)) continue;
      seenIds.add(src.id);
      seenUrls.add(normalizedUrl);
      deduped.push(src);
    }

    return deduped;
  }, [place, sources]);

  const carouselPhotos = useMemo<CarouselPhotoItem[]>(() => {
    if (!place) return [];
    if (place.images && place.images.length > 0) {
      return place.images.map((item) => ({
        url: item.url,
        name: item.placeName ?? place.name,
        city: item.city,
        attribution: item.attribution,
      }));
    }
    if (place.imageUrl) {
      return [
        {
          url: place.imageUrl,
          name: place.name,
          attribution: place.imageAttribution,
        },
      ];
    }
    return [];
  }, [place]);

  const formatPrice = (target: Place) => {
    const min = target.cost.minCentimes;
    const max = target.cost.maxCentimes;
    if (min === 0 && (max === 0 || max === null)) {
      return dict.workspacePage.freeLabel;
    }
    const unit = locale === "darija" ? "درهم" : "DH / pers.";
    if (min !== null && max !== null && min !== max) {
      return `${centimesToMad(min)}–${centimesToMad(max)} ${unit}`;
    }
    if (max !== null) return `${centimesToMad(max)} ${unit}`;
    if (min !== null) return `${centimesToMad(min)} ${unit}`;
    return dict.workspacePage.unconfirmedLabel;
  };

  return (
    <CurveDrawer
      open={Boolean(place)}
      onClose={onClose}
      ariaLabel={place?.name ?? (locale === "darija" ? "تفاصيل البلاصة" : "Détails du lieu")}
    >
      {place && (
        <div dir={dict.dir}>
          <PhotoCarousel
            key={place.id}
            photos={carouselPhotos}
            variant="place"
            dir={dict.dir}
            emptyLabel={
              locale === "darija"
                ? "ما كايناش صورة متوفرة لهاد البلاصة"
                : "Aucune photo vérifiée disponible"
            }
            className="mb-4"
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-selected px-3 py-1 text-xs font-semibold text-accent">
                {place.category}
              </span>
              <h2 className="mt-2 text-[24px] leading-tight font-bold tracking-tight text-foreground">
                {place.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={locale === "darija" ? "سد" : "Fermer"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            {place.description}
          </p>

          {/* Why Selected */}
          <div className="mt-4 rounded-2xl bg-selected/75 p-3.5 text-sm text-foreground">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {locale === "darija" ? "علاش ختارينا هاد البلاصة" : "Pourquoi ce choix"}
            </p>
            <p className="mt-1 leading-relaxed">{place.reason}</p>
          </div>

          {/* Metadata Grid */}
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface/60 p-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {place.address ?? dict.common.unknown}
                </p>
                {place.latitude !== null && place.longitude !== null && (
                  <p className="text-xs tabular-nums text-muted">
                    {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface/60 p-3">
                <Tag className="h-4 w-4 shrink-0 text-accent" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted">
                    {locale === "darija" ? "الثمن التقريبي" : "Coût estimé"}
                  </p>
                  <p className="truncate font-semibold text-foreground">
                    {formatPrice(place)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface/60 p-3">
                <Clock className="h-4 w-4 shrink-0 text-accent" />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted">
                    {locale === "darija" ? "أوقات الفتح" : "Horaires"}
                  </p>
                  <p className="truncate font-semibold text-foreground">
                    {place.openingHours ?? dict.workspacePage.unconfirmedLabel}
                  </p>
                </div>
              </div>
            </div>

            {place.checkedAt && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface/60 px-3 py-2.5 text-xs text-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                <span>
                  {locale === "darija" ? "تأكدت فـ" : "Vérifié le"}{" "}
                  <strong className="font-medium text-foreground">
                    {formatCheckedAt(place.checkedAt, locale)}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Place-linked Sources Only */}
          {placeSources.length > 0 && (
            <details className="group mt-5 rounded-2xl border border-border bg-surface/50 px-3.5 py-2.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-muted marker:content-none">
                <span>
                  {locale === "darija"
                    ? `المصادر (${placeSources.length})`
                    : `Sources (${placeSources.length})`}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="mt-2.5 space-y-2">
                {placeSources.map((src, idx) => (
                  <a
                    key={`${src.id}-${idx}`}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-accent/40"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <Globe className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate">{src.title}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </a>
                ))}
              </div>
            </details>
          )}

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button
              type="button"
              size="default"
              onClick={() => {
                onFocusMap(place.id);
                onClose();
              }}
              className="h-11 flex-1 gap-1.5 rounded-full px-4 text-[13px]"
            >
              <MapPin className="h-4 w-4 shrink-0" />
              <span>
                {locale === "darija" ? "شوف في الخريطة" : "Voir sur la carte"}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => onFindAlternative(place)}
              className="h-11 flex-1 gap-1.5 rounded-full px-4 text-[13px]"
            >
              <RefreshCw className="h-4 w-4 shrink-0 text-accent" />
              <span>
                {locale === "darija" ? "بدل هاد البلاصة" : "Trouver une alternative"}
              </span>
            </Button>
          </div>
        </div>
      )}
    </CurveDrawer>
  );
}
