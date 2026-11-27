import "server-only";
import records from "./morocco-geonames.json";
import { MOROCCAN_CITIES, type MoroccanCity } from "./cities";
import { normalizeCityName } from "./city-search";

// GeoNames country extracts (MA and EH), CC BY 4.0: https://www.geonames.org/export/
const regions = [
  "", "Tanger-Tétouan-Al Hoceïma", "Oriental", "Fès-Meknès", "Rabat-Salé-Kénitra",
  "Béni Mellal-Khénifra", "Casablanca-Settat", "Marrakech-Safi", "Drâa-Tafilalet",
  "Souss-Massa", "Guelmim-Oued Noun", "Laâyoune-Sakia El Hamra", "Dakhla-Oued Ed-Dahab",
];

const originalNames = new Set(MOROCCAN_CITIES.flatMap((city) =>
  [city.name, city.nameDarija].map(normalizeCityName)
));
const catalog = [
  ...MOROCCAN_CITIES,
  ...(records as [string, string, string[], string, number, number][])
    .filter(([, name, aliases]) => ![name, ...aliases].some((value) => originalNames.has(normalizeCityName(value))))
    .map(([id, name, aliases, region, lng, lat]): MoroccanCity => ({
      id: `gn-${id}`,
      name,
      nameDarija: aliases.find((alias) => /[\u0600-\u06ff]/.test(alias)) ?? name,
      aliases,
      region: regions[Number(region)] || "Maroc",
      center: [lng, lat],
      accentColor: "#337bce",
      countryCode: "MA",
      featured: false,
    })),
];

const citiesById = new Map(catalog.map((city) => [city.id, city]));
const names = catalog.map((city) => ({
  city,
  names: [city.name, city.nameDarija, ...(city.aliases ?? [])].map(normalizeCityName),
}));

export function getCatalogCity(id: string) {
  return citiesById.get(id);
}

export function searchCatalog(query: string, offset: number) {
  const exact: MoroccanCity[] = [];
  const prefix: MoroccanCity[] = [];
  const contains: MoroccanCity[] = [];

  for (const { city, names: aliases } of names) {
    if (!query) contains.push(city);
    else if (aliases.includes(query)) exact.push(city);
    else if (aliases.some((name) => name.startsWith(query))) prefix.push(city);
    else if (aliases.some((name) => name.includes(query))) contains.push(city);
  }

  const matches = [...exact, ...prefix, ...contains];
  const end = offset + 8;
  return {
    cities: matches.slice(offset, end).map(({ aliases: _aliases, ...city }) => {
      void _aliases;
      return city;
    }),
    exact: exact.length > 0,
    nextCursor: end < matches.length ? end : null,
  };
}
