import type { Place, Plan, Preferences, Source, Stop } from "@/entities/outing";
import { MOROCCAN_CITIES } from "@/shared/config/cities";
import type { Locale } from "@/shared/i18n";
import { calculateGroupBudgetCentimes } from "@/shared/lib/money";
import type { OutingDraft } from "@/shared/store";

export interface MockSearchStep {
  id: string;
  label: string;
  query: string;
  brand: string;
  meta: string;
}

export interface MockTaskItem {
  id: string;
  title: string;
  description: string;
}

export function getMockPrepTasks(locale: Locale, cityName: string): MockTaskItem[] {
  if (locale === "darija") {
    return [
      {
        id: "analyze",
        title: "تحليل الاختيارات",
        description: `فهم الذوق ديالك، شحال بيكم والوقت في ${cityName}.`,
      },
      {
        id: "search",
        title: "البحث في الويب على البلايص",
        description: `تقليب على أحسن البلايص والأنشطة في ${cityName}...`,
      },
      {
        id: "hours",
        title: "التحقق من الأوقات",
        description: "تأكيد أوقات الفتح والتوفر ديال كل بلاصة.",
      },
      {
        id: "budget",
        title: "حساب ومقارنة الميزانية",
        description: "تقدير المصاريف واختيار أحسن العروض على قد الميزانية.",
      },
      {
        id: "route",
        title: "ترتيب المسار والبرنامج",
        description: "تنظيم التوقيت والمسافة بين البلايص على الخريطة.",
      },
    ];
  }

  return [
    {
      id: "analyze",
      title: "Analyse des préférences",
      description: `Compréhension de vos envies, du groupe et des contraintes à ${cityName}.`,
    },
    {
      id: "search",
      title: "Recherche web des activités",
      description: `Exploration des meilleures idées et lieux à ${cityName}...`,
    },
    {
      id: "hours",
      title: "Vérification des horaires",
      description: "Confirmation des disponibilités et des heures d'ouverture.",
    },
    {
      id: "budget",
      title: "Comparaison du budget",
      description: "Estimation des prix et sélection des options adaptées.",
    },
    {
      id: "route",
      title: "Construction de l'itinéraire",
      description: "Organisation du déroulé et optimisation du trajet.",
    },
  ];
}

export function getMockSearchSteps(locale: Locale, cityName: string): MockSearchStep[] {
  if (locale === "darija") {
    return [
      {
        id: "q1",
        label: "قهاوي ومطاعم زوينين",
        query: `أحسن قهاوي ومطاعم في ${cityName}`,
        brand: "ousortir.ma",
        meta: "3 نتائج",
      },
      {
        id: "q2",
        label: "أنشطة وبلايص للخروج",
        query: `شنو دير في ${cityName} العشية`,
        brand: "visitmorocco.com",
        meta: "4 نتائج",
      },
      {
        id: "q3",
        label: "بلايص لغروب الشمس",
        query: `أحسن منظر غروب الشمس ${cityName}`,
        brand: "voyagesmaroc.ma",
        meta: "3 نتائج",
      },
    ];
  }

  return [
    {
      id: "q1",
      label: "Meilleurs cafés & tables",
      query: `meilleurs cafés à ${cityName}`,
      brand: "ousortir.ma",
      meta: "3 résultats",
    },
    {
      id: "q2",
      label: "Activités cet après-midi",
      query: `activités à ${cityName} cet après-midi`,
      brand: "visitmorocco.com",
      meta: "4 résultats",
    },
    {
      id: "q3",
      label: "Spots coucher de soleil",
      query: `coucher de soleil ${cityName}`,
      brand: "voyagesmaroc.ma",
      meta: "3 résultats",
    },
  ];
}

export function buildMockPlan(draft: OutingDraft, locale: Locale): Plan {
  const cityInfo =
    MOROCCAN_CITIES.find((c) => c.id === draft.city?.id) ?? MOROCCAN_CITIES[0];
  const cityName = draft.city?.name ?? cityInfo.name;
  const [baseLon, baseLat] = cityInfo.center;
  const nowIso = new Date().toISOString();

  const preferences: Preferences = {
    city: {
      id: draft.city?.id ?? cityInfo.id,
      name: cityName,
      countryCode: "MA",
    },
    group: draft.group,
    people: draft.people,
    date: draft.date || nowIso.slice(0, 10),
    startTime: draft.startTime || "15:00",
    timeZone: "Africa/Casablanca",
    durationMinutes: draft.durationMinutes || 240,
    budgetPerPersonCentimes: draft.budgetPerPersonCentimes || 20000,
    currency: "MAD",
    interests: draft.interests.length > 0 ? draft.interests : ["restaurants", "walks"],
  };

  const sources: Source[] = [
    {
      id: "src-1",
      title: `Les 10 meilleurs cafés avec vue à ${cityName}`,
      url: "https://ousortir.ma/",
      domain: "ousortir.ma",
      retrievedAt: nowIso,
      provider: "tinyfish-mock",
    },
    {
      id: "src-2",
      title: `Que faire à ${cityName} cet après-midi ?`,
      url: "https://www.visitmorocco.com/",
      domain: "visitmorocco.com",
      retrievedAt: nowIso,
      provider: "tinyfish-mock",
    },
    {
      id: "src-3",
      title: `Les plus beaux spots pour le coucher de soleil à ${cityName}`,
      url: "https://www.barcelo.com/",
      domain: "barcelo.com",
      retrievedAt: nowIso,
      provider: "tinyfish-mock",
    },
  ];

  const isDarija = locale === "darija";
  const places: Place[] = [
    {
      id: "place-1",
      name: isDarija ? `غداء تقليدي في ${cityName}` : `Déjeuner face à la médina`,
      category: isDarija ? "مطعم" : "Restaurant",
      address: `Quartier Médina, ${cityName}`,
      latitude: baseLat - 0.008,
      longitude: baseLon - 0.009,
      description: isDarija
        ? `مأكولات مغربية أصيلة في أجواء زوينة ومريحة في قلب ${cityName}.`
        : `Saveurs locales dans un restaurant typique et accueillant de ${cityName}.`,
      reason: isDarija
        ? "مناسب للبداية ديال الخرجة وعلى قد الميزانية."
        : "Idéal pour démarrer la sortie avec un bon rapport qualité-prix.",
      imageUrl: null,
      imageAttribution: null,
      openingHours: "12:00 – 23:00",
      checkedAt: nowIso,
      cost: {
        minCentimes: 8000,
        maxCentimes: 10000,
        basis: "per_person",
        status: "estimated",
        sourceIds: ["src-1"],
      },
      sourceIds: ["src-1"],
    },
    {
      id: "place-2",
      name: isDarija ? `جولة في القصبة ديال ${cityName}` : `Découverte de la Kasbah`,
      category: isDarija ? "ثقافة وتاريخ" : "Site historique",
      address: `Kasbah, ${cityName}`,
      latitude: baseLat + 0.004,
      longitude: baseLon - 0.002,
      description: isDarija
        ? `تتمشى بين الأزقة التاريخية والمنظر البانورامي على البحر في ${cityName}.`
        : `Balade entre ruelles historiques, patrimoine andalou et vues panoramiques.`,
      reason: isDarija
        ? "بلاصة ضرورية تشوفها وفابور."
        : "Étape incontournable et gratuite entre deux pauses.",
      imageUrl: null,
      imageAttribution: null,
      openingHours: "Ouvert toute la journée",
      checkedAt: nowIso,
      cost: {
        minCentimes: 0,
        maxCentimes: 0,
        basis: "per_person",
        status: "verified",
        sourceIds: ["src-2"],
      },
      sourceIds: ["src-2"],
    },
    {
      id: "place-3",
      name: isDarija ? "قهوة ومنظر غروب الشمس" : "Café & coucher de soleil",
      category: isDarija ? "قهوة بإطلالة" : "Café panoramique",
      address: `Corniche / Belvédère, ${cityName}`,
      latitude: baseLat + 0.011,
      longitude: baseLon + 0.01,
      description: isDarija
        ? "كاس أتاي بالنعناع أو قهوة مع أحسن منظر لغروب الشمس."
        : "Une pause café ou thé à la menthe face à un panorama d'exception.",
      reason: isDarija
        ? "أحسن ختمة للخرجة في وقت الغروب."
        : "Parfait pour conclure la sortie au moment du coucher du soleil.",
      imageUrl: null,
      imageAttribution: null,
      openingHours: "08:30 – 22:30",
      checkedAt: nowIso,
      cost: {
        minCentimes: 4000,
        maxCentimes: 6000,
        basis: "per_person",
        status: "estimated",
        sourceIds: ["src-3"],
      },
      sourceIds: ["src-3"],
    },
  ];

  const stops: Stop[] = [
    {
      id: "stop-1",
      placeId: "place-1",
      startsAt: "15:00",
      endsAt: "16:10",
      travelFromPreviousMinutes: 0,
    },
    {
      id: "stop-2",
      placeId: "place-2",
      startsAt: "16:15",
      endsAt: "17:20",
      travelFromPreviousMinutes: 5,
    },
    {
      id: "stop-3",
      placeId: "place-3",
      startsAt: "17:30",
      endsAt: "19:00",
      travelFromPreviousMinutes: 10,
    },
  ];

  const minPerPersonCentimes = 12000;
  const maxPerPersonCentimes = 16000;
  const minGroupCentimes = calculateGroupBudgetCentimes(
    minPerPersonCentimes,
    preferences.people
  );
  const maxGroupCentimes = calculateGroupBudgetCentimes(
    maxPerPersonCentimes,
    preferences.people
  );

  const routeCoordinates: [number, number][] = places.map((p) => [
    p.longitude ?? baseLon,
    p.latitude ?? baseLat,
  ]);

  return {
    id: `plan-${Date.now()}`,
    revision: 1,
    preferences,
    places,
    stops,
    sources,
    transport: [
      {
        minCentimes: 0,
        maxCentimes: 2000,
        basis: "per_person",
        status: "estimated",
        sourceIds: [],
      },
    ],
    budget: {
      minGroupCentimes,
      maxGroupCentimes,
      minPerPersonCentimes,
      maxPerPersonCentimes,
      status:
        maxPerPersonCentimes <= preferences.budgetPerPersonCentimes
          ? "within_estimate"
          : "over_estimate",
    },
    route: {
      status: "verified",
      geometry: {
        type: "LineString",
        coordinates: routeCoordinates,
      },
      distanceMeters: 2450,
      durationSeconds: 900,
    },
    mode: "fixture",
    warnings: [],
    generatedAt: nowIso,
  };
}

/**
 * Deterministic mock live-revision engine for Screen 10 frontend validation.
 * Preserves city/group and atomically returns a new validated Plan revision.
 */
export function reviseMockPlan(
  currentPlan: Plan,
  instruction: string,
  locale: Locale
): { plan: Plan; summary: string } {
  const lower = instruction.toLowerCase();
  const isDarija = locale === "darija";
  const cityName = currentPlan.preferences.city.name;
  const baseLon = currentPlan.places[0]?.longitude ?? -5.813;
  const baseLat = currentPlan.places[0]?.latitude ?? 35.767;

  let nextPlaces = [...currentPlan.places];
  let nextStops = [...currentPlan.stops];
  let nextDuration = currentPlan.preferences.durationMinutes;
  let nextBudgetCap = currentPlan.preferences.budgetPerPersonCentimes;
  let summary = isDarija
    ? `تم تحديث البرنامج في ${cityName} على حساب الطلب ديالك.`
    : `Le programme à ${cityName} a été mis à jour selon votre demande.`;

  const wantsCheaper =
    lower.includes("cher") ||
    lower.includes("100") ||
    lower.includes("budget") ||
    lower.includes("أرخص") ||
    lower.includes("اقتصادي");

  const wantsShorter =
    lower.includes("2 h") ||
    lower.includes("2h") ||
    lower.includes("deux heures") ||
    lower.includes("durée") ||
    lower.includes("ساعتين") ||
    lower.includes("المدة");

  const wantsAdd =
    lower.includes("ajouter") ||
    lower.includes("plus") ||
    lower.includes("زيد") ||
    lower.includes("نشاط");

  if (wantsCheaper) {
    nextBudgetCap = 10000;
    nextPlaces = nextPlaces.map((p, idx) =>
      idx === 0
        ? {
            ...p,
            name: isDarija ? `فطور/غداء شعبي في ${cityName}` : `Pause gourmande locale`,
            cost: {
              ...p.cost,
              minCentimes: 4000,
              maxCentimes: 5500,
            },
          }
        : idx === 2
          ? {
              ...p,
              cost: {
                ...p.cost,
                minCentimes: 2000,
                maxCentimes: 3000,
              },
            }
          : p
    );
    summary = isDarija
      ? `نقصنا المصاريف! البرنامج دابا تحت 100 درهم للواحد في ${cityName}.`
      : `Programme adapté à un budget plus léger (≤ 100 DH / pers.) tout en gardant ${cityName}.`;
  }

  if (wantsShorter && nextPlaces.length > 2) {
    nextDuration = 120;
    nextPlaces = nextPlaces.slice(0, 2);
    nextStops = nextStops.slice(0, 2);
    summary = isDarija
      ? `قلصنا المدة لساعتين مع 2 محطات قراب في ${cityName}.`
      : `Durée ajustée à 2 heures avec un parcours resserré de 2 étapes à ${cityName}.`;
  } else if (wantsAdd && nextPlaces.length < 4) {
    nextDuration = Math.min(480, nextDuration + 60);
    const extraPlace: Place = {
      id: `place-extra-${Date.now()}`,
      name: isDarija ? `جولة في الكورنيش ديال ${cityName}` : `Balade sur la corniche`,
      category: isDarija ? "مشي ومنظر" : "Balade",
      address: `Corniche, ${cityName}`,
      latitude: baseLat + 0.015,
      longitude: baseLon + 0.016,
      description: isDarija
        ? "مشية زوينة على البحر في أجواء هادئة."
        : "Promenade agréable en bord de mer pour prolonger la sortie.",
      reason: isDarija
        ? "إضافة مجانية ومناسبة لختم الخرجة."
        : "Activité gratuite ajoutée pour compléter votre sortie.",
      imageUrl: null,
      imageAttribution: null,
      openingHours: "Ouvert 24h/24",
      checkedAt: new Date().toISOString(),
      cost: {
        minCentimes: 0,
        maxCentimes: 0,
        basis: "per_person",
        status: "verified",
        sourceIds: [],
      },
      sourceIds: [],
    };
    nextPlaces.push(extraPlace);
    nextStops.push({
      id: `stop-extra-${Date.now()}`,
      placeId: extraPlace.id,
      startsAt: "19:10",
      endsAt: "20:00",
      travelFromPreviousMinutes: 10,
    });
    summary = isDarija
      ? `زدنا ليك نشاط جديد مجاني في الكورنيش ديال ${cityName}!`
      : `Une nouvelle étape gratuite sur la corniche a été ajoutée à ${cityName}.`;
  }

  const minPerPersonCentimes = nextPlaces.reduce(
    (sum, p) => sum + (p.cost.minCentimes ?? 0),
    0
  );
  const maxPerPersonCentimes = nextPlaces.reduce(
    (sum, p) => sum + (p.cost.maxCentimes ?? p.cost.minCentimes ?? 0),
    0
  );

  const routeCoordinates: [number, number][] = nextPlaces
    .filter((p) => p.latitude !== null && p.longitude !== null)
    .map((p) => [p.longitude!, p.latitude!]);

  return {
    summary,
    plan: {
      ...currentPlan,
      revision: currentPlan.revision + 1,
      preferences: {
        ...currentPlan.preferences,
        durationMinutes: nextDuration,
        budgetPerPersonCentimes: nextBudgetCap,
      },
      places: nextPlaces,
      stops: nextStops,
      budget: {
        minPerPersonCentimes,
        maxPerPersonCentimes,
        minGroupCentimes: calculateGroupBudgetCentimes(
          minPerPersonCentimes,
          currentPlan.preferences.people
        ),
        maxGroupCentimes: calculateGroupBudgetCentimes(
          maxPerPersonCentimes,
          currentPlan.preferences.people
        ),
        status:
          maxPerPersonCentimes <= nextBudgetCap
            ? "within_estimate"
            : "over_estimate",
      },
      route: {
        ...currentPlan.route,
        geometry:
          routeCoordinates.length >= 2
            ? { type: "LineString", coordinates: routeCoordinates }
            : currentPlan.route.geometry,
      },
      generatedAt: new Date().toISOString(),
    },
  };
}

