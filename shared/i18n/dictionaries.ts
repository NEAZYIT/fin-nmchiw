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
    stepLabel: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    searchPlaceholder: string;
    emptySearch: string;
    otherCitiesLabel: string;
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
      stepLabel: "1 / 5",
      titlePrefix: "Où souhaitez-vous",
      titleHighlight: "sortir ?",
      subtitle: "Choisissez la ville que vous souhaitez explorer.",
      searchPlaceholder: "Rechercher une ville...",
      emptySearch: "Aucune ville marocaine trouvée pour cette recherche.",
      otherCitiesLabel: "Autres villes",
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
      stepLabel: "1 / 5",
      titlePrefix: "فين بغيتي",
      titleHighlight: "تخرج؟",
      subtitle: "ختار المدينة اللي بغيتي تكتاشف.",
      searchPlaceholder: "قلب على مدينة...",
      emptySearch: "ما لقيناش هاد المدينة، جرب سمية أخرى في المغرب.",
      otherCitiesLabel: "مدن أخرى",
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
