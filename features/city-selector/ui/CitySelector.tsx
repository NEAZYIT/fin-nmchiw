"use client";

import { Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { MOROCCAN_CITIES, type MoroccanCity } from "@/shared/config/cities";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Input } from "@/shared/ui";
import { CityCard } from "./CityCard";

export function CitySelector() {
  const locale = useOutingStore((s) => s.locale);
  const selectedCity = useOutingStore((s) => s.draft.city);
  const setCity = useOutingStore((s) => s.setCity);
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState("");

  const dict = dictionaries[locale];
  const normalizedQuery = query.trim().toLowerCase();

  const visibleCities = useMemo(() => {
    if (!normalizedQuery) {
      const featured = MOROCCAN_CITIES.filter((c) => c.featured);
      const selectedExtra =
        selectedCity && !featured.some((c) => c.id === selectedCity.id)
          ? MOROCCAN_CITIES.find((c) => c.id === selectedCity.id)
          : undefined;
      return selectedExtra ? [...featured, selectedExtra] : featured;
    }

    return MOROCCAN_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.nameDarija.includes(normalizedQuery) ||
        c.region.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery, selectedCity]);

  const handleSelect = (city: MoroccanCity) => {
    setCity({
      id: city.id,
      name: city.name,
      countryCode: city.countryCode,
    });
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={
          prefersReducedMotion ? false : { opacity: 0, filter: "blur(10px)", y: 10 }
        }
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-2.5"
      >
        <h1 className="text-[36px] leading-[1.06] font-bold tracking-tight text-foreground sm:text-[48px] lg:text-[56px]">
          {dict.cityStep.titlePrefix}{" "}
          <span className="text-accent">{dict.cityStep.titleHighlight}</span>
        </h1>
        <p className="text-[17px] text-muted sm:text-[19px]">
          {dict.cityStep.subtitle}
        </p>
      </motion.div>

      <motion.div
        initial={
          prefersReducedMotion ? false : { opacity: 0, filter: "blur(8px)", y: 10 }
        }
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ duration: 0.38, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
      >
        <BeamSurface rounded="full">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted rtl:left-auto rtl:right-4" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.cityStep.searchPlaceholder}
              aria-label={dict.cityStep.searchPlaceholder}
              className="h-13 border-0 bg-transparent pl-11 pr-4 text-[16px] focus-visible:ring-0 rtl:pl-4 rtl:pr-11"
            />
          </div>
        </BeamSurface>
      </motion.div>

      {visibleCities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-8 text-center text-base text-muted">
          {dict.cityStep.emptySearch}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 min-[360px]:grid-cols-2 sm:grid-cols-3">
          {visibleCities.map((city, idx) => (
            <motion.div
              key={city.id}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, filter: "blur(8px)", y: 10 }
              }
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              transition={{
                duration: 0.34,
                delay: 0.2 + idx * 0.045,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <CityCard
                city={city}
                locale={locale}
                selected={selectedCity?.id === city.id}
                showRegion={Boolean(normalizedQuery)}
                onSelect={handleSelect}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
