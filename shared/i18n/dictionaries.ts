export type Locale = "fr" | "darija";

export interface Dictionary {
  dir: "ltr" | "rtl";
  brand: {
    name: string;
    prefix: string;
    highlight: string;
    tagline: string;
  };
  welcome: {
    title: string;
    subtitle: string;
    cta: string;
    resumeCta: string;
    replaceConfirm: string;
  };
  cityStep: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    searchPlaceholder: string;
    emptySearch: string;
  };
  participantsStep: {
    aiHint: (cityName: string) => string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    groups: {
      solo: string;
      couple: string;
      friends: string;
      family: string;
    };
    peopleCountLabel: string;
  };
  scheduleStep: {
    aiHint: (cityName: string, people: number) => string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    days: {
      today: string;
      tomorrow: string;
      weekend: string;
    };
    slots: {
      morning: string;
      afternoon: string;
      evening: string;
    };
    durations: {
      h2: string;
      h4: string;
      halfDay: string;
      fullDay: string;
    };
    resolvedLabel: string;
    pastSlotHint: string;
  };
  budgetStep: {
    aiHint: (cityName: string) => string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    perPersonSuffix: string;
    presets: {
      eco: string;
      balanced: string;
      comfort: string;
    };
    totalSummary: (people: number, totalMad: number) => string;
    estimateNote: string;
  };
  common: {
    back: string;
    next: string;
    cancel: string;
    retry: string;
    reset: string;
    loading: string;
    unknown: string;
    toggleTheme: string;
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  fr: {
    dir: "ltr",
    brand: {
      name: "fin nmchiw?",
      prefix: "fin",
      highlight: "nmchiw?",
      tagline: "Moins de recherche. Plus de moments à vivre.",
    },
    welcome: {
      title: "On va où aujourd'hui ?",
      subtitle:
        "Découvrez de nouveaux endroits et créez une sortie qui vous ressemble.",
      cta: "Organiser ma sortie",
      resumeCta: "Reprendre ma sortie",
      replaceConfirm:
        "Une sortie est déjà enregistrée. Voulez-vous en créer une nouvelle ?",
    },
    cityStep: {
      titlePrefix: "Où souhaitez-vous",
      titleHighlight: "sortir ?",
      subtitle: "Choisissez la ville que vous souhaitez explorer.",
      searchPlaceholder: "Rechercher une ville...",
      emptySearch: "Aucune ville marocaine trouvée pour cette recherche.",
    },
    participantsStep: {
      aiHint: (city) =>
        `Très bon choix pour ${city}. Précisez votre groupe pour adapter les lieux.`,
      titlePrefix: "Avec qui",
      titleHighlight: "sortez-vous ?",
      subtitle: "Aidez-nous à adapter votre sortie à votre groupe.",
      groups: {
        solo: "En solo",
        couple: "En couple",
        friends: "Entre amis",
        family: "En famille",
      },
      peopleCountLabel: "Nombre de personnes",
    },
    scheduleStep: {
      aiHint: (city, people) =>
        `Parfait pour ${people} ${people > 1 ? "personnes" : "personne"} à ${city}. Choisissez le créneau idéal.`,
      titlePrefix: "Quand souhaitez-vous",
      titleHighlight: "sortir ?",
      subtitle: "Choisissez le moment et la durée de votre sortie.",
      days: {
        today: "Aujourd'hui",
        tomorrow: "Demain",
        weekend: "Ce week-end",
      },
      slots: {
        morning: "Matin",
        afternoon: "Après-midi",
        evening: "Soirée",
      },
      durations: {
        h2: "2 heures",
        h4: "4 heures",
        halfDay: "Demi-journée",
        fullDay: "Toute la journée",
      },
      resolvedLabel: "Créneau retenu (Casablanca)",
      pastSlotHint: "Ce créneau est déjà passé aujourd'hui.",
    },
    budgetStep: {
      aiHint: (city) =>
        `Dernier détail avant vos envies : quel budget prévoir à ${city} ?`,
      titlePrefix: "Quel est votre",
      titleHighlight: "budget ?",
      subtitle: "Définissez un budget estimé par personne.",
      perPersonSuffix: "/ pers.",
      presets: {
        eco: "Économique",
        balanced: "Équilibré",
        comfort: "Confort",
      },
      totalSummary: (people, total) =>
        `${people} ${people > 1 ? "personnes" : "personne"} · Budget total estimé : ${total} DH`,
      estimateNote:
        "Estimations indicatives calculées localement, hors dépenses imprévues.",
    },
    common: {
      back: "Retour",
      next: "Continuer",
      cancel: "Annuler",
      retry: "Réessayer",
      reset: "Nouvelle sortie",
      loading: "Chargement...",
      unknown: "Non précisé",
      toggleTheme: "Changer le thème",
    },
  },
  darija: {
    dir: "rtl",
    brand: {
      name: "fin nmchiw?",
      prefix: "fin",
      highlight: "nmchiw?",
      tagline: "بلا ما تقلب بزاف، خرجتك واجدة.",
    },
    welcome: {
      title: "فين نمشيو اليوم؟",
      subtitle: "كتاشف بلايص زوينين وصاوب خريجة على حساب ذوقك ووقتك.",
      cta: "نظم خرجتي",
      resumeCta: "نكمل خرجتي",
      replaceConfirm: "عندك خريجة ديجا مسجلة. واش بغيتي تبدا وحدة جديدة؟",
    },
    cityStep: {
      titlePrefix: "فين بغيتي",
      titleHighlight: "تخرج؟",
      subtitle: "ختار المدينة اللي بغيتي تكتاشف.",
      searchPlaceholder: "قلب على مدينة...",
      emptySearch: "ما لقيناش هاد المدينة، جرب سمية أخرى في المغرب.",
    },
    participantsStep: {
      aiHint: (city) =>
        `اختيار زوين في ${city}. قول ليا شحال بيكم باش نقادو البلايص على حسابكم.`,
      titlePrefix: "مع من",
      titleHighlight: "خارج اليوم؟",
      subtitle: "عاونا نقادو الخرجة على حساب شحال بيكم.",
      groups: {
        solo: "بوحدي",
        couple: "أنا وشريكي",
        friends: "مع الصحاب",
        family: "مع العائلة",
      },
      peopleCountLabel: "عدد الأشخاص",
    },
    scheduleStep: {
      aiHint: (city, people) =>
        `مزيان لـ ${people} في ${city}. دابا ختار الوقت والمدة اللي تناسبكم.`,
      titlePrefix: "إيمتا بغيتي",
      titleHighlight: "تخرج؟",
      subtitle: "ختار النهار، الوقيتة والمدة ديال الخرجة.",
      days: {
        today: "اليوم",
        tomorrow: "غدا",
        weekend: "هاد الويكاند",
      },
      slots: {
        morning: "الصباح",
        afternoon: "العشية",
        evening: "الليل",
      },
      durations: {
        h2: "ساعتين",
        h4: "4 سوايع",
        halfDay: "نص نهار",
        fullDay: "نهار كامل",
      },
      resolvedLabel: "الوقت المختار (توقيت المغرب)",
      pastSlotHint: "هاد الوقيتة فاتت اليوم.",
    },
    budgetStep: {
      aiHint: (city) =>
        `بقات خطوة وحدة قبل الأنشطة: شحال بغيتي تصرف في ${city}؟`,
      titlePrefix: "شحال",
      titleHighlight: "الميزانية ديالك؟",
      subtitle: "حدد شحال تقريباً لكل واحد.",
      perPersonSuffix: "/ للواحد",
      presets: {
        eco: "اقتصادي",
        balanced: "متوسط",
        comfort: "مرتاح",
      },
      totalSummary: (people, total) =>
        `${people} أشخاص · الميزانية الكاملة التقريبية: ${total} درهم`,
      estimateNote: "تقديرات تقريبية محسوبة أوتوماتيكياً.",
    },
    common: {
      back: "رجوع",
      next: "كمل",
      cancel: "إلغاء",
      retry: "عاود جرب",
      reset: "خرجة جديدة",
      loading: "كيتحمل...",
      unknown: "ما معروفش",
      toggleTheme: "بدل المود",
    },
  },
};
