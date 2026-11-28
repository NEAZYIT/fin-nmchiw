"use client";

import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { MoroccanCity } from "@/shared/config/cities";
import { normalizeCityName } from "@/shared/config/city-search";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Button, Input } from "@/shared/ui";
import { OpenUIHeading } from "@/shared/ui/openui";
import { CityCard } from "./CityCard";

interface CityPage {
  cities: MoroccanCity[];
  exact: boolean;
  nextCursor: number | null;
}

export function CitySelector() {
  const locale = useOutingStore((s) => s.locale);
  const selected = useOutingStore((s) => s.draft.city);
  const setCity = useOutingStore((s) => s.setCity);
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState({ query: "", cursor: 0, attempt: 0 });
  const [result, setResult] = useState<(CityPage & { query: string }) | null>(null);
  const [finished, setFinished] = useState<typeof request | null>(null);
  const [error, setError] = useState(false);
  const normalized = normalizeCityName(query);
  const rtl = locale === "darija";
  const dict = dictionaries[locale];
  const loading = request !== finished || request.query !== normalized;
  const current = result?.query === normalized ? result : null;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setRequest((prev) => prev.query === normalized ? prev : { query: normalized, cursor: 0, attempt: 0 });
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [normalized]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: request.query, cursor: String(request.cursor) });
    fetch(`/api/cities?${params}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("City search");
        return response.json() as Promise<CityPage>;
      })
      .then((page) => {
        if (controller.signal.aborted) return;
        setResult((previous) => ({
          ...page,
          query: request.query,
          cities: request.cursor && previous?.query === request.query ? [...previous.cities, ...page.cities] : page.cities,
        }));
        setError(false);
        setFinished(request);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError(true);
        setFinished(request);
      });
    return () => controller.abort();
  }, [request]);

  const select = (city: {
    id: string;
    name: string;
    countryCode: "MA";
    center?: [number, number];
  }) =>
    setCity(
      selected?.id === city.id
        ? null
        : {
            id: city.id,
            name: city.name,
            countryCode: "MA",
            center: city.center,
          }
    );

  const custom =
    !loading && !error && normalized.length >= 2 && !current?.exact
      ? {
          id: `custom-${normalized.replaceAll(" ", "-")}`,
          name: query.trim(),
          countryCode: "MA" as const,
        }
      : !normalized && selected?.id.startsWith("custom-")
        ? selected
        : null;

  return (
    <div className="space-y-5 @container">
      <OpenUIHeading prefix={dict.cityStep.titlePrefix} highlight={dict.cityStep.titleHighlight} subtitle={dict.cityStep.subtitle} />
      <BeamSurface rounded="full">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input type="search" dir="auto" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder={dict.cityStep.searchPlaceholder} aria-label={dict.cityStep.searchPlaceholder}
            className="h-13 border-0 bg-transparent ps-11 pe-4 text-base focus-visible:ring-0" />
        </div>
      </BeamSurface>
      <div aria-busy={loading} className="space-y-3">
        <div role="status" className="text-sm text-muted empty:hidden">
          {loading ? (rtl ? "كنقلبو على المدن…" : "Recherche des villes…")
            : error ? (rtl ? "ما قدرناش نقلبو على المدن." : "La recherche est momentanément indisponible.")
            : current?.cities.length === 0 ? (rtl ? "ما لقينا حتى مدينة. تقدر تزيد الاسم ديالها." : "Aucune ville trouvée. Vous pouvez ajouter son nom.")
            : null}
        </div>
        <div className="grid grid-cols-1 gap-3 @min-[28rem]:grid-cols-2 @min-[44rem]:grid-cols-3">
          {current?.cities.map((city) => (
            <CityCard key={city.id} city={city} selected={selected?.id === city.id} locale={locale} onSelect={select} />
          ))}
        </div>
        {custom && (
          <Button variant="outline" aria-pressed={selected?.id === custom.id}
            className="h-auto min-h-11 max-w-full whitespace-normal text-start" onClick={() => select(custom)}>
            <Plus className="size-4 shrink-0" />
            <span className="break-words">{rtl ? "استعمل" : "Utiliser"} « {custom.name} »</span>
          </Button>
        )}
        {!loading && (error || current?.nextCursor != null) && (
          <Button variant="ghost" onClick={() => setRequest((prev) => ({
            query: normalized,
            cursor: error ? prev.cursor : current?.nextCursor ?? 0,
            attempt: prev.attempt + 1,
          }))}>
            {error ? (rtl ? "عاود جرّب" : "Réessayer") : (rtl ? "شوف مدن أخرى" : "Voir plus")}
          </Button>
        )}
      </div>
    </div>
  );
}
