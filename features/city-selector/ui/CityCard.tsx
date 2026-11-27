"use client";

import { Check, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { MoroccanCity } from "@/shared/config/cities";
import type { Locale } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { BeamSurface } from "@/shared/ui";

interface CityCardProps {
  city: MoroccanCity;
  selected: boolean;
  locale: Locale;
  showRegion?: boolean;
  onSelect: (city: MoroccanCity) => void;
}

export function CityCard({
  city,
  selected,
  locale,
  showRegion = false,
  onSelect,
}: CityCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const displayName = locale === "darija" ? city.nameDarija : city.name;

  return (
    <BeamSurface active={selected} rounded="2xl" className="group">
      <motion.button
        type="button"
        onClick={() => onSelect(city)}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
        aria-pressed={selected}
        className={cn(
          "relative flex min-h-[64px] w-full items-center gap-3 rounded-[15px] px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/5 dark:border-white/10 transition-transform duration-150 group-hover:scale-[1.04]"
          style={{
            background: `linear-gradient(135deg, ${city.accentColor}24 0%, ${city.accentColor}48 100%)`,
          }}
        >
          <MapPin
            className="h-4.5 w-4.5"
            style={{ color: city.accentColor }}
            strokeWidth={2.2}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold text-foreground">
            {displayName}
          </p>
          {showRegion && (
            <p className="truncate text-[12px] text-muted">{city.region}</p>
          )}
        </div>

        {selected && (
          <motion.span
            initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shadow-sm"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </motion.span>
        )}
      </motion.button>
    </BeamSurface>
  );
}
