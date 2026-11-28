export interface MoroccanCity {
  id: string;
  name: string;
  nameDarija: string;
  aliases?: string[];
  region: string;
  countryCode: "MA";
  center: [number, number]; // [longitude, latitude]
  accentColor: string;
  featured: boolean;
}

export const MOROCCAN_CITIES: MoroccanCity[] = [
  {
    id: "tanger",
    name: "Tanger",
    nameDarija: "طنجة",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-5.813, 35.767],
    accentColor: "#1265D8",
    featured: true,
  },
  {
    id: "rabat",
    name: "Rabat",
    nameDarija: "الرباط",
    region: "Rabat-Salé-Kénitra",
    countryCode: "MA",
    center: [-6.8498, 34.0209],
    accentColor: "#C27D38",
    featured: true,
  },
  {
    id: "casablanca",
    name: "Casablanca",
    nameDarija: "الدار البيضاء",
    region: "Casablanca-Settat",
    countryCode: "MA",
    center: [-7.5898, 33.5731],
    accentColor: "#2E6F95",
    featured: true,
  },
  {
    id: "marrakech",
    name: "Marrakech",
    nameDarija: "مراكش",
    region: "Marrakech-Safi",
    countryCode: "MA",
    center: [-7.9811, 31.6295],
    accentColor: "#C45B3B",
    featured: true,
  },
  {
    id: "agadir",
    name: "Agadir",
    nameDarija: "أكادير",
    region: "Souss-Massa",
    countryCode: "MA",
    center: [-9.5981, 30.4278],
    accentColor: "#1B85B8",
    featured: true,
  },
  {
    id: "fes",
    name: "Fès",
    nameDarija: "فاس",
    region: "Fès-Meknès",
    countryCode: "MA",
    center: [-5.0078, 34.0181],
    accentColor: "#B08439",
    featured: true,
  },
  {
    id: "chefchaouen",
    name: "Chefchaouen",
    nameDarija: "شفشاون",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-5.2636, 35.1688],
    accentColor: "#2563EB",
    featured: false,
  },
  {
    id: "essaouira",
    name: "Essaouira",
    nameDarija: "الصويرة",
    region: "Marrakech-Safi",
    countryCode: "MA",
    center: [-9.7595, 31.5085],
    accentColor: "#0284C7",
    featured: false,
  },
  {
    id: "tetouan",
    name: "Tétouan",
    nameDarija: "تطوان",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-5.3684, 35.5889],
    accentColor: "#3B82F6",
    featured: false,
  },
  {
    id: "meknes",
    name: "Meknès",
    nameDarija: "مكناس",
    region: "Fès-Meknès",
    countryCode: "MA",
    center: [-5.5473, 33.8935],
    accentColor: "#92400E",
    featured: false,
  },
  {
    id: "ouarzazate",
    name: "Ouarzazate",
    nameDarija: "ورزازات",
    region: "Drâa-Tafilalet",
    countryCode: "MA",
    center: [-6.8934, 30.9189],
    accentColor: "#B45309",
    featured: false,
  },
  {
    id: "el-jadida",
    name: "El Jadida",
    nameDarija: "الجديدة",
    region: "Casablanca-Settat",
    countryCode: "MA",
    center: [-8.5007, 33.2316],
    accentColor: "#0369A1",
    featured: false,
  },
  {
    id: "oujda",
    name: "Oujda",
    nameDarija: "وجدة",
    region: "Oriental",
    countryCode: "MA",
    center: [-1.9086, 34.6814],
    accentColor: "#D97706",
    featured: false,
  },
  {
    id: "dakhla",
    name: "Dakhla",
    nameDarija: "الداخلة",
    region: "Dakhla-Oued Ed-Dahab",
    countryCode: "MA",
    center: [-15.9329, 23.6848],
    accentColor: "#0891B2",
    featured: false,
  },
  {
    id: "ifrane",
    name: "Ifrane",
    nameDarija: "إفران",
    region: "Fès-Meknès",
    countryCode: "MA",
    center: [-5.1109, 33.5228],
    accentColor: "#15803D",
    featured: false,
  },
  {
    id: "assilah",
    name: "Assilah",
    nameDarija: "أصيلة",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-6.0348, 35.4652],
    accentColor: "#0EA5E9",
    featured: false,
  },
  {
    id: "kenitra",
    name: "Kénitra",
    nameDarija: "القنيطرة",
    region: "Rabat-Salé-Kénitra",
    countryCode: "MA",
    center: [-6.5802, 34.261],
    accentColor: "#0D9488",
    featured: false,
  },
  {
    id: "mohammedia",
    name: "Mohammedia",
    nameDarija: "المحمدية",
    region: "Casablanca-Settat",
    countryCode: "MA",
    center: [-7.3829, 33.6861],
    accentColor: "#0E7490",
    featured: false,
  },
  {
    id: "nador",
    name: "Nador",
    nameDarija: "الناظور",
    region: "Oriental",
    countryCode: "MA",
    center: [-2.9277, 35.1681],
    accentColor: "#0F766E",
    featured: false,
  },
  {
    id: "al-hoceima",
    name: "Al Hoceïma",
    nameDarija: "الحسيمة",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-3.9372, 35.2517],
    accentColor: "#1D4ED8",
    featured: false,
  },
  {
    id: "safi",
    name: "Safi",
    nameDarija: "آسفي",
    region: "Marrakech-Safi",
    countryCode: "MA",
    center: [-9.2372, 32.2994],
    accentColor: "#1E40AF",
    featured: false,
  },
  {
    id: "beni-mellal",
    name: "Béni Mellal",
    nameDarija: "بني ملال",
    region: "Béni Mellal-Khénifra",
    countryCode: "MA",
    center: [-6.3498, 32.3373],
    accentColor: "#16A34A",
    featured: false,
  },
  {
    id: "taroudant",
    name: "Taroudant",
    nameDarija: "تارودانت",
    region: "Souss-Massa",
    countryCode: "MA",
    center: [-8.8769, 30.4703],
    accentColor: "#C2593F",
    featured: false,
  },
  {
    id: "merzouga",
    name: "Merzouga",
    nameDarija: "مرزوكة",
    region: "Drâa-Tafilalet",
    countryCode: "MA",
    center: [-4.0134, 31.0802],
    accentColor: "#EA580C",
    featured: false,
  },
  {
    id: "zagora",
    name: "Zagora",
    nameDarija: "زاكورة",
    region: "Drâa-Tafilalet",
    countryCode: "MA",
    center: [-5.8381, 30.3324],
    accentColor: "#A16207",
    featured: false,
  },
  {
    id: "taghazout",
    name: "Taghazout",
    nameDarija: "تغازوت",
    region: "Souss-Massa",
    countryCode: "MA",
    center: [-9.7112, 30.5453],
    accentColor: "#06B6D4",
    featured: false,
  },
  {
    id: "martil",
    name: "Martil",
    nameDarija: "مرتيل",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-5.2753, 35.6166],
    accentColor: "#38BDF8",
    featured: false,
  },
  {
    id: "mdiq",
    name: "M'diq",
    nameDarija: "المضيق",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-5.3253, 35.6858],
    accentColor: "#2563EB",
    featured: false,
  },
  {
    id: "larache",
    name: "Larache",
    nameDarija: "العرائش",
    region: "Tanger-Tétouan-Al Hoceïma",
    countryCode: "MA",
    center: [-6.1557, 35.1932],
    accentColor: "#0369A1",
    featured: false,
  },
  {
    id: "settat",
    name: "Settat",
    nameDarija: "سطات",
    region: "Casablanca-Settat",
    countryCode: "MA",
    center: [-7.6166, 33.001],
    accentColor: "#65A30D",
    featured: false,
  },
  {
    id: "errachidia",
    name: "Errachidia",
    nameDarija: "الرشيدية",
    region: "Drâa-Tafilalet",
    countryCode: "MA",
    center: [-4.4288, 31.9314],
    accentColor: "#B91C1C",
    featured: false,
  },
  {
    id: "laayoune",
    name: "Laâyoune",
    nameDarija: "العيون",
    region: "Laâyoune-Sakia El Hamra",
    countryCode: "MA",
    center: [-13.2033, 27.1536],
    accentColor: "#CA8A04",
    featured: false,
  },
];

function normalizeCityLookup(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Resolves a Moroccan city's [longitude, latitude] center from explicit coordinates or known catalog entries.
 */
export function resolveMoroccanCityCenter(
  city: { id?: string; name: string; center?: [number, number] },
  fallback: [number, number] = [-5.813, 35.767]
): [number, number] {
  if (
    Array.isArray(city.center) &&
    city.center.length === 2 &&
    Number.isFinite(city.center[0]) &&
    Number.isFinite(city.center[1])
  ) {
    return [city.center[0], city.center[1]];
  }
  const targetId = city.id?.toLowerCase();
  const targetName = normalizeCityLookup(city.name);
  const matched = MOROCCAN_CITIES.find((entry) => {
    if (targetId && entry.id.toLowerCase() === targetId) return true;
    if (normalizeCityLookup(entry.name) === targetName) return true;
    if (normalizeCityLookup(entry.nameDarija) === targetName) return true;
    return (entry.aliases ?? []).some(
      (alias) => normalizeCityLookup(alias) === targetName
    );
  });
  return matched ? matched.center : fallback;
}
