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
  interestsStep: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    launchCta: string;
    surpriseCta: string;
    options: {
      restaurants: string;
      walks: string;
      sunset: string;
      culture: string;
      nature: string;
      shopping: string;
      activities: string;
    };
  };
  preparingPage: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    taskListTitle: string;
    webSearchTitle: string;
    sourcesTitle: string;
    thinkingLabel: string;
    workingLabel: string;
    thinkingDoneLabel: string;
    thinkingFailedLabel: string;
    seeMoreLabel: string;
    seeLessLabel: string;
    statusDone: string;
    statusRunning: string;
    statusPending: string;
  };
  workspacePage: {
    chatTitle: string;
    itineraryTitlePrefix: string;
    stopsLabel: (count: number) => string;
    suggestionsLabel: string;
    suggestions: {
      cheaper: string;
      addActivity: string;
      changeDuration: string;
    };
    chatPlaceholder: string;
    totalLabel: string;
    freeLabel: string;
    unconfirmedLabel: string;
    latestMessageLabel: string;
    tabs: {
      plan: string;
      map: string;
      chat: string;
    };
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
  debugMode: {
    toggleLabel: string;
    toggleShort: string;
    title: string;
    subtitle: string;
    liveBadge: string;
    demoBadge: string;
    idleBadge: string;
    simulateBtn: string;
    simulatingBtn: string;
    resetDemoBtn: string;
    tabs: {
      pipeline: string;
      timeline: string;
      memory: string;
    };
    pipelineIntro: string;
    status: {
      idle: string;
      running: string;
      done: string;
      failed: string;
    };
    stages: {
      orchestrator: {
        name: string;
        role: string;
        desc: string;
      };
      discovery: {
        name: string;
        role: string;
        desc: string;
      };
      geo: {
        name: string;
        role: string;
        desc: string;
      };
      budget: {
        name: string;
        role: string;
        desc: string;
      };
      planner: {
        name: string;
        role: string;
        desc: string;
      };
      openui: {
        name: string;
        role: string;
        desc: string;
      };
    };
    timelineEmpty: string;
    timelineEmptyHint: string;
    rawJsonToggle: string;
    sourcesFound: (count: number) => string;
    memory: {
      preferencesTitle: string;
      notesTitle: string;
      notesEmpty: string;
      planTitle: string;
      planEmpty: string;
      securityTitle: string;
      securityDesc: string;
      cityLabel: string;
      groupLabel: string;
      budgetLabel: string;
      scheduleLabel: string;
      stopsCount: (count: number) => string;
      routeLabel: string;
      notSet: string;
    };
  };
  howItWorks: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    backToApp: string;
    openXRayDrawer: string;
    schemaTitle: string;
    schemaHint: string;
    inputLabel: string;
    toolsLabel: string;
    outputLabel: string;
    parallelBadge: string;
    deterministicBadge: string;
    securityBadge: string;
    liveLogsTitle: string;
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
      resolvedLabel: "Créneau retenu (Heure du Maroc)",
      pastSlotHint: "Ce créneau est déjà passé aujourd'hui.",
    },
    budgetStep: {
      titlePrefix: "Quel est votre",
      titleHighlight: "budget ?",
      subtitle: "Définissez un budget estimé par personne (0 DH possible pour une sortie gratuite).",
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
    interestsStep: {
      titlePrefix: "Qu'avez-vous envie",
      titleHighlight: "de faire ?",
      subtitle: "Sélectionnez une ou plusieurs envies pour personnaliser votre sortie.",
      launchCta: "Lancer la recherche",
      surpriseCta: "Surprenez-moi",
      options: {
        restaurants: "Restaurants & cafés",
        walks: "Balade & découverte",
        sunset: "Vue & coucher de soleil",
        culture: "Culture",
        nature: "Nature",
        shopping: "Shopping",
        activities: "Activités",
      },
    },
    preparingPage: {
      titlePrefix: "Nous préparons votre",
      titleHighlight: "sortie",
      subtitle: "Analyse, recherche web et organisation de votre programme en cours.",
      taskListTitle: "Notre IA organise votre sortie...",
      webSearchTitle: "Recherche web en cours",
      sourcesTitle: "Sources consultées",
      thinkingLabel: "L'agent assemble votre itinéraire...",
      workingLabel: "En cours",
      thinkingDoneLabel: "Réflexion terminée",
      thinkingFailedLabel: "Réflexion interrompue",
      seeMoreLabel: "Voir plus",
      seeLessLabel: "Voir moins",
      statusDone: "Terminé",
      statusRunning: "En cours",
      statusPending: "À venir",
    },
    workspacePage: {
      chatTitle: "Assistant de sortie",
      itineraryTitlePrefix: "Votre sortie à",
      stopsLabel: (count) => `${count} activités`,
      suggestionsLabel: "Suggestions",
      suggestions: {
        cheaper: "Moins cher",
        addActivity: "Ajouter une activité",
        changeDuration: "Changer la durée",
      },
      chatPlaceholder: "Posez une question...",
      totalLabel: "Total",
      freeLabel: "Gratuit",
      unconfirmedLabel: "Non confirmée",
      latestMessageLabel: "Dernier message",
      tabs: {
        plan: "Programme",
        map: "Carte",
        chat: "Chat",
      },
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
    debugMode: {
      toggleLabel: "Voir comment fonctionne l'IA",
      toggleShort: "Comment ça marche",
      title: "Sous le capot de l'IA",
      subtitle:
        "Découvrez en direct comment notre agent réfléchit, cherche sur le web et vérifie chaque détail.",
      liveBadge: "En direct",
      demoBadge: "Démo animée",
      idleBadge: "En attente",
      simulateBtn: "Simuler l'IA (Démo)",
      simulatingBtn: "Simulation en cours...",
      resetDemoBtn: "Réinitialiser",
      tabs: {
        pipeline: "Cerveau IA",
        timeline: "Journal",
        memory: "Mémoire",
      },
      pipelineIntro:
        "Chaque sortie passe par 6 étapes précises : l'IA propose les idées, le web confirme les lieux, et notre code vérifie les prix et trajets.",
      status: {
        idle: "Prêt",
        running: "En action",
        done: "Validé",
        failed: "Erreur",
      },
      stages: {
        orchestrator: {
          name: "1. Compréhension",
          role: "Chef d'orchestre (Gemini)",
          desc: "Analyse votre ville, votre budget, le groupe et l'heure pour choisir la meilleure stratégie.",
        },
        discovery: {
          name: "2. Recherche Web",
          role: "Agent Découverte (TinyFish)",
          desc: "Cherche de vrais cafés, restos et activités ouverts au Maroc avec leurs vrais tarifs.",
        },
        geo: {
          name: "3. Carte & Trajets",
          role: "Agent Géo (OpenRouteService)",
          desc: "Place chaque lieu sur la carte et calcule les vrais temps de marche ou de voiture.",
        },
        budget: {
          name: "4. Calcul Budget",
          role: "Moteur Déterministe (TypeScript)",
          desc: "L'IA ne devine jamais les maths : notre code calcule tout au centime près pour le groupe.",
        },
        planner: {
          name: "5. Vérification & Réparation",
          role: "Agent Qualité (Planner)",
          desc: "Vérifie la cohérence des horaires, évite les doublons et corrige automatiquement les écarts.",
        },
        openui: {
          name: "6. Interface Interactive",
          role: "Rendu OpenUI en streaming",
          desc: "Transforme le plan validé en cartes visuelles, carrousel photo et boutons d'action.",
        },
      },
      timelineEmpty: "Aucune exécution récente enregistrée.",
      timelineEmptyHint:
        "Lancez une sortie, envoyez un message dans le chat ou cliquez sur « Simuler l'IA » ci-dessus pour voir chaque étape s'animer.",
      rawJsonToggle: "Voir les données brutes (JSON)",
      sourcesFound: (count) => `${count} source${count > 1 ? "s" : ""} web trouvée${count > 1 ? "s" : ""}`,
      memory: {
        preferencesTitle: "Ce que vous avez demandé",
        notesTitle: "Mémoire de conversation",
        notesEmpty: "Aucune note mémorisée pour le moment. Discutez avec l'IA pour qu'elle retienne vos goûts.",
        planTitle: "État du programme actuel",
        planEmpty: "Aucun programme généré pour l'instant.",
        securityTitle: "Sécurité & Confidentialité",
        securityDesc:
          "Les clés API restent strictement sur le serveur. Vos préférences et votre sortie sont sauvegardées uniquement dans votre navigateur.",
        cityLabel: "Ville",
        groupLabel: "Groupe",
        budgetLabel: "Budget / pers.",
        scheduleLabel: "Créneau",
        stopsCount: (count) => `${count} étape${count > 1 ? "s" : ""}`,
        routeLabel: "Trajet",
        notSet: "Non défini",
      },
    },
    howItWorks: {
      badge: "Architecture Multi-Agents",
      titlePrefix: "Comment travaille",
      titleHighlight: "l'agent IA ?",
      subtitle:
        "Visualisez en temps réel comment l'orchestrateur coordonne la recherche web, la géolocalisation, le calcul déterministe du budget et la vérification qualité.",
      backToApp: "Retour à l'app",
      openXRayDrawer: "Ouvrir le panneau X-Ray",
      schemaTitle: "Schéma d'orchestration & sous-agents",
      schemaHint: "Survolez n'importe quelle étape pour découvrir son rôle, ses outils et son fonctionnement.",
      inputLabel: "Entrée reçue",
      toolsLabel: "Outils & Moteurs",
      outputLabel: "Sortie produite",
      parallelBadge: "Sous-agents & Moteurs spécialisés",
      deterministicBadge: "100% Déterministe",
      securityBadge: "Serveur uniquement",
      liveLogsTitle: "Journal d'exécution & Mémoire",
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
    interestsStep: {
      titlePrefix: "شنو بغيتي",
      titleHighlight: "دير اليوم؟",
      subtitle: "ختار حاجة ولا بزاف باش نقادو ليك خرجة على ذوقك.",
      launchCta: "بدا البحث",
      surpriseCta: "فاجئني",
      options: {
        restaurants: "مطاعم وقهاوي",
        walks: "تسارية واكتشاف",
        sunset: "منظر وغروب الشمس",
        culture: "ثقافة وتاريخ",
        nature: "طبيعة",
        shopping: "شوبينغ",
        activities: "أنشطة",
      },
    },
    preparingPage: {
      titlePrefix: "كنوجدو ليك",
      titleHighlight: "الخرجة ديالك",
      subtitle: "كنقلبو في الويب وكنرتبو ليك أحسن برنامج.",
      taskListTitle: "الذكاء الاصطناعي كينظم خرجتك...",
      webSearchTitle: "البحث في الويب خدام",
      sourcesTitle: "المصادر اللي تراجعو",
      thinkingLabel: "الوكيل كيجمع ليك المسار...",
      workingLabel: "خدام",
      thinkingDoneLabel: "سالينا التفكير",
      thinkingFailedLabel: "توقف التخطيط",
      seeMoreLabel: "شوف أكثر",
      seeLessLabel: "أقل",
      statusDone: "كمل",
      statusRunning: "خدام",
      statusPending: "جاي",
    },
    workspacePage: {
      chatTitle: "المساعد ديالك",
      itineraryTitlePrefix: "خرجتك في",
      stopsLabel: (count) => `${count} محطات`,
      suggestionsLabel: "اقتراحات",
      suggestions: {
        cheaper: "أرخص شوية",
        addActivity: "زيد نشاط آخر",
        changeDuration: "بدل المدة",
      },
      chatPlaceholder: "سولني ولا بدل شي حاجة...",
      totalLabel: "المجموع",
      freeLabel: "فابور",
      unconfirmedLabel: "غير مؤكدة",
      latestMessageLabel: "آخر رسالة",
      tabs: {
        plan: "البرنامج",
        map: "الخريطة",
        chat: "الدردشة",
      },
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
    debugMode: {
      toggleLabel: "شوف كيفاش خدام الذكاء الاصطناعي (X-Ray)",
      toggleShort: "كيفاش خدام",
      title: "من الداخل: كيفاش خدام الوكيل",
      subtitle:
        "تفرج مباشرة كيفاش الذكاء الاصطناعي كيفهم طلبك، كيقلب في الويب وكيحسب الميزانية.",
      liveBadge: "مباشر",
      demoBadge: "عرض تجريبي",
      idleBadge: "واجد",
      simulateBtn: "جرب عرض حي (Demo)",
      simulatingBtn: "العرض خدام...",
      resetDemoBtn: "عاود من الأول",
      tabs: {
        pipeline: "عقل الوكيل",
        timeline: "الخطوات",
        memory: "الذاكرة",
      },
      pipelineIntro:
        "كل خرجة كتدوز من 6 مراحل واضحة: الذكاء الاصطناعي كيقترح، الويب كيأكد البلايص، والكود ديالنا كيحسب الفلوس والطريق بالضبط.",
      status: {
        idle: "واجد",
        running: "خدام دابا",
        done: "تأكد",
        failed: "مشكل",
      },
      stages: {
        orchestrator: {
          name: "1. فهم الطلب",
          role: "المايسترو (Gemini)",
          desc: "كيفهم المدينة، الميزانية، شحال بيكم والوقت باش يختار أحسن خطة.",
        },
        discovery: {
          name: "2. البحث في الويب",
          role: "باحث البلايص (TinyFish)",
          desc: "كيقلب على قهاوي ومطاعم وأنشطة حقيقية في المغرب بالأثمنة وأوقات العمل.",
        },
        geo: {
          name: "3. الخريطة والطريق",
          role: "خبير الخرائط (OpenRouteService)",
          desc: "كيحط كل بلاصة في الخريطة وكيحسب شحال ديال الوقت على الرجلين ولا بالطموبيل.",
        },
        budget: {
          name: "4. حساب الميزانية",
          role: "محرك الحساب (TypeScript)",
          desc: "الذكاء الاصطناعي ما كيخمنش الحساب: الكود كيحسب كل درهم وسنتيم بدقة.",
        },
        planner: {
          name: "5. المراجعة والتصحيح",
          role: "مراقب الجودة (Planner)",
          desc: "كيراقب الأوقات باش ما يكونش تعارض وكيصحح البرنامج أوتوماتيكياً.",
        },
        openui: {
          name: "6. واجهة تفاعلية",
          role: "عرض OpenUI مباشر",
          desc: "كيحول البرنامج لبطاقات زوينة، صور وأزرار تفاعلية قدامك.",
        },
      },
      timelineEmpty: "ما كاين حتى نشاط مسجل دابا.",
      timelineEmptyHint:
        "بدا شي خرجة، سول المساعد في الدردشة ولا برك على « جرب عرض حي » الفوق باش تشوف كيفاش كيتحرك.",
      rawJsonToggle: "شوف البيانات التقنية (JSON)",
      sourcesFound: (count) => `تلقاو ${count} مصادر من الويب`,
      memory: {
        preferencesTitle: "شنو طلبتي",
        notesTitle: "شنو عقل عليه المساعد",
        notesEmpty: "مازال ما تسجلات حتى ملاحظة. هضر مع المساعد باش يعقل على ذوقك.",
        planTitle: "حالة البرنامج الحالي",
        planEmpty: "مازال ما تصاوب حتى برنامج.",
        securityTitle: "الأمان والخصوصية",
        securityDesc:
          "مفاتيح الـ API كيبقاو في السيرفر بوحدو. المعلومات والبرنامج ديالك كيتحفظو غير في المتصفح ديالك.",
        cityLabel: "المدينة",
        groupLabel: "المجموعة",
        budgetLabel: "الميزانية / فرد",
        scheduleLabel: "التوقيت",
        stopsCount: (count) => `${count} محطات`,
        routeLabel: "المسار",
        notSet: "ما محددش",
      },
    },
    howItWorks: {
      badge: "هندسة الوكلاء المتعددين",
      titlePrefix: "كيفاش كيخدم",
      titleHighlight: "الوكيل الذكي؟",
      subtitle:
        "شوف مباشرة كيفاش المايسترو كينسّق بين البحث في الويب، الخرائط، حساب الميزانية الدقيق ومراقبة الجودة.",
      backToApp: "رجوع للتطبيق",
      openXRayDrawer: "فتح لوحة X-Ray",
      schemaTitle: "مخطط التنسيق والوكلاء الفرعيين",
      schemaHint: "حط السهم فوق أي مرحلة باش تشوف الدور ديالها، الأدوات وكيفاش كتخدم.",
      inputLabel: "المعطيات الداخلة",
      toolsLabel: "الأدوات والمحركات",
      outputLabel: "النتيجة الخارجة",
      parallelBadge: "وكلاء فرعيون ومحركات متخصصة",
      deterministicBadge: "حساب دقيق 100%",
      securityBadge: "فالسيرفر بوحدو",
      liveLogsTitle: "سجل التنفيذ والذاكرة",
    },
  },
};
