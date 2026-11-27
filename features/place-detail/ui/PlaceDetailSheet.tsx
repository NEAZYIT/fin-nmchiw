"use client";

import {
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  RefreshCw,
  Tag,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { Place, Source } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { Button, CurveDrawer } from "@/shared/ui";

interface PlaceDetailSheetProps {
  place: Place | null;
  sources: Source[];
  onClose: () => void;
  onFocusMap: (placeId: string) => void;
  onFindAlternative: (place: Place) => void;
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
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const placeSources = useMemo(() => {
    if (!place) return [];
    const seenIds = new Set<string>();
    const seenUrls = new Set<string>();
    const deduped: Source[] = [];
    for (const src of sources) {
      if (!place.sourceIds.includes(src.id)) continue;
      const normalizedUrl = src.url.trim().toLowerCase();
      if (seenIds.has(src.id) || seenUrls.has(normalizedUrl)) continue;
      seenIds.add(src.id);
      seenUrls.add(normalizedUrl);
      deduped.push(src);
    }
    return deduped;
  }, [place, sources]);

  const showHeroImage = Boolean(
    place?.imageUrl && failedImageUrl !== place.imageUrl
  );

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
    return dict.common.unknown;
  };

  return (
    <CurveDrawer
      open={Boolean(place)}
      onClose={onClose}
      ariaLabel={place?.name ?? "Détails du lieu"}
    >
      {place && (
        <div>
          {showHeroImage && place.imageUrl && (
            <div className="relative mb-4 h-44 w-full overflow-hidden rounded-2xl border border-border/80 bg-surface sm:h-48">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={place.imageUrl}
                alt={place.name}
                loading="lazy"
                onError={() => setFailedImageUrl(place.imageUrl)}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="absolute top-2.5 ltr:right-2.5 rtl:left-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-background/85 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-selected cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              {place.imageAttribution && (
                <span className="pointer-events-none absolute bottom-2 ltr:right-2.5 rtl:left-2.5 max-w-[80%] truncate rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-xs">
                  {place.imageAttribution}
                </span>
              )}
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center rounded-full bg-selected px-3 py-1 text-xs font-semibold text-accent">
                {place.category}
              </span>
              <h2 className="mt-2 text-[24px] leading-tight font-bold tracking-tight text-foreground">
                {place.name}
              </h2>
            </div>

            {!showHeroImage && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-selected cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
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
              <div>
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
                    {place.openingHours ?? dict.common.unknown}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sources */}
          {placeSources.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {locale === "darija" ? "المصادر" : "Sources"}
              </p>
              {placeSources.map((src, idx) => (
                <a
                  key={`${src.id}-${idx}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface/60 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-accent/40"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="truncate">{src.title}</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
                </a>
              ))}
            </div>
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
