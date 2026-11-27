"use client";

import { Check, MapPin, Plus, Search } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { MOROCCAN_CITIES, type MoroccanCity } from "@/shared/config/cities";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Input } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";
import { CityCard } from "./CityCard";

export function CitySelector() {
  const locale = useOutingStore((s) => s.locale);
  const selectedCity = useOutingStore((s) => s.draft.city);
  const setCity = useOutingStore((s) => s.setCity);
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

  const hasExactMatch = useMemo(
    () =>
      MOROCCAN_CITIES.some(
        (c) => c.name.toLowerCase() === normalizedQuery || c.nameDarija === query.trim()
      ),
    [normalizedQuery, query]
  );

  const customCityId = normalizedQuery
    ? `custom-${normalizedQuery.replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-")}`
    : "";

  const isCustomSelected =
    Boolean(selectedCity) &&
    !MOROCCAN_CITIES.some((c) => c.id === selectedCity?.id);

  const handleSelect = (city: MoroccanCity) => {
    if (selectedCity?.id === city.id) {
      setCity(null);
      return;
    }
    setCity({
      id: city.id,
      name: city.name,
      countryCode: city.countryCode,
    });
  };

  const handleSelectCustom = () => {
    const cleanName = query.trim();
    if (!cleanName) return;
    if (selectedCity?.id === customCityId) {
      setCity(null);
      return;
    }
    setCity({
      id: customCityId,
      name: cleanName,
      countryCode: "MA",
    });
  };

  return (
    <div className="space-y-6">
      <OpenUIHeading
        prefix={dict.cityStep.titlePrefix}
        highlight={dict.cityStep.titleHighlight}
        subtitle={dict.cityStep.subtitle}
      />

      <motion.div
        initial={{ opacity: 0, filter: "blur(8px)", x: 16 }}
        animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
        transition={{ duration: 0.34, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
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

      <div className="grid grid-cols-1 gap-3.5 min-[360px]:grid-cols-2 xl:grid-cols-3">
        {visibleCities.map((city, idx) => (
          <motion.div
            key={city.id}
            initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
            transition={{
              duration: 0.3,
              delay: 0.16 + idx * 0.04,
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

        {/* Custom free-form city option */}
        {query.trim().length >= 2 && !hasExactMatch && (
          <motion.div
            initial={{ opacity: 0, filter: "blur(8px)", x: 14 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <BeamSurface active={selectedCity?.id === customCityId} rounded="2xl">
              <button
                type="button"
                onClick={handleSelectCustom}
                className="relative flex min-h-[64px] w-full items-center gap-3 rounded-[15px] px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Plus className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-foreground">
                    {query.trim()}
                  </p>
                  <p className="truncate text-[11px] text-muted">Maroc</p>
                </div>
                {selectedCity?.id === customCityId && (
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            </BeamSurface>
          </motion.div>
        )}

        {/* Show active custom city when search cleared */}
        {!normalizedQuery && isCustomSelected && selectedCity && (
          <BeamSurface active rounded="2xl">
            <button
              type="button"
              onClick={() => setCity(null)}
              className="relative flex min-h-[64px] w-full items-center gap-3 rounded-[15px] px-3 py-2.5 text-left cursor-pointer"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <MapPin className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-foreground">
                  {selectedCity.name}
                </p>
              </div>
              <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            </button>
          </BeamSurface>
        )}
      </div>
    </div>
  );
}
