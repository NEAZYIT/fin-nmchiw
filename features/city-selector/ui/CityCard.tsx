"use client";

import { Check, MapPin } from "lucide-react";
import type { MoroccanCity } from "@/shared/config/cities";
import type { Locale } from "@/shared/i18n";
import { BeamSurface } from "@/shared/ui";

export function CityCard({ city, selected, locale, onSelect }: {
  city: MoroccanCity;
  selected: boolean;
  locale: Locale;
  onSelect: (city: MoroccanCity) => void;
}) {
  const name = locale === "darija" ? city.nameDarija : city.name;

  return (
    <BeamSurface active={selected} rounded="2xl" className="group h-full">
      <button type="button" aria-pressed={selected} onClick={() => onSelect(city)}
        className="relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[15px] text-start focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        <div className="relative flex aspect-[3/1] w-full items-center justify-center overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${city.accentColor}30, ${city.accentColor}70)` }}>
          <MapPin aria-hidden="true" className="size-5 text-foreground/70" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" loading="lazy" decoding="async" src={`/api/cities/image?id=${encodeURIComponent(city.id)}`}
            onLoad={(event) => { event.currentTarget.dataset.loaded = "true"; }}
            onError={(event) => { event.currentTarget.hidden = true; }}
            className="absolute inset-0 size-full object-cover opacity-0 blur-sm transition-[opacity,filter] duration-300 data-[loaded=true]:opacity-100 data-[loaded=true]:blur-none" />
          {selected && <span className="absolute end-2 top-2 grid size-7 place-items-center rounded-full bg-accent text-white">
            <Check className="size-4" aria-hidden="true" />
          </span>}
        </div>
        <div className="min-w-0 px-3 py-2.5">
          <p title={name} dir="auto" className="line-clamp-2 break-words font-semibold text-foreground">{name}</p>
          <p title={city.region} dir="auto" className="line-clamp-2 break-words text-xs text-muted">{city.region}</p>
        </div>
      </button>
    </BeamSurface>
  );
}
