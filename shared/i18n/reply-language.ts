import type { ReplyLanguage } from "@/entities/outing";
import type { Locale } from "./dictionaries";

export interface ReplyLanguageStrings {
  dir: "ltr" | "rtl";
  free: string;
  unconfirmed: string;
  perPersonSuffix: string;
  groupSuffix: string;
  peopleUnit: string;
  withinBudget: string;
  overBudget: string;
  transportUnconfirmed: string;
  transportIncluded: string;
  walkingMode: string;
  drivingMode: string;
  routeUnavailable: string;
  walkToNext: (minutes: number) => string;
  driveToNext: (minutes: number) => string;
  hoursLabel: string;
  sourcesLabel: string;
  seeMoreLabel: string;
  seeLessLabel: string;
  viewAllHintLabel: string;
  summaryTitle: (city: string) => string;
  routeSummaryTitle: string;
  photosTitle: string;
}

const STRINGS: Record<ReplyLanguage, ReplyLanguageStrings> = {
  fr: {
    dir: "ltr",
    free: "Gratuit",
    unconfirmed: "Non confirmée",
    perPersonSuffix: "DH / pers.",
    groupSuffix: "DH",
    peopleUnit: "pers.",
    withinBudget: "Dans le budget",
    overBudget: "Au-dessus du budget",
    transportUnconfirmed: "Transport non confirmé",
    transportIncluded: "Transport inclus",
    walkingMode: "À pied",
    drivingMode: "En voiture / taxi",
    routeUnavailable: "Trajet non vérifié",
    walkToNext: (m) => `${m} min à pied`,
    driveToNext: (m) => `${m} min en trajet`,
    hoursLabel: "Horaires",
    sourcesLabel: "Sources",
    seeMoreLabel: "Voir plus",
    seeLessLabel: "Voir moins",
    viewAllHintLabel: "Cliquer pour tout voir",
    summaryTitle: (city) => `Aperçu à ${city}`,
    routeSummaryTitle: "Trajet",
    photosTitle: "Photos du parcours",
  },
  en: {
    dir: "ltr",
    free: "Free",
    unconfirmed: "Unconfirmed",
    perPersonSuffix: "MAD / person",
    groupSuffix: "MAD",
    peopleUnit: "people",
    withinBudget: "Within budget",
    overBudget: "Over budget",
    transportUnconfirmed: "Transport unconfirmed",
    transportIncluded: "Transport included",
    walkingMode: "Walking",
    drivingMode: "By car / taxi",
    routeUnavailable: "Route unverified",
    walkToNext: (m) => `${m} min walk`,
    driveToNext: (m) => `${m} min ride`,
    hoursLabel: "Hours",
    sourcesLabel: "Sources",
    seeMoreLabel: "Show more",
    seeLessLabel: "Show less",
    viewAllHintLabel: "Click to view all",
    summaryTitle: (city) => `Outing in ${city}`,
    routeSummaryTitle: "Route",
    photosTitle: "Trip photos",
  },
  darija_arabic: {
    dir: "rtl",
    free: "فابور",
    unconfirmed: "غير مؤكدة",
    perPersonSuffix: "درهم / للواحد",
    groupSuffix: "درهم",
    peopleUnit: "أشخاص",
    withinBudget: "في الميزانية",
    overBudget: "فوق الميزانية",
    transportUnconfirmed: "التنقل غير مؤكد",
    transportIncluded: "التنقل محسوب",
    walkingMode: "على الرجلين",
    drivingMode: "بالطوموبيل / طاكسي",
    routeUnavailable: "المسار غير مؤكد",
    walkToNext: (m) => `${m} د مشي`,
    driveToNext: (m) => `${m} د طريق`,
    hoursLabel: "أوقات الفتح",
    sourcesLabel: "المصادر",
    seeMoreLabel: "شوف أكثر",
    seeLessLabel: "أقل",
    viewAllHintLabel: "كليكي باش تشوف الكل",
    summaryTitle: (city) => `ملخص الخرجة في ${city}`,
    routeSummaryTitle: "المسار",
    photosTitle: "تصاور الخرجة",
  },
  darija_latin: {
    dir: "ltr",
    free: "Fabour",
    unconfirmed: "Ghir mouakkada",
    perPersonSuffix: "DH / wa7ed",
    groupSuffix: "DH",
    peopleUnit: "nas",
    withinBudget: "F l-budget",
    overBudget: "Foq l-budget",
    transportUnconfirmed: "Transport ghir mouakkad",
    transportIncluded: "Transport ma7soub",
    walkingMode: "3la rjlik",
    drivingMode: "B tomobil / taxi",
    routeUnavailable: "Triq ghir mouakkad",
    walkToNext: (m) => `${m} min mchi`,
    driveToNext: (m) => `${m} min triq`,
    hoursLabel: "Swaye3",
    sourcesLabel: "Msader",
    seeMoreLabel: "Chouf kter",
    seeLessLabel: "Qell",
    viewAllHintLabel: "Cliki bach tchouf kolchi",
    summaryTitle: (city) => `Khrija f ${city}`,
    routeSummaryTitle: "Triq",
    photosTitle: "Tsawer dyal l-khrija",
  },
  ar: {
    dir: "rtl",
    free: "مجاني",
    unconfirmed: "غير مؤكدة",
    perPersonSuffix: "درهم / للشخص",
    groupSuffix: "درهم",
    peopleUnit: "أشخاص",
    withinBudget: "ضمن الميزانية",
    overBudget: "يتجاوز الميزانية",
    transportUnconfirmed: "تكلفة النقل غير مؤكدة",
    transportIncluded: "شامل النقل",
    walkingMode: "سيراً على الأقدام",
    drivingMode: "بالسيارة / سيارة أجرة",
    routeUnavailable: "المسار غير مؤكد",
    walkToNext: (m) => `${m} د مشياً`,
    driveToNext: (m) => `${m} د بالسيارة`,
    hoursLabel: "ساعات العمل",
    sourcesLabel: "المصادر",
    seeMoreLabel: "عرض المزيد",
    seeLessLabel: "عرض أقل",
    viewAllHintLabel: "انقر لعرض الكل",
    summaryTitle: (city) => `ملخص الخرجة في ${city}`,
    routeSummaryTitle: "المسار",
    photosTitle: "صور الرحلة",
  },
};

export function localeToReplyLanguage(locale: Locale): ReplyLanguage {
  return locale === "darija" ? "darija_arabic" : "fr";
}

export function getReplyStrings(lang?: ReplyLanguage, fallbackLocale: Locale = "fr"): ReplyLanguageStrings {
  return STRINGS[lang ?? localeToReplyLanguage(fallbackLocale)];
}
