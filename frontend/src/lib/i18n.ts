import type {
  AgriNewsCategory,
  AgriNewsTargetRole,
  ConsultationStatus,
  CropStatus,
  LanguagePreference,
  PriceTrendDirection,
  Role,
  SchemeApplicationStatus,
  SchemeCategory,
  SprayVerdict,
  TradeRequestStatus,
  TradeRequestType,
} from "./types";

export interface Dictionary {
  brand: string;
  tagline: string;
  nav: {
    login: string;
    register: string;
    logout: string;
    dashboard: string;
    liveMandi: string;
    myCrops: string;
    buyerOffers: string;
    expertGuidance: string;
    expertDesk: string;
    buyerMarketplace: string;
    agriHub: string;
    weatherAdvisor: string;
    agriNews: string;
    govtSchemes: string;
    languageSwitcherLabel: string;
  };
  landing: {
    heroTitle: string;
    heroSubtitle: string;
    getStarted: string;
    signIn: string;
    rolesHeading: string;
    roles: Record<Role, { title: string; description: string }>;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    fullName: string;
    email: string;
    password: string;
    phone: string;
    role: string;
    state: string;
    district: string;
    preferredLanguage: string;
    submitLogin: string;
    submitRegister: string;
    submitting: string;
    noAccount: string;
    hasAccount: string;
    emailPlaceholder: string;
    statePlaceholder: string;
    districtPlaceholder: string;
    serverUnreachable: string;
    roleOptions: Record<Role, string>;
    languageOptions: Record<LanguagePreference, string>;
  };
  dashboard: {
    welcome: string;
    locationLabel: string;
    notSpecified: string;
    loading: string;
    portalDescriptions: Record<Role, string>;
    highlights: Record<Role, string[]>;
  };
  farmer: {
    portalTitle: string;
    portalSubtitle: string;
    addCrop: string;
    kpis: {
      activeCrops: string;
      cultivatedArea: string;
      acresUnit: string;
      harvestedSeasons: string;
      netProfitLoss: string;
    };
    filters: {
      all: string;
      PLANNED: string;
      GROWING: string;
      HARVESTED: string;
    };
    statuses: Record<CropStatus, string>;
    card: {
      sowing: string;
      expectedHarvest: string;
      actualHarvest: string;
      expectedYield: string;
      actualYield: string;
      quintalUnit: string;
      estimatedCost: string;
      actualCost: string;
      saleRevenue: string;
      profit: string;
      loss: string;
      breakEven: string;
      pendingActuals: string;
      edit: string;
      aiPlan: string;
      markGrowing: string;
      recordHarvest: string;
      delete: string;
      confirmDeleteTitle: string;
      confirmDeleteAction: string;
      cancel: string;
      notSet: string;
    };
    form: {
      addTitle: string;
      editTitle: string;
      subtitle: string;
      cropName: string;
      cropNamePlaceholder: string;
      variety: string;
      varietyPlaceholder: string;
      areaAcres: string;
      soilType: string;
      soilTypePlaceholder: string;
      irrigationType: string;
      irrigationTypePlaceholder: string;
      state: string;
      district: string;
      sowingDate: string;
      expectedHarvestDate: string;
      expectedYieldQuintal: string;
      estimatedCost: string;
      actualHarvestDate: string;
      actualYieldQuintal: string;
      actualCost: string;
      saleRevenue: string;
      notes: string;
      notesPlaceholder: string;
      saveCreate: string;
      saveUpdate: string;
      saving: string;
      cancel: string;
      validation: {
        cropNameRequired: string;
        areaInvalid: string;
        locationRequired: string;
        nonNegativeNumber: string;
        harvestBeforeSowing: string;
      };
    };
    harvestModal: {
      title: string;
      subtitle: string;
      actualHarvestDate: string;
      actualYieldQuintal: string;
      actualCost: string;
      saleRevenue: string;
      notes: string;
      confirm: string;
      saving: string;
      cancel: string;
    };
    empty: {
      title: string;
      filteredTitle: string;
      description: string;
      cta: string;
    };
    feedback: {
      loadError: string;
      actionError: string;
      retry: string;
    };
  };
  mandi: {
    title: string;
    subtitle: string;
    refreshRates: string;
    refreshing: string;
    lastUpdated: string;
    notSyncedYet: string;
    sourceLive: string;
    sourceSeed: string;
    kpis: {
      matchingMarkets: string;
      highestModal: string;
      lowestModal: string;
      averageModal: string;
      perQuintal: string;
      noData: string;
    };
    filters: {
      stateLabel: string;
      allStates: string;
      districtLabel: string;
      allDistricts: string;
      commodityLabel: string;
      allCommodities: string;
      searchLabel: string;
      searchPlaceholder: string;
      reset: string;
    };
    table: {
      commodity: string;
      market: string;
      arrivalDate: string;
      minPrice: string;
      maxPrice: string;
      modalPrice: string;
      perKg: string;
      perQuintalShort: string;
      pageLabel: string;
      previous: string;
      next: string;
    };
    trend: {
      title: string;
      subtitle: string;
      allIndia: string;
      marketsCount: string;
      noTrendData: string;
    };
    sync: {
      synced: string;
      cooldown: string;
      fallback: string;
    };
    empty: {
      title: string;
      description: string;
      resetCta: string;
    };
    feedback: {
      loadError: string;
      retry: string;
    };
    alerts: {
      setPriceAlert: string;
      myPriceAlerts: string;
      activeCountSuffix: string;
      allStatesOption: string;
      allDistrictsOption: string;
      statusActive: string;
      statusPaused: string;
      targetPrefix: string;
      perQuintal: string;
      neverTriggered: string;
      lastTriggered: string;
      pause: string;
      resume: string;
      delete: string;
      emptyTitle: string;
      emptyDesc: string;
      modal: {
        title: string;
        subtitle: string;
        commodityLabel: string;
        commodityPlaceholder: string;
        stateLabel: string;
        districtLabel: string;
        targetPriceLabel: string;
        targetPricePlaceholder: string;
        validationError: string;
        submit: string;
        submitting: string;
        cancel: string;
      };
      feedback: {
        created: string;
        actionError: string;
        loadError: string;
      };
    };
  };
  aiPlan: {
    backToCrops: string;
    pageTitle: string;
    pageSubtitle: string;
    planLanguageLabel: string;
    generateCta: string;
    regenerateCta: string;
    generating: string;
    historyLabel: string;
    sowingToHarvest: string;
    forecast: {
      title: string;
      minPrice: string;
      modalPrice: string;
      maxPrice: string;
      perQuintal: string;
      trendLabel: string;
      trends: Record<PriceTrendDirection, string>;
      bestSellingWindow: string;
      estimatedRevenue: string;
      projectedNetProfit: string;
      projectedNetLoss: string;
      marketContext: string;
      advisoryTitle: string;
    };
    schedule: {
      title: string;
      subtitle: string;
    };
    alerts: {
      title: string;
      subtitle: string;
    };
    empty: {
      title: string;
      description: string;
      cta: string;
    };
    feedback: {
      loadError: string;
      generateError: string;
      retry: string;
    };
  };
  consultations: {
    statuses: Record<ConsultationStatus, string>;
    askExpertCta: string;
    joinVideoCall: string;
    preferredTime: string;
    scheduledTime: string;
    linkedCrop: string;
    adviceNotes: string;
    recommendedActions: string;
    notSpecified: string;
    expertPortal: {
      title: string;
      subtitle: string;
      tabs: {
        requests: string;
        profile: string;
      };
      filters: {
        all: string;
        REQUESTED: string;
        APPROVED: string;
        COMPLETED: string;
        REJECTED: string;
      };
      actions: {
        approveAndSchedule: string;
        reject: string;
        completeAndSave: string;
      };
      decisionModal: {
        title: string;
        subtitle: string;
        scheduledTimeLabel: string;
        confirmApprove: string;
        confirming: string;
        cancel: string;
      };
      adviceModal: {
        title: string;
        subtitle: string;
        adviceNotesLabel: string;
        adviceNotesPlaceholder: string;
        recommendedActionsLabel: string;
        recommendedActionsPlaceholder: string;
        adviceRequired: string;
        confirmSave: string;
        saving: string;
        cancel: string;
      };
      profileForm: {
        title: string;
        subtitle: string;
        createNotice: string;
        qualification: string;
        qualificationPlaceholder: string;
        specialization: string;
        specializationPlaceholder: string;
        experienceYears: string;
        languagesSpoken: string;
        languagesPlaceholder: string;
        consultationFee: string;
        bio: string;
        bioPlaceholder: string;
        availableSlots: string;
        availableSlotsHelp: string;
        availableSlotsPlaceholder: string;
        acceptingRequests: string;
        saveProfile: string;
        saving: string;
        savedSuccess: string;
      };
      emptyTitle: string;
      emptyDescription: string;
    };
    farmerGuidance: {
      title: string;
      subtitle: string;
      tabs: {
        findExperts: string;
        myConsultations: string;
      };
      searchPlaceholder: string;
      allSpecializations: string;
      experienceYearsUnit: string;
      freeLabel: string;
      availableSlotsLabel: string;
      requestGuidanceCta: string;
      cancelRequest: string;
      bookingModal: {
        title: string;
        subtitle: string;
        cropLabel: string;
        noCropOption: string;
        issueTitleLabel: string;
        issueTitlePlaceholder: string;
        issueDescriptionLabel: string;
        issueDescriptionPlaceholder: string;
        uploadPhotoLabel: string;
        uploadPhotoHint: string;
        changePhoto: string;
        removePhoto: string;
        uploadingPhoto: string;
        invalidImageType: string;
        uploadFailed: string;
        preferredTimeLabel: string;
        submit: string;
        submitting: string;
        cancel: string;
        validationRequired: string;
      };
      emptyExperts: string;
      emptyConsultations: string;
      emptyConsultationsDesc: string;
      bookedSuccess: string;
    };
    videoCall: {
      backToWorkspace: string;
      title: string;
      openInNewTab: string;
      endAndSaveAdvice: string;
      issueContextTitle: string;
      participantLabel: string;
      noCropLinked: string;
      unavailableTitle: string;
      unavailableDesc: string;
      adviceSavedSuccess: string;
    };
    feedback: {
      loadError: string;
      actionError: string;
      retry: string;
    };
  };
  marketplace: {
    types: Record<TradeRequestType, string>;
    statuses: Record<TradeRequestStatus, string>;
    buyerOffersBtn: string;
    buyerPortal: {
      title: string;
      subtitle: string;
      tabs: {
        harvests: string;
        production: string;
        requests: string;
      };
      filters: {
        cropPlaceholder: string;
        statePlaceholder: string;
        districtPlaceholder: string;
        searchFarmerPlaceholder: string;
        allStages: string;
        allTypes: string;
        allStatuses: string;
      };
      listing: {
        expectedYield: string;
        actualYield: string;
        expectedHarvest: string;
        actualHarvest: string;
        sendOffer: string;
      };
      farmerCard: {
        activeCrops: string;
        specialties: string;
        noSpecialties: string;
        requestProduction: string;
      };
      actions: {
        acceptCounter: string;
        cancel: string;
      };
      emptyHarvests: string;
      emptyFarmers: string;
      emptyRequests: string;
      offerSentSuccess: string;
    };
    farmerInbox: {
      title: string;
      subtitle: string;
      actions: {
        accept: string;
        counter: string;
        reject: string;
      };
      counterModal: {
        title: string;
        subtitle: string;
        counterPriceLabel: string;
        noteLabel: string;
        notePlaceholder: string;
        invalidPrice: string;
        submit: string;
        submitting: string;
        cancel: string;
      };
      emptyTitle: string;
      emptyDesc: string;
    };
    offerModal: {
      readyTitle: string;
      demandTitle: string;
      readySubtitle: string;
      demandSubtitle: string;
      cropNameLabel: string;
      cropNamePlaceholder: string;
      varietyLabel: string;
      varietyPlaceholder: string;
      quantityLabel: string;
      priceLabel: string;
      estimatedTotal: string;
      targetDateLabel: string;
      messageLabel: string;
      messagePlaceholder: string;
      validationRequired: string;
      submitOffer: string;
      submitDemand: string;
      submitting: string;
      cancel: string;
    };
    card: {
      quantity: string;
      quintalUnit: string;
      offeredPrice: string;
      counterPrice: string;
      agreedPrice: string;
      dealValue: string;
      targetDelivery: string;
      buyerNote: string;
      farmerNote: string;
      perQuintal: string;
      notSet: string;
    };
    feedback: {
      loadError: string;
      actionError: string;
      retry: string;
    };
  };
  notifications: {
    bellAriaLabel: string;
    title: string;
    unreadLabel: string;
    markAllRead: string;
    markingAll: string;
    emptyTitle: string;
    emptyDesc: string;
    justNow: string;
    minutesAgoSuffix: string;
    hoursAgoSuffix: string;
    daysAgoSuffix: string;
  };
  reviews: {
    newBadge: string;
    reviewsUnit: string;
    rateExperience: string;
    ratedBadge: string;
    modal: {
      consultationTitle: string;
      tradeTitle: string;
      subtitlePrefix: string;
      ratingLabel: string;
      commentLabel: string;
      commentPlaceholder: string;
      validationRatingRequired: string;
      submitError: string;
      submit: string;
      submitting: string;
      cancel: string;
    };
  };
  pdf: {
    exportPdf: string;
    documentLanguageLabel: string;
    printSaveCta: string;
    close: string;
    generatedOn: string;
    officialSummaryFooter: string;
    cropReport: {
      badge: string;
      farmerName: string;
      location: string;
      cropAndVariety: string;
      cultivatedArea: string;
      lifecycleStage: string;
      soilIrrigation: string;
      sowingDate: string;
      harvestDate: string;
      expectedYield: string;
      actualYield: string;
      estimatedCost: string;
      actualCost: string;
      saleRevenue: string;
      netOutcome: string;
      notes: string;
    };
    adviceReport: {
      badge: string;
      farmerLabel: string;
      expertLabel: string;
      specialization: string;
      scheduledDate: string;
      linkedCrop: string;
      issueTitle: string;
      issueDescription: string;
      adviceNotes: string;
      recommendedActions: string;
    };
    tradeReport: {
      badge: string;
      dealType: string;
      buyerLabel: string;
      farmerLabel: string;
      commodityVariety: string;
      quantity: string;
      agreedRate: string;
      totalValue: string;
      targetDelivery: string;
      buyerTerms: string;
      farmerTerms: string;
    };
  };
  weather: {
    pageTitle: string;
    pageSubtitle: string;
    sourceLive: string;
    sourceFallback: string;
    stateLabel: string;
    districtLabel: string;
    verdicts: Record<SprayVerdict, string>;
    verdictBadgeTitle: string;
    bestWindowLabel: string;
    sprayReasonLabel: string;
    irrigationLabel: string;
    fungalWatchLabel: string;
    currentTemp: string;
    humidity: string;
    windSpeed: string;
    rainChance: string;
    hourlyTitle: string;
    hourlySubtitle: string;
    dailyTitle: string;
    dailySubtitle: string;
    minMaxLabel: string;
    stripTitle: string;
    fullForecastCta: string;
    loadError: string;
    retry: string;
  };
  news: {
    pageTitle: string;
    pageSubtitle: string;
    refreshFeed: string;
    refreshing: string;
    syncSuccessPrefix: string;
    syncFallback: string;
    publishCta: string;
    expertBadge: string;
    readSource: string;
    readFullArticle: string;
    minReadSuffix: string;
    takeawaysUnit: string;
    searchPlaceholder: string;
    forMyRole: string;
    roles: Record<AgriNewsTargetRole, string>;
    allCategories: string;
    categories: Record<AgriNewsCategory, string>;
    emptyTitle: string;
    emptyDesc: string;
    loadError: string;
    retry: string;
    reader: {
      close: string;
      minReadUnit: string;
      languagePreview: string;
      keyTakeawaysTitle: string;
      fullArticleTitle: string;
      openOfficialSource: string;
      copyLink: string;
      linkCopied: string;
    };
    modal: {
      title: string;
      subtitle: string;
      categoryLabel: string;
      targetRoleLabel: string;
      titleEnLabel: string;
      titleEnPlaceholder: string;
      titleMrLabel: string;
      titleMrPlaceholder: string;
      summaryEnLabel: string;
      summaryEnPlaceholder: string;
      summaryMrLabel: string;
      summaryMrPlaceholder: string;
      contentEnLabel: string;
      contentEnPlaceholder: string;
      contentMrLabel: string;
      contentMrPlaceholder: string;
      takeawaysEnLabel: string;
      takeawaysEnPlaceholder: string;
      takeawaysMrLabel: string;
      takeawaysMrPlaceholder: string;
      validationRequired: string;
      submit: string;
      submitting: string;
      cancel: string;
    };
  };
  schemes: {
    pageTitle: string;
    pageSubtitle: string;
    kpis: {
      eligibleMatches: string;
      totalSchemes: string;
      trackedApplications: string;
    };
    matcher: {
      title: string;
      stateLabel: string;
      allStatesOption: string;
      landAcresLabel: string;
      landAcresPlaceholder: string;
      eligibleOnlyLabel: string;
      searchLabel: string;
      searchPlaceholder: string;
      resetFilters: string;
      acreUnit: string;
    };
    allCategories: string;
    categories: Record<SchemeCategory, string>;
    allIndiaLabel: string;
    eligibleBadge: string;
    ineligibleBadge: string;
    noLandLimit: string;
    maxLandPrefix: string;
    viewDocumentsCta: string;
    statuses: Record<SchemeApplicationStatus, string>;
    emptyTitle: string;
    emptyDesc: string;
    loadError: string;
    retry: string;
    modal: {
      close: string;
      eligibilityTitle: string;
      benefitsTitle: string;
      documentsTitle: string;
      documentsSubtitle: string;
      openPortalCta: string;
      trackerTitle: string;
      trackerSubtitle: string;
      statusLabel: string;
      notesLabel: string;
      notesPlaceholder: string;
      saveTracker: string;
      savingTracker: string;
      removeBookmark: string;
      removingBookmark: string;
      trackerSavedSuccess: string;
      trackerRemovedSuccess: string;
      trackerSaveError: string;
      nonFarmerHint: string;
    };
  };
}

export const dictionaries: Record<LanguagePreference, Dictionary> = {
  EN: {
    brand: "AgriTrack AI",
    tagline: "Smart Crop Planning, Live Mandis & Direct Harvest Trade",
    nav: {
      login: "Sign In",
      register: "Create Account",
      logout: "Sign Out",
      dashboard: "Dashboard",
      liveMandi: "Live Mandi Rates",
      myCrops: "My Crops",
      buyerOffers: "Buyer Offers",
      expertGuidance: "Expert Guidance",
      expertDesk: "Expert Desk",
      buyerMarketplace: "Buyer Marketplace",
      agriHub: "Agri Hub",
      weatherAdvisor: "Weather & Spraying",
      agriNews: "Agri News & Advisories",
      govtSchemes: "Govt Schemes & Subsidies",
      languageSwitcherLabel: "Language switcher",
    },
    landing: {
      heroTitle: "Empowering Indian Farmers, Experts & Buyers in One Trusted Network",
      heroSubtitle:
        "Plan every season with AI crop guidance, track real-time All-India mandi rates, consult agricultural specialists via video, and connect directly with verified buyers.",
      getStarted: "Register Free",
      signIn: "Sign In",
      rolesHeading: "Built for Every Pillar of Agriculture",
      roles: {
        FARMER: {
          title: "Farmers",
          description:
            "Track crop lifecycles from sowing to harvest, access AI crop & price insights in English or Marathi, and receive direct buyer offers.",
        },
        EXPERT: {
          title: "Agricultural Experts",
          description:
            "Review farmer crop queries with field context, host browser-based video consultations, and record clear actionable advice notes.",
        },
        BUYER: {
          title: "Buyers & Traders",
          description:
            "Discover ready harvests by state and crop, send direct purchase offers, or place pre-production seasonal demand requests.",
        },
      },
    },
    auth: {
      loginTitle: "Welcome Back to AgriTrack AI",
      loginSubtitle: "Sign in to open your personalized agriculture workspace.",
      registerTitle: "Create Your AgriTrack AI Account",
      registerSubtitle: "Choose your role and preferred language to get started.",
      fullName: "Full Name",
      email: "Email Address",
      password: "Password",
      phone: "Mobile Number (Optional)",
      role: "I am registering as",
      state: "State",
      district: "District",
      preferredLanguage: "Preferred Language",
      submitLogin: "Sign In",
      submitRegister: "Create Account",
      submitting: "Please wait...",
      noAccount: "New to AgriTrack AI?",
      hasAccount: "Already have an account?",
      emailPlaceholder: "farmer@example.com",
      statePlaceholder: "Maharashtra",
      districtPlaceholder: "Nashik",
      serverUnreachable: "Unable to reach server. Please try again.",
      roleOptions: {
        FARMER: "Farmer",
        EXPERT: "Agricultural Expert",
        BUYER: "Buyer / Trader",
      },
      languageOptions: {
        EN: "English",
        MR: "Marathi (मराठी)",
      },
    },
    dashboard: {
      welcome: "Welcome",
      locationLabel: "Region",
      notSpecified: "Not specified",
      loading: "Loading your workspace...",
      portalDescriptions: {
        FARMER: "Your Farmer Command Center for crop lifecycle tracking, mandi trends, and buyer offers.",
        EXPERT: "Your Expert Advisory Desk for reviewing farmer requests and conducting video consultations.",
        BUYER: "Your Buyer Sourcing Hub for discovering harvests and sending trade or demand requests.",
      },
      highlights: {
        FARMER: [
          "Crop registration & profit tracking",
          "Live All-India mandi price intelligence",
          "AI crop planner & expert video calls",
        ],
        EXPERT: [
          "Verified specialist profile",
          "Farmer consultation queue with crop history",
          "Browser video calls & saved advice notes",
        ],
        BUYER: [
          "State & district harvest discovery",
          "Ready-stock purchase offers",
          "Pre-production seasonal demand requests",
        ],
      },
    },
    farmer: {
      portalTitle: "Farmer Crop Portal",
      portalSubtitle: "Manage your seasons from sowing to harvest and track real profit per crop.",
      addCrop: "Add Crop",
      kpis: {
        activeCrops: "Active Crops",
        cultivatedArea: "Cultivated Area",
        acresUnit: "Acres",
        harvestedSeasons: "Harvested Seasons",
        netProfitLoss: "Net Profit / Loss",
      },
      filters: {
        all: "All",
        PLANNED: "Planned",
        GROWING: "Growing",
        HARVESTED: "Harvested",
      },
      statuses: {
        PLANNED: "Planned",
        GROWING: "Growing",
        HARVESTED: "Harvested",
      },
      card: {
        sowing: "Sowing",
        expectedHarvest: "Expected Harvest",
        actualHarvest: "Harvested On",
        expectedYield: "Expected Yield",
        actualYield: "Actual Yield",
        quintalUnit: "qtl",
        estimatedCost: "Est. Cost",
        actualCost: "Actual Cost",
        saleRevenue: "Sale Revenue",
        profit: "Net Profit",
        loss: "Net Loss",
        breakEven: "Break-even",
        pendingActuals: "Pending actuals",
        edit: "Edit",
        aiPlan: "AI Plan & Forecast",
        markGrowing: "Mark Growing",
        recordHarvest: "Record Harvest",
        delete: "Delete",
        confirmDeleteTitle: "Delete this crop record?",
        confirmDeleteAction: "Confirm Delete",
        cancel: "Cancel",
        notSet: "Not set",
      },
      form: {
        addTitle: "Register New Crop",
        editTitle: "Edit Crop Details",
        subtitle: "Enter field details, expected harvest timeline, and budget estimates.",
        cropName: "Crop Name",
        cropNamePlaceholder: "e.g. Onion, Soybean, Wheat",
        variety: "Variety",
        varietyPlaceholder: "e.g. N-53 Red",
        areaAcres: "Area (Acres)",
        soilType: "Soil Type",
        soilTypePlaceholder: "e.g. Black Cotton, Loamy",
        irrigationType: "Irrigation Type",
        irrigationTypePlaceholder: "e.g. Drip, Canal, Rainfed",
        state: "State",
        district: "District",
        sowingDate: "Sowing Date",
        expectedHarvestDate: "Expected Harvest Date",
        expectedYieldQuintal: "Expected Yield (Quintals)",
        estimatedCost: "Estimated Cost (₹)",
        actualHarvestDate: "Actual Harvest Date",
        actualYieldQuintal: "Actual Yield (Quintals)",
        actualCost: "Actual Cost (₹)",
        saleRevenue: "Sale Revenue (₹)",
        notes: "Field Notes",
        notesPlaceholder: "Fertilizer plan, seed batch, weather notes...",
        saveCreate: "Save Crop",
        saveUpdate: "Save Changes",
        saving: "Saving...",
        cancel: "Cancel",
        validation: {
          cropNameRequired: "Please enter a crop name.",
          areaInvalid: "Area must be greater than 0 acres.",
          locationRequired: "State and district are required.",
          nonNegativeNumber: "Numeric values cannot be negative.",
          harvestBeforeSowing: "Expected harvest date cannot be earlier than sowing date.",
        },
      },
      harvestModal: {
        title: "Record Harvest Completion",
        subtitle: "Capture final yield, cost, and revenue to calculate profit for this season.",
        actualHarvestDate: "Actual Harvest Date",
        actualYieldQuintal: "Actual Yield (Quintals)",
        actualCost: "Actual Cost (₹)",
        saleRevenue: "Sale Revenue (₹)",
        notes: "Harvest Notes",
        confirm: "Complete Harvest",
        saving: "Updating...",
        cancel: "Cancel",
      },
      empty: {
        title: "No crops registered yet",
        filteredTitle: "No crops match this stage",
        description: "Add your first planned or active crop to track sowing dates, expenses, and profits.",
        cta: "Add Your First Crop",
      },
      feedback: {
        loadError: "Could not load your crop records.",
        actionError: "Action could not be completed. Please try again.",
        retry: "Retry",
      },
    },
    mandi: {
      title: "All-India Live Mandi Rates",
      subtitle: "Compare real-time APMC market prices across Indian states and track recent modal rate trends.",
      refreshRates: "Refresh Rates",
      refreshing: "Refreshing...",
      lastUpdated: "Last updated",
      notSyncedYet: "Recent market data",
      sourceLive: "Live Agmarknet",
      sourceSeed: "Market Reference",
      kpis: {
        matchingMarkets: "Matching Records",
        highestModal: "Highest Modal Rate",
        lowestModal: "Lowest Modal Rate",
        averageModal: "Average Modal Rate",
        perQuintal: "₹ / Quintal",
        noData: "No matching data",
      },
      filters: {
        stateLabel: "State",
        allStates: "All States",
        districtLabel: "District",
        allDistricts: "All Districts",
        commodityLabel: "Commodity",
        allCommodities: "All Commodities",
        searchLabel: "Search Market or Crop",
        searchPlaceholder: "e.g. Lasalgaon, Onion, Nashik...",
        reset: "Reset Filters",
      },
      table: {
        commodity: "Commodity & Variety",
        market: "APMC Market & Location",
        arrivalDate: "Arrival Date",
        minPrice: "Min Price",
        maxPrice: "Max Price",
        modalPrice: "Modal Price",
        perKg: "/kg",
        perQuintalShort: "/qtl",
        pageLabel: "Page",
        previous: "Previous",
        next: "Next",
      },
      trend: {
        title: "Recent Price Trend",
        subtitle: "Daily average modal rate (₹/quintal)",
        allIndia: "All-India",
        marketsCount: "markets",
        noTrendData: "Not enough daily points to chart this selection.",
      },
      sync: {
        synced: "Live mandi rates refreshed.",
        cooldown: "Rates were refreshed recently; showing latest saved prices.",
        fallback: "External Agmarknet feed is currently unreachable; showing latest saved prices.",
      },
      empty: {
        title: "No mandi rates match these filters",
        description: "Try clearing one or more filters or search with a broader market or crop name.",
        resetCta: "Clear All Filters",
      },
      feedback: {
        loadError: "Could not load mandi rates right now.",
        retry: "Retry",
      },
      alerts: {
        setPriceAlert: "Set Price Alert",
        myPriceAlerts: "My Price Alerts",
        activeCountSuffix: "active",
        allStatesOption: "All States",
        allDistrictsOption: "All Districts",
        statusActive: "Active",
        statusPaused: "Paused",
        targetPrefix: "Target ≥",
        perQuintal: "/qtl",
        neverTriggered: "Not triggered yet",
        lastTriggered: "Last triggered",
        pause: "Pause",
        resume: "Resume",
        delete: "Delete",
        emptyTitle: "No price alerts set yet",
        emptyDesc:
          "Get notified automatically whenever a mandi's modal rate reaches your target price.",
        modal: {
          title: "Set Mandi Price Alert",
          subtitle:
            "Receive an inbox alert whenever a live sync reaches your target modal rate.",
          commodityLabel: "Commodity / Crop",
          commodityPlaceholder: "e.g. Onion, Soybean, Cotton",
          stateLabel: "State (Optional)",
          districtLabel: "District (Optional)",
          targetPriceLabel: "Target Modal Price (₹ / Quintal)",
          targetPricePlaceholder: "e.g. 2500",
          validationError:
            "Please enter a commodity name and a target price of at least ₹1/qtl.",
          submit: "Create Price Alert",
          submitting: "Saving...",
          cancel: "Cancel",
        },
        feedback: {
          created: "Price alert saved! You will be notified when rates reach your target.",
          actionError: "Could not update price alert. Please try again.",
          loadError: "Could not load your price alerts.",
        },
      },
    },
    aiPlan: {
      backToCrops: "Back to My Crops",
      pageTitle: "AI Crop Plan & Harvest Forecast",
      pageSubtitle: "Stage-wise agronomy roadmap and projected profit grounded in live APMC price history.",
      planLanguageLabel: "Plan Language",
      generateCta: "Generate AI Plan",
      regenerateCta: "Regenerate Plan",
      generating: "Building your crop plan...",
      historyLabel: "Saved Versions",
      sowingToHarvest: "Timeline",
      forecast: {
        title: "Harvest Price Forecast & Profit Outlook",
        minPrice: "Expected Min",
        modalPrice: "Expected Modal",
        maxPrice: "Expected Max",
        perQuintal: "₹ / Quintal",
        trendLabel: "Market Trend",
        trends: {
          RISING: "Rising",
          STABLE: "Stable",
          FALLING: "Falling",
        },
        bestSellingWindow: "Best Selling Window",
        estimatedRevenue: "Estimated Gross Revenue",
        projectedNetProfit: "Projected Net Profit",
        projectedNetLoss: "Projected Net Loss",
        marketContext: "Mandi Data Grounding",
        advisoryTitle: "Agronomic Advisory Summary",
      },
      schedule: {
        title: "Stage-by-Stage Crop Schedule",
        subtitle: "Key milestones for irrigation, nutrition, pest watch, and harvest prep.",
      },
      alerts: {
        title: "Risk & Market Alerts",
        subtitle: "Watchouts to protect yield quality and selling price.",
      },
      empty: {
        title: "No AI crop plan generated yet",
        description:
          "Generate a personalized English or Marathi action plan with mandi-backed price bands and profit projections.",
        cta: "Generate AI Plan",
      },
      feedback: {
        loadError: "Could not load crop details right now.",
        generateError: "Could not generate the AI plan. Please try again.",
        retry: "Retry",
      },
    },
    consultations: {
      statuses: {
        REQUESTED: "Requested",
        APPROVED: "Approved",
        COMPLETED: "Completed",
        REJECTED: "Rejected",
        CANCELLED: "Cancelled",
      },
      askExpertCta: "Ask an Expert",
      joinVideoCall: "Join Video Call",
      preferredTime: "Preferred Slot",
      scheduledTime: "Scheduled Call",
      linkedCrop: "Linked Crop",
      adviceNotes: "Digital Advice Note",
      recommendedActions: "Recommended Actions",
      notSpecified: "Not specified",
      expertPortal: {
        title: "Agricultural Expert Desk",
        subtitle: "Review farmer crop questions, conduct video consultations, and record digital advice.",
        tabs: {
          requests: "Consultation Requests",
          profile: "My Expert Profile",
        },
        filters: {
          all: "All",
          REQUESTED: "Requested",
          APPROVED: "Approved",
          COMPLETED: "Completed",
          REJECTED: "Rejected",
        },
        actions: {
          approveAndSchedule: "Approve & Schedule",
          reject: "Reject",
          completeAndSave: "Complete & Save Advice",
        },
        decisionModal: {
          title: "Approve & Schedule Consultation",
          subtitle: "Confirm the call date and time to generate a secure video room.",
          scheduledTimeLabel: "Scheduled Date & Time",
          confirmApprove: "Confirm & Create Video Room",
          confirming: "Approving...",
          cancel: "Cancel",
        },
        adviceModal: {
          title: "Complete & Save Advice Note",
          subtitle: "Summarize your diagnosis and next steps for the farmer's record.",
          adviceNotesLabel: "Diagnosis & Advice Notes",
          adviceNotesPlaceholder: "e.g. Early purple blotch confirmed. Pause overhead irrigation for 3 days...",
          recommendedActionsLabel: "Recommended Actions (Optional)",
          recommendedActionsPlaceholder: "e.g. Spray Mancozeb 2g/L in evening; inspect again after 7 days.",
          adviceRequired: "Please enter advice notes before completing.",
          confirmSave: "Save Advice & Complete",
          saving: "Saving...",
          cancel: "Cancel",
        },
        profileForm: {
          title: "Expert Profile & Availability",
          subtitle: "Keep your credentials and consultation availability visible to farmers.",
          createNotice: "Complete your profile below so farmers can discover you and send requests.",
          qualification: "Qualification",
          qualificationPlaceholder: "e.g. M.Sc. Agronomy, B.Sc. Agriculture",
          specialization: "Specialization",
          specializationPlaceholder: "e.g. Horticulture, Cotton, Soil & Fertilizer",
          experienceYears: "Experience (Years)",
          languagesSpoken: "Languages Spoken",
          languagesPlaceholder: "e.g. English, Marathi, Hindi",
          consultationFee: "Consultation Fee (₹)",
          bio: "Short Bio",
          bioPlaceholder: "Describe your crop advisory experience and regions served...",
          availableSlots: "Available Time Slots",
          availableSlotsHelp: "Enter comma-separated slots (e.g. 10:00 AM - 12:00 PM, 04:00 PM - 06:00 PM)",
          availableSlotsPlaceholder: "10:00 AM - 12:00 PM, 04:00 PM - 06:00 PM",
          acceptingRequests: "Accepting new consultation requests",
          saveProfile: "Save Expert Profile",
          saving: "Saving...",
          savedSuccess: "Expert profile saved.",
        },
        emptyTitle: "No consultation requests here yet",
        emptyDescription: "New farmer guidance requests matching this filter will appear here.",
      },
      farmerGuidance: {
        title: "Expert Guidance & Video Consultations",
        subtitle: "Connect with verified agricultural specialists and get crop-specific advice.",
        tabs: {
          findExperts: "Find Experts",
          myConsultations: "My Consultations",
        },
        searchPlaceholder: "Search by expert name, specialization, language, or district...",
        allSpecializations: "All Specializations",
        experienceYearsUnit: "yrs exp",
        freeLabel: "Free",
        availableSlotsLabel: "Slots",
        requestGuidanceCta: "Request Guidance",
        cancelRequest: "Cancel Request",
        bookingModal: {
          title: "Request Expert Guidance",
          subtitle: "Share your crop issue so the specialist can review context before the call.",
          cropLabel: "Link Registered Crop (Optional)",
          noCropOption: "General query (no specific crop)",
          issueTitleLabel: "Issue Summary",
          issueTitlePlaceholder: "e.g. Yellow spots on onion leaves after fog",
          issueDescriptionLabel: "Detailed Description",
          issueDescriptionPlaceholder: "Describe symptoms, recent sprays/fertilizers, and affected area...",
          uploadPhotoLabel: "Upload Crop Photo (Optional)",
          uploadPhotoHint: "Tap to take a photo or choose from gallery",
          changePhoto: "Change Photo",
          removePhoto: "Remove Photo",
          uploadingPhoto: "Uploading photo...",
          invalidImageType: "Please select a valid image file (JPG, PNG, or WebP).",
          uploadFailed: "Could not upload photo. Please try again.",
          preferredTimeLabel: "Preferred Call Date & Time",
          submit: "Send Guidance Request",
          submitting: "Sending...",
          cancel: "Cancel",
          validationRequired: "Please enter both an issue summary and description.",
        },
        emptyExperts: "No experts match your search right now.",
        emptyConsultations: "No consultations booked yet",
        emptyConsultationsDesc: "Browse verified agricultural experts to request your first guidance call.",
        bookedSuccess: "Guidance request sent! You can track approval under My Consultations.",
      },
      videoCall: {
        backToWorkspace: "Back to Consultations",
        title: "Live Expert Video Consultation",
        openInNewTab: "Open Call in New Tab",
        endAndSaveAdvice: "End & Save Advice Note",
        issueContextTitle: "Consultation & Crop Context",
        participantLabel: "Joined as",
        noCropLinked: "No crop record linked to this consultation.",
        unavailableTitle: "Video room is not active",
        unavailableDesc: "Video calls are available only while a consultation is in Approved status.",
        adviceSavedSuccess: "Advice note saved and consultation completed.",
      },
      feedback: {
        loadError: "Could not load consultation details.",
        actionError: "Could not complete this action. Please try again.",
        retry: "Retry",
      },
    },
    marketplace: {
      types: {
        READY_STOCK: "Ready Stock",
        PRODUCTION_DEMAND: "Production Demand",
      },
      statuses: {
        PENDING: "Pending",
        NEGOTIATING: "Countered",
        ACCEPTED: "Accepted",
        REJECTED: "Rejected",
        CANCELLED: "Cancelled",
      },
      buyerOffersBtn: "Buyer Offers",
      buyerPortal: {
        title: "Buyer & Trader Marketplace",
        subtitle: "Source ready harvests directly from farmers or place seasonal contract production requests.",
        tabs: {
          harvests: "Ready & Upcoming Harvests",
          production: "Request Future Production",
          requests: "My Trade Requests",
        },
        filters: {
          cropPlaceholder: "Filter by crop (e.g. Onion, Cotton)...",
          statePlaceholder: "State (e.g. Maharashtra)",
          districtPlaceholder: "District (e.g. Nashik)",
          searchFarmerPlaceholder: "Search farmer name or crop specialty...",
          allStages: "All Harvest Stages",
          allTypes: "All Request Types",
          allStatuses: "All Statuses",
        },
        listing: {
          expectedYield: "Expected Yield",
          actualYield: "Actual Yield",
          expectedHarvest: "Expected Harvest",
          actualHarvest: "Harvested On",
          sendOffer: "Send Purchase Offer",
        },
        farmerCard: {
          activeCrops: "active crops",
          specialties: "Crops Grown",
          noSpecialties: "Open to seasonal crop contracts",
          requestProduction: "Request Production",
        },
        actions: {
          acceptCounter: "Accept Counter-Offer",
          cancel: "Cancel Request",
        },
        emptyHarvests: "No matching harvests are available right now.",
        emptyFarmers: "No farmers match your location or search.",
        emptyRequests: "You haven't sent any trade requests yet.",
        offerSentSuccess: "Your offer has been sent to the farmer! Track responses under My Trade Requests.",
      },
      farmerInbox: {
        title: "Buyer Offers & Production Demands",
        subtitle: "Review direct harvest bids and pre-season crop orders from verified traders.",
        actions: {
          accept: "Accept Offer",
          counter: "Counter-Offer",
          reject: "Reject",
        },
        counterModal: {
          title: "Send Counter-Offer",
          subtitle: "Propose a revised price per quintal and add an optional note for the buyer.",
          counterPriceLabel: "Counter Price (₹ / Quintal)",
          noteLabel: "Note to Buyer (Optional)",
          notePlaceholder: "e.g. Export-grade sorting included; pickup from farm gate...",
          invalidPrice: "Please enter a positive counter price.",
          submit: "Send Counter-Offer",
          submitting: "Sending...",
          cancel: "Cancel",
        },
        emptyTitle: "No buyer offers yet",
        emptyDesc: "Incoming purchase offers and future crop demand requests will appear here.",
      },
      offerModal: {
        readyTitle: "Send Purchase Offer",
        demandTitle: "Request Future Production",
        readySubtitle: "Propose quantity and price per quintal for this harvest.",
        demandSubtitle: "Invite this farmer to grow a target quantity for your upcoming season.",
        cropNameLabel: "Crop Name",
        cropNamePlaceholder: "e.g. Onion, Pomegranate, Soybean",
        varietyLabel: "Variety (Optional)",
        varietyPlaceholder: "e.g. N-53 Red, Bhagwa",
        quantityLabel: "Quantity (Quintals)",
        priceLabel: "Offered Price (₹ / Quintal)",
        estimatedTotal: "Estimated Deal Value",
        targetDateLabel: "Target Delivery Date",
        messageLabel: "Message to Farmer (Optional)",
        messagePlaceholder: "Quality expectations, pickup location, or payment terms...",
        validationRequired: "Please enter a valid crop name, positive quantity, and positive price.",
        submitOffer: "Send Purchase Offer",
        submitDemand: "Send Production Request",
        submitting: "Sending...",
        cancel: "Cancel",
      },
      card: {
        quantity: "Quantity",
        quintalUnit: "qtl",
        offeredPrice: "Offered Rate",
        counterPrice: "Farmer Counter",
        agreedPrice: "Agreed Rate",
        dealValue: "Total Deal Value",
        targetDelivery: "Target Delivery",
        buyerNote: "Buyer Note",
        farmerNote: "Farmer Reply",
        perQuintal: "/qtl",
        notSet: "Flexible",
      },
      feedback: {
        loadError: "Could not load marketplace data.",
        actionError: "Could not complete this request. Please try again.",
        retry: "Retry",
      },
    },
    notifications: {
      bellAriaLabel: "Notifications",
      title: "Notifications",
      unreadLabel: "unread",
      markAllRead: "Mark all read",
      markingAll: "Marking...",
      emptyTitle: "You're all caught up",
      emptyDesc: "Price alerts, buyer offers, and consultation updates will show up here.",
      justNow: "Just now",
      minutesAgoSuffix: "m ago",
      hoursAgoSuffix: "h ago",
      daysAgoSuffix: "d ago",
    },
    reviews: {
      newBadge: "New",
      reviewsUnit: "reviews",
      rateExperience: "Rate Experience",
      ratedBadge: "Rated",
      modal: {
        consultationTitle: "Rate Expert Consultation",
        tradeTitle: "Rate Trade Experience",
        subtitlePrefix: "Share feedback for",
        ratingLabel: "Your Rating (1 to 5 Stars)",
        commentLabel: "Review Comment (Optional)",
        commentPlaceholder: "Share helpful feedback about communication, quality, or timeliness...",
        validationRatingRequired: "Please select a rating between 1 and 5 stars.",
        submitError: "Could not submit your rating. Please try again.",
        submit: "Submit Rating",
        submitting: "Submitting...",
        cancel: "Cancel",
      },
    },
    pdf: {
      exportPdf: "Export PDF",
      documentLanguageLabel: "Document Language",
      printSaveCta: "Print / Save as PDF",
      close: "Close",
      generatedOn: "Generated on",
      officialSummaryFooter: "Generated by AgriTrack AI · Verified Digital Farm Record",
      cropReport: {
        badge: "Crop Profit & Loss Statement",
        farmerName: "Farmer Name",
        location: "District / State",
        cropAndVariety: "Crop & Variety",
        cultivatedArea: "Cultivated Area",
        lifecycleStage: "Lifecycle Stage",
        soilIrrigation: "Soil & Irrigation",
        sowingDate: "Sowing Date",
        harvestDate: "Harvest Date",
        expectedYield: "Expected Yield",
        actualYield: "Actual Yield",
        estimatedCost: "Estimated Cost",
        actualCost: "Actual Cost",
        saleRevenue: "Sale Revenue",
        netOutcome: "Net Profit / Loss",
        notes: "Field Notes",
      },
      adviceReport: {
        badge: "Expert Digital Advice Note",
        farmerLabel: "Farmer",
        expertLabel: "Agricultural Expert",
        specialization: "Specialization",
        scheduledDate: "Consultation Date",
        linkedCrop: "Linked Crop",
        issueTitle: "Issue Reported",
        issueDescription: "Observed Symptoms & Context",
        adviceNotes: "Diagnosis & Digital Advice",
        recommendedActions: "Recommended Action Plan",
      },
      tradeReport: {
        badge: "Accepted Trade Agreement Summary",
        dealType: "Agreement Type",
        buyerLabel: "Buyer / Trader",
        farmerLabel: "Farmer / Producer",
        commodityVariety: "Commodity & Variety",
        quantity: "Contracted Quantity",
        agreedRate: "Agreed Rate",
        totalValue: "Total Contract Value",
        targetDelivery: "Target Delivery Date",
        buyerTerms: "Buyer Message / Terms",
        farmerTerms: "Farmer Confirmation Note",
      },
    },
    weather: {
      pageTitle: "Weather & Spraying Window Advisor",
      pageSubtitle: "Hyper-local 48-hour spraying suitability, irrigation guidance, and fungal disease watch.",
      sourceLive: "Live Open-Meteo Forecast",
      sourceFallback: "Seasonal Fallback Forecast",
      stateLabel: "State",
      districtLabel: "District",
      verdicts: {
        OPTIMAL: "Optimal to Spray",
        CAUTION: "Spray with Caution",
        AVOID: "Avoid Spraying",
      },
      verdictBadgeTitle: "Today's Spray Window",
      bestWindowLabel: "Next Best Spraying Window",
      sprayReasonLabel: "Agronomic Reason",
      irrigationLabel: "Irrigation Guidance",
      fungalWatchLabel: "Fungal & Blight Watch",
      currentTemp: "Temperature",
      humidity: "Humidity",
      windSpeed: "Wind",
      rainChance: "Rain Chance",
      hourlyTitle: "Next 24 Hours Spray Suitability",
      hourlySubtitle: "Hourly temperature, wind speed, rain risk, and spraying verdict.",
      dailyTitle: "5-Day Weather Outlook",
      dailySubtitle: "Daily min/max temperature range, peak wind, and rain probability.",
      minMaxLabel: "Min / Max",
      stripTitle: "Today's Spray Window",
      fullForecastCta: "Full Forecast",
      loadError: "Could not load weather advisory right now.",
      retry: "Retry",
    },
    news: {
      pageTitle: "Agri-News & Expert Field Advisories",
      pageSubtitle: "Role-filtered MSP updates, trade alerts, official PIB releases, and verified agronomy guidance.",
      refreshFeed: "Refresh Feed",
      refreshing: "Refreshing...",
      syncSuccessPrefix: "Synced new releases:",
      syncFallback: "External PIB feed is currently unreachable; showing saved advisories.",
      publishCta: "Publish Field Advisory",
      expertBadge: "Verified Expert Note",
      readSource: "Read Official Release",
      readFullArticle: "Read Full Article",
      minReadSuffix: "min read",
      takeawaysUnit: "key takeaways",
      searchPlaceholder: "Search headlines, schemes, crops, or advisories...",
      forMyRole: "For My Role",
      roles: {
        ALL: "All Roles",
        FARMER: "Farmers",
        BUYER: "Buyers",
        EXPERT: "Experts",
      },
      allCategories: "All Categories",
      categories: {
        POLICY_MSP: "MSP & Policy",
        MARKET_TRADE: "Market & Exports",
        AGRONOMY_PEST: "Pest & Crop Advisory",
        WEATHER_BULLETIN: "Weather Bulletin",
      },
      emptyTitle: "No news or advisories match your filters",
      emptyDesc: "Try clearing the search query or switching to All Categories.",
      loadError: "Could not load agri-news right now.",
      retry: "Retry",
      reader: {
        close: "Close",
        minReadUnit: "min read",
        languagePreview: "Article Language",
        keyTakeawaysTitle: "Key Takeaways / Action Points",
        fullArticleTitle: "Detailed Report & Field Guidance",
        openOfficialSource: "Open Official Source",
        copyLink: "Copy Link",
        linkCopied: "Link Copied",
      },
      modal: {
        title: "Publish Verified Field Advisory",
        subtitle: "Share timely pest, irrigation, or weather guidance directly into the role-filtered feed.",
        categoryLabel: "Category",
        targetRoleLabel: "Target Audience",
        titleEnLabel: "Advisory Headline (English)",
        titleEnPlaceholder: "e.g. Purple blotch watch in Nashik onion belts",
        titleMrLabel: "Marathi Headline (Optional)",
        titleMrPlaceholder: "उदा. नाशिक कांदा पट्ट्यात करपा रोग सावधानता",
        summaryEnLabel: "Short Summary (English)",
        summaryEnPlaceholder: "Brief 1-2 line overview for feed cards...",
        summaryMrLabel: "Marathi Summary (Optional)",
        summaryMrPlaceholder: "कार्डवर दिसणारा थोडक्यात सारांश...",
        contentEnLabel: "Detailed Field Guidance (Optional, English)",
        contentEnPlaceholder: "Write multi-paragraph agronomy instructions, dosage precautions, or spray window details...",
        contentMrLabel: "Detailed Field Guidance (Optional, Marathi)",
        contentMrPlaceholder: "सविस्तर पीक व्यवस्थापन सूचना व फवारणी मार्गदर्शन...",
        takeawaysEnLabel: "Key Action Steps — one per line (Optional, English)",
        takeawaysEnPlaceholder: "Wait for morning dew to dry before spraying\nSpray only when wind speed < 12 km/h",
        takeawaysMrLabel: "Key Action Steps — one per line (Optional, Marathi)",
        takeawaysMrPlaceholder: "दव सुकल्यानंतरच फवारणी सुरू करा\nवाऱ्याचा वेग १२ किमी/तास पेक्षा कमी असावा",
        validationRequired: "Please enter both an English headline and summary.",
        submit: "Publish Advisory",
        submitting: "Publishing...",
        cancel: "Cancel",
      },
    },
    schemes: {
      pageTitle: "Government Schemes & Subsidy Directory",
      pageSubtitle: "Discover Central & State agricultural subsidies matched to your farm profile, inspect required documents, and track applications.",
      kpis: {
        eligibleMatches: "Eligible Matches",
        totalSchemes: "Active Schemes Shown",
        trackedApplications: "Saved & Tracked",
      },
      matcher: {
        title: "Farm Eligibility Matcher",
        stateLabel: "Farm State",
        allStatesOption: "Select State",
        landAcresLabel: "Cultivated Land (Acres)",
        landAcresPlaceholder: "e.g. 3.5",
        eligibleOnlyLabel: "Eligible for My Farm Only",
        searchLabel: "Search Schemes",
        searchPlaceholder: "Search PM-KISAN, drip irrigation, MahaDBT, loan...",
        resetFilters: "Reset",
        acreUnit: "acres",
      },
      allCategories: "All Categories",
      categories: {
        INCOME_SUPPORT: "Income Support",
        CROP_INSURANCE: "Crop Insurance",
        IRRIGATION_EQUIPMENT: "Irrigation & Equipment",
        CREDIT_LOAN: "Credit & Loans",
        INFRASTRUCTURE: "Agri Infrastructure",
      },
      allIndiaLabel: "All India",
      eligibleBadge: "Eligible Match",
      ineligibleBadge: "Criteria Mismatch",
      noLandLimit: "No land ceiling",
      maxLandPrefix: "Up to",
      viewDocumentsCta: "View Documents & Apply",
      statuses: {
        SAVED: "Saved",
        DOCUMENTS_READY: "Documents Ready",
        APPLIED: "Applied",
        APPROVED: "Approved",
      },
      emptyTitle: "No government schemes match your filters",
      emptyDesc: "Try turning off 'Eligible for My Farm Only' or clearing your search keywords.",
      loadError: "Could not load government schemes right now.",
      retry: "Retry",
      modal: {
        close: "Close",
        eligibilityTitle: "Eligibility Criteria",
        benefitsTitle: "Key Financial Benefit",
        documentsTitle: "Required Documents Checklist",
        documentsSubtitle: "Check off each document before applying online or at a CSC center.",
        openPortalCta: "Open Official Govt Portal",
        trackerTitle: "My Application Tracker",
        trackerSubtitle: "Bookmark this scheme and update your progress from saving documents to approval.",
        statusLabel: "Application Stage",
        notesLabel: "Personal Notes / Reference No. (Optional)",
        notesPlaceholder: "e.g. Uploaded 7/12 extract & Aadhaar at CSC on 12 Dec...",
        saveTracker: "Save Progress",
        savingTracker: "Saving...",
        removeBookmark: "Remove Bookmark",
        removingBookmark: "Removing...",
        trackerSavedSuccess: "Scheme tracker updated.",
        trackerRemovedSuccess: "Bookmark removed.",
        trackerSaveError: "Could not update scheme progress. Please try again.",
        nonFarmerHint: "Sign in with a Farmer account to bookmark schemes and track application stages.",
      },
    },
  },
  MR: {
    brand: "AgriTrack AI",
    tagline: "स्मार्ट पीक नियोजन, थेट मंडी दर आणि थेट शेती व्यापार",
    nav: {
      login: "लॉगिन करा",
      register: "खाते तयार करा",
      logout: "बाहेर पडा",
      dashboard: "डॅशबोर्ड",
      liveMandi: "लाईव्ह बाजारभाव",
      myCrops: "माझी पिके",
      buyerOffers: "व्यापारी प्रस्ताव",
      expertGuidance: "तज्ज्ञ मार्गदर्शन",
      expertDesk: "तज्ज्ञ केंद्र",
      buyerMarketplace: "खरेदी बाजारपेठ",
      agriHub: "कृषी माहिती",
      weatherAdvisor: "हवामान व फवारणी",
      agriNews: "कृषी बातम्या व सल्ला",
      govtSchemes: "शासकीय योजना व अनुदान",
      languageSwitcherLabel: "भाषा निवडा",
    },
    landing: {
      heroTitle: "शेतकरी, कृषी तज्ज्ञ आणि व्यापारी एकाच विश्वासार्ह मंचावर",
      heroSubtitle:
        "AI पीक मार्गदर्शनासह हंगामाचे नियोजन करा, देशभरातील थेट मंडी भाव पहा, कृषी तज्ज्ञांशी व्हिडिओ सल्लामसलत करा आणि थेट खरेदीदारांशी जोडून घ्या.",
      getStarted: "मोफत नोंदणी करा",
      signIn: "लॉगिन करा",
      rolesHeading: "कृषी क्षेत्रातील प्रत्येक घटकासाठी उपयुक्त",
      roles: {
        FARMER: {
          title: "शेतकरी",
          description:
            "पेरणीपासून काढणीपर्यंत पिकांचा प्रवास नोंदवा, मराठी किंवा इंग्रजीमध्ये AI पीक नियोजन मिळवा आणि थेट खरेदीदारांचे दर पहा.",
        },
        EXPERT: {
          title: "कृषी तज्ज्ञ",
          description:
            "शेतकऱ्यांचे पीक प्रश्न तपासा, ब्राउझरवरून व्हिडिओ सल्लामसलत घ्या आणि उपयुक्त सल्ल्याच्या नोंदी जतन करा.",
        },
        BUYER: {
          title: "खरेदीदार व व्यापारी",
          description:
            "राज्य आणि जिल्ह्यानुसार तयार माल शोधा, थेट खरेदी प्रस्ताव पाठवा किंवा पुढील हंगामासाठी आगाऊ मागणी नोंदवा.",
        },
      },
    },
    auth: {
      loginTitle: "AgriTrack AI मध्ये पुन्हा स्वागत आहे",
      loginSubtitle: "तुमचे वैयक्तिक कृषी डॅशबोर्ड उघडण्यासाठी लॉगिन करा.",
      registerTitle: "तुमचे AgriTrack AI खाते तयार करा",
      registerSubtitle: "सुरुवात करण्यासाठी तुमची भूमिका आणि पसंतीची भाषा निवडा.",
      fullName: "पूर्ण नाव",
      email: "ईमेल पत्ता",
      password: "पासवर्ड",
      phone: "मोबाईल नंबर (ऐच्छिक)",
      role: "तुमची भूमिका",
      state: "राज्य",
      district: "जिल्हा",
      preferredLanguage: "पसंतीची भाषा",
      submitLogin: "लॉगिन करा",
      submitRegister: "खाते तयार करा",
      submitting: "कृपया प्रतीक्षा करा...",
      noAccount: "AgriTrack AI वर नवीन आहात का?",
      hasAccount: "आधीच खाते आहे का?",
      emailPlaceholder: "farmer@example.com",
      statePlaceholder: "महाराष्ट्र",
      districtPlaceholder: "नाशिक",
      serverUnreachable: "सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.",
      roleOptions: {
        FARMER: "शेतकरी",
        EXPERT: "कृषी तज्ज्ञ",
        BUYER: "खरेदीदार / व्यापारी",
      },
      languageOptions: {
        EN: "English",
        MR: "मराठी (Marathi)",
      },
    },
    dashboard: {
      welcome: "स्वागत आहे",
      locationLabel: "परिसर",
      notSpecified: "नमूद नाही",
      loading: "तुमचे कार्यक्षेत्र लोड होत आहे...",
      portalDescriptions: {
        FARMER: "पीक नोंदणी, मंडी भाव आणि खरेदीदारांचे प्रस्ताव पाहण्यासाठी तुमचे शेतकरी केंद्र.",
        EXPERT: "शेतकऱ्यांच्या विनंत्या तपासण्यासाठी आणि व्हिडिओ सल्ला देण्यासाठी तुमचे तज्ज्ञ केंद्र.",
        BUYER: "पीक उपलब्धता शोधण्यासाठी आणि थेट खरेदी किंवा उत्पादन मागणी पाठवण्यासाठी तुमचे व्यापारी केंद्र.",
      },
      highlights: {
        FARMER: [
          "पीक नोंदणी व नफा-खर्च मागोवा",
          "देशभरातील थेट मंडी भावांची माहिती",
          "AI पीक नियोजन व तज्ज्ञ व्हिडिओ सल्ला",
        ],
        EXPERT: [
          "सत्यापित कृषी तज्ज्ञ प्रोफाइल",
          "पिकाच्या माहितीसह शेतकरी प्रश्न यादी",
          "थेट व्हिडिओ सल्ला व सल्ला नोंदी",
        ],
        BUYER: [
          "राज्य व जिल्ह्यानुसार पीक शोध",
          "तयार मालासाठी थेट खरेदी प्रस्ताव",
          "हंगामी आगाऊ उत्पादन मागणी",
        ],
      },
    },
    farmer: {
      portalTitle: "शेतकरी पीक पोर्टल",
      portalSubtitle: "पेरणीपासून काढणीपर्यंत प्रत्येक हंगामाची नोंद ठेवा आणि पिकांचा नफा-तोटा पहा.",
      addCrop: "नवीन पीक जोडा",
      kpis: {
        activeCrops: "सक्रिय पिके",
        cultivatedArea: "लागवड क्षेत्र",
        acresUnit: "एकर",
        harvestedSeasons: "काढणी पूर्ण हंगाम",
        netProfitLoss: "निव्वळ नफा / तोटा",
      },
      filters: {
        all: "सर्व",
        PLANNED: "नियोजित",
        GROWING: "वाढीच्या टप्प्यात",
        HARVESTED: "काढणी पूर्ण",
      },
      statuses: {
        PLANNED: "नियोजित",
        GROWING: "वाढीच्या टप्प्यात",
        HARVESTED: "काढणी पूर्ण",
      },
      card: {
        sowing: "पेरणी",
        expectedHarvest: "अपेक्षित काढणी",
        actualHarvest: "प्रत्यक्ष काढणी",
        expectedYield: "अपेक्षित उत्पादन",
        actualYield: "प्रत्यक्ष उत्पादन",
        quintalUnit: "क्विंटल",
        estimatedCost: "अंदाजित खर्च",
        actualCost: "प्रत्यक्ष खर्च",
        saleRevenue: "विक्री उत्पन्न",
        profit: "निव्वळ नफा",
        loss: "निव्वळ तोटा",
        breakEven: "ना नफा ना तोटा",
        pendingActuals: "प्रत्यक्ष नोंदी प्रलंबित",
        edit: "संपादित करा",
        aiPlan: "AI नियोजन व भाव अंदाज",
        markGrowing: "वाढीस सुरुवात नोंदवा",
        recordHarvest: "काढणी नोंदवा",
        delete: "हटवा",
        confirmDeleteTitle: "ही पीक नोंद हटवायची का?",
        confirmDeleteAction: "होय, हटवा",
        cancel: "रद्द करा",
        notSet: "नमूद नाही",
      },
      form: {
        addTitle: "नवीन पीक नोंदवा",
        editTitle: "पीक तपशील बदला",
        subtitle: "शेताचा तपशील, अपेक्षित काढणी तारीख आणि अंदाजित खर्च भरा.",
        cropName: "पिकाचे नाव",
        cropNamePlaceholder: "उदा. कांदा, सोयाबीन, गहू",
        variety: "वाण / जात",
        varietyPlaceholder: "उदा. N-53 लाल",
        areaAcres: "क्षेत्रफळ (एकर)",
        soilType: "जमिनीचा प्रकार",
        soilTypePlaceholder: "उदा. काळी कसदार, गाळाची",
        irrigationType: "सिंचन पद्धत",
        irrigationTypePlaceholder: "उदा. ठिबक, पाटपाणी, जिरायती",
        state: "राज्य",
        district: "जिल्हा",
        sowingDate: "पेरणी तारीख",
        expectedHarvestDate: "अपेक्षित काढणी तारीख",
        expectedYieldQuintal: "अपेक्षित उत्पादन (क्विंटल)",
        estimatedCost: "अंदाजित खर्च (₹)",
        actualHarvestDate: "प्रत्यक्ष काढणी तारीख",
        actualYieldQuintal: "प्रत्यक्ष उत्पादन (क्विंटल)",
        actualCost: "प्रत्यक्ष खर्च (₹)",
        saleRevenue: "विक्री उत्पन्न (₹)",
        notes: "शेतीच्या नोंदी",
        notesPlaceholder: "खत नियोजन, बियाणे तपशील, हवामान नोंदी...",
        saveCreate: "पीक जतन करा",
        saveUpdate: "बदल जतन करा",
        saving: "जतन करत आहे...",
        cancel: "रद्द करा",
        validation: {
          cropNameRequired: "कृपया पिकाचे नाव लिहा.",
          areaInvalid: "क्षेत्रफळ ० एकरपेक्षा जास्त असणे आवश्यक आहे.",
          locationRequired: "राज्य आणि जिल्हा भरणे आवश्यक आहे.",
          nonNegativeNumber: "संख्यात्मक मूल्य शून्यापेक्षा कमी असू शकत नाही.",
          harvestBeforeSowing: "अपेक्षित काढणी तारीख पेरणी तारखेपेक्षा आधीची असू शकत नाही.",
        },
      },
      harvestModal: {
        title: "काढणी पूर्ण झाल्याची नोंद",
        subtitle: "या हंगामाचा नफा मोजण्यासाठी प्रत्यक्ष उत्पादन, खर्च आणि विक्री रक्कम भरा.",
        actualHarvestDate: "प्रत्यक्ष काढणी तारीख",
        actualYieldQuintal: "प्रत्यक्ष उत्पादन (क्विंटल)",
        actualCost: "प्रत्यक्ष खर्च (₹)",
        saleRevenue: "विक्री उत्पन्न (₹)",
        notes: "काढणीच्या नोंदी",
        confirm: "काढणी पूर्ण करा",
        saving: "अद्यतनित करत आहे...",
        cancel: "रद्द करा",
      },
      empty: {
        title: "अद्याप कोणतेही पीक नोंदवलेले नाही",
        filteredTitle: "या टप्प्यातील कोणतेही पीक नाही",
        description: "पेरणी तारखा, खर्च आणि नफा ट्रॅक करण्यासाठी तुमचे पहिले पीक जोडा.",
        cta: "पहिले पीक जोडा",
      },
      feedback: {
        loadError: "पीक माहिती लोड करता आली नाही.",
        actionError: "कृती पूर्ण होऊ शकली नाही. कृपया पुन्हा प्रयत्न करा.",
        retry: "पुन्हा प्रयत्न करा",
      },
    },
    mandi: {
      title: "देशभरातील लाईव्ह बाजारभाव (मंडी दर)",
      subtitle: "विविध राज्यांतील बाजार समित्यांचे दर तपासा आणि अलीकडील दरांचा कल पहा.",
      refreshRates: "दर अद्यतनित करा",
      refreshing: "अद्यतनित होत आहे...",
      lastUpdated: "शेवटचे अद्यतन",
      notSyncedYet: "ताजे मंडी दर",
      sourceLive: "थेट Agmarknet",
      sourceSeed: "संदर्भ मंडी दर",
      kpis: {
        matchingMarkets: "जुळणाऱ्या नोंदी",
        highestModal: "सर्वोच्च सर्वसाधारण दर",
        lowestModal: "किमान सर्वसाधारण दर",
        averageModal: "सरासरी सर्वसाधारण दर",
        perQuintal: "₹ / क्विंटल",
        noData: "माहिती उपलब्ध नाही",
      },
      filters: {
        stateLabel: "राज्य",
        allStates: "सर्व राज्ये",
        districtLabel: "जिल्हा",
        allDistricts: "सर्व जिल्हे",
        commodityLabel: "शेतीमाल / पीक",
        allCommodities: "सर्व पिके",
        searchLabel: "बाजार किंवा पीक शोधा",
        searchPlaceholder: "उदा. लासलगाव, कांदा, नाशिक...",
        reset: "फिल्टर काढा",
      },
      table: {
        commodity: "पीक व वाण",
        market: "बाजार समिती व ठिकाण",
        arrivalDate: "आवक तारीख",
        minPrice: "किमान दर",
        maxPrice: "कमाल दर",
        modalPrice: "सर्वसाधारण दर",
        perKg: "/किलो",
        perQuintalShort: "/क्विंटल",
        pageLabel: "पान",
        previous: "मागील",
        next: "पुढील",
      },
      trend: {
        title: "अलीकडील दर कल",
        subtitle: "दैनंदिन सरासरी सर्वसाधारण दर (₹/क्विंटल)",
        allIndia: "संपूर्ण भारत",
        marketsCount: "बाजार",
        noTrendData: "या निवडीसाठी पुरेशी दैनंदिन आकडेवारी उपलब्ध नाही.",
      },
      sync: {
        synced: "ताजे मंडी दर अद्यतनित केले आहेत.",
        cooldown: "दर नुकतेच अद्यतनित झाले आहेत; ताजी जतन केलेली माहिती दाखवत आहे.",
        fallback: "बाह्य Agmarknet सेवा सध्या उपलब्ध नाही; जतन केलेले बाजारभाव दाखवत आहे.",
      },
      empty: {
        title: "या फिल्टरनुसार कोणतेही बाजारभाव आढळले नाहीत",
        description: "कृपया काही फिल्टर्स बदला किंवा दुसऱ्या बाजार समितीचे व पिकाचे नाव शोधा.",
        resetCta: "सर्व फिल्टर काढा",
      },
      feedback: {
        loadError: "सध्या मंडी दर लोड करता आले नाहीत.",
        retry: "पुन्हा प्रयत्न करा",
      },
      alerts: {
        setPriceAlert: "दर अलर्ट सेट करा",
        myPriceAlerts: "माझे दर अलर्ट्स",
        activeCountSuffix: "सक्रिय",
        allStatesOption: "सर्व राज्ये",
        allDistrictsOption: "सर्व जिल्हे",
        statusActive: "सक्रिय",
        statusPaused: "थांबवलेले",
        targetPrefix: "लक्ष्य ≥",
        perQuintal: "/क्विंटल",
        neverTriggered: "अद्याप सूचना नाही",
        lastTriggered: "शेवटची सूचना",
        pause: "थांबवा",
        resume: "सुरू करा",
        delete: "हटवा",
        emptyTitle: "अद्याप कोणतेही दर अलर्ट सेट केलेले नाहीत",
        emptyDesc:
          "कोणत्याही मंडीत दर तुमच्या अपेक्षित दरापेक्षा जास्त झाल्यास त्वरित सूचना मिळवा.",
        modal: {
          title: "मंडी दर अलर्ट सेट करा",
          subtitle:
            "ताज्या मंडी दरात तुमचा अपेक्षित दर पूर्ण झाल्यास इनबॉक्समध्ये सूचना मिळेल.",
          commodityLabel: "शेतीमाल / पीक",
          commodityPlaceholder: "उदा. कांदा, सोयाबीन, कापूस",
          stateLabel: "राज्य (ऐच्छिक)",
          districtLabel: "जिल्हा (ऐच्छिक)",
          targetPriceLabel: "लक्ष्य सर्वसाधारण दर (₹ / क्विंटल)",
          targetPricePlaceholder: "उदा. 2500",
          validationError:
            "कृपया पिकाचे नाव आणि किमान ₹1/क्विंटल लक्ष्य दर प्रविष्ट करा.",
          submit: "अलर्ट तयार करा",
          submitting: "जतन होत आहे...",
          cancel: "रद्द करा",
        },
        feedback: {
          created: "दर अलर्ट जतन झाला! दर लक्ष्यापर्यंत पोहोचताच तुम्हाला सूचना मिळेल.",
          actionError: "दर अलर्ट अद्यतनित करता आला नाही. कृपया पुन्हा प्रयत्न करा.",
          loadError: "तुमचे दर अलर्ट लोड करता आले नाहीत.",
        },
      },
    },
    aiPlan: {
      backToCrops: "माझ्या पिकांकडे परत जा",
      pageTitle: "AI पीक नियोजन व भाव अंदाज",
      pageSubtitle: "मंडी दरांच्या इतिहासावर आधारित टप्प्याटप्प्याने शेती मार्गदर्शन आणि अपेक्षित नफा अंदाज.",
      planLanguageLabel: "नियोजन भाषा",
      generateCta: "AI नियोजन तयार करा",
      regenerateCta: "नियोजन पुन्हा तयार करा",
      generating: "तुमचे पीक नियोजन तयार होत आहे...",
      historyLabel: "जतन केलेले नियोजन",
      sowingToHarvest: "हंगाम कालावधी",
      forecast: {
        title: "काढणी भाव अंदाज व नफा दृष्टिकोन",
        minPrice: "अपेक्षित किमान दर",
        modalPrice: "अपेक्षित सर्वसाधारण दर",
        maxPrice: "अपेक्षित कमाल दर",
        perQuintal: "₹ / क्विंटल",
        trendLabel: "बाजारभाव कल",
        trends: {
          RISING: "तेजीचा कल",
          STABLE: "स्थिर दर",
          FALLING: "घसरणीचा कल",
        },
        bestSellingWindow: "विक्रीसाठी सर्वोत्तम कालावधी",
        estimatedRevenue: "अपेक्षित एकूण विक्री उत्पन्न",
        projectedNetProfit: "अपेक्षित निव्वळ नफा",
        projectedNetLoss: "अपेक्षित निव्वळ तोटा",
        marketContext: "मंडी दर आधार",
        advisoryTitle: "कृषी सल्ला सारांश",
      },
      schedule: {
        title: "टप्प्याटप्प्याने पीक वेळापत्रक",
        subtitle: "सिंचन, खत व्यवस्थापन, कीड नियंत्रण आणि काढणीपूर्व तयारीचे मुख्य टप्पे.",
      },
      alerts: {
        title: "धोके व बाजार सूचना",
        subtitle: "उत्पादनाचा दर्जा आणि योग्य बाजारभाव जपण्यासाठी महत्त्वाच्या सूचना.",
      },
      empty: {
        title: "अद्याप AI पीक नियोजन तयार केलेले नाही",
        description:
          "तुमच्या पिकासाठी मंडी दरांवर आधारित मराठी किंवा इंग्रजी पीक नियोजन व नफा अंदाज त्वरित तयार करा.",
        cta: "AI नियोजन तयार करा",
      },
      feedback: {
        loadError: "सध्या पिकाची माहिती लोड करता आली नाही.",
        generateError: "AI नियोजन तयार करता आले नाही. कृपया पुन्हा प्रयत्न करा.",
        retry: "पुन्हा प्रयत्न करा",
      },
    },
    consultations: {
      statuses: {
        REQUESTED: "विनंती पाठवली",
        APPROVED: "मंजूर",
        COMPLETED: "पूर्ण झाले",
        REJECTED: "नाकारले",
        CANCELLED: "रद्द केले",
      },
      askExpertCta: "तज्ज्ञांना विचारा",
      joinVideoCall: "व्हिडिओ कॉलमध्ये सामील व्हा",
      preferredTime: "पसंतीची वेळ",
      scheduledTime: "निश्चित केलेली वेळ",
      linkedCrop: "जोडलेले पीक",
      adviceNotes: "तज्ज्ञांचा डिजिटल सल्ला",
      recommendedActions: "शिफारस केलेली कार्यवाही",
      notSpecified: "नमूद नाही",
      expertPortal: {
        title: "कृषी तज्ज्ञ सल्लामसलत केंद्र",
        subtitle: "शेतकऱ्यांच्या पीक प्रश्नांचे परीक्षण करा, व्हिडिओ कॉल घ्या आणि डिजिटल सल्ला जतन करा.",
        tabs: {
          requests: "सल्लामसलत विनंत्या",
          profile: "माझे तज्ज्ञ प्रोफाइल",
        },
        filters: {
          all: "सर्व",
          REQUESTED: "नवीन विनंत्या",
          APPROVED: "मंजूर",
          COMPLETED: "पूर्ण",
          REJECTED: "नाकारलेल्या",
        },
        actions: {
          approveAndSchedule: "मंजूर करा व वेळ ठरवा",
          reject: "नाकारा",
          completeAndSave: "पूर्ण करा व सल्ला जतन करा",
        },
        decisionModal: {
          title: "सल्लामसलत मंजूर करा व वेळ ठरवा",
          subtitle: "सुरक्षित व्हिडिओ कॉल रूम तयार करण्यासाठी कॉलची तारीख व वेळ निश्चित करा.",
          scheduledTimeLabel: "कॉलची तारीख व वेळ",
          confirmApprove: "मंजूर करा व व्हिडिओ रूम तयार करा",
          confirming: "मंजूर करत आहे...",
          cancel: "रद्द करा",
        },
        adviceModal: {
          title: "सल्लामसलत पूर्ण करा व सल्ला जतन करा",
          subtitle: "शेतकऱ्याच्या नोंदीसाठी तुमचे निदान आणि पुढील उपाय लिहा.",
          adviceNotesLabel: "निदान व सल्ला नोंदी",
          adviceNotesPlaceholder: "उदा. सुरुवातीचा करपा रोग आढळला आहे. ३ दिवस वरून पाणी देणे थांबवा...",
          recommendedActionsLabel: "शिफारस केलेली उपाययोजना (ऐच्छिक)",
          recommendedActionsPlaceholder: "उदा. संध्याकाळी मॅन्कोझेब २ ग्रॅम/लिटर फवारणी करा...",
          adviceRequired: "कृपया पूर्ण करण्यापूर्वी सल्ला नोंदी भरा.",
          confirmSave: "सल्ला जतन करा व पूर्ण करा",
          saving: "जतन करत आहे...",
          cancel: "रद्द करा",
        },
        profileForm: {
          title: "तज्ज्ञ प्रोफाइल व उपलब्धता",
          subtitle: "शेतकऱ्यांना शोधता यावे यासाठी तुमची शैक्षणिक माहिती आणि उपलब्ध वेळ अद्ययावत ठेवा.",
          createNotice: "शेतकऱ्यांकडून विनंत्या मिळवण्यासाठी खालील तुमचे तज्ज्ञ प्रोफाइल पूर्ण करा.",
          qualification: "शैक्षणिक पात्रता",
          qualificationPlaceholder: "उदा. M.Sc. कृषी, B.Sc. कृषी",
          specialization: "विशेषज्ञता",
          specializationPlaceholder: "उदा. फलोत्पादन, कापूस, मृदा व खत व्यवस्थापन",
          experienceYears: "अनुभव (वर्षे)",
          languagesSpoken: "बोलल्या जाणाऱ्या भाषा",
          languagesPlaceholder: "उदा. मराठी, हिंदी, इंग्रजी",
          consultationFee: "सल्ला शुल्क (₹)",
          bio: "थोडक्यात परिचय",
          bioPlaceholder: "तुमचा शेती मार्गदर्शन अनुभव आणि कार्यक्षेत्र लिहा...",
          availableSlots: "उपलब्ध वेळा",
          availableSlotsHelp: "स्वल्पविरामाने वेळा लिहा (उदा. 10:00 AM - 12:00 PM, 04:00 PM - 06:00 PM)",
          availableSlotsPlaceholder: "10:00 AM - 12:00 PM, 04:00 PM - 06:00 PM",
          acceptingRequests: "नवीन सल्लामसलत विनंत्या स्वीकारत आहे",
          saveProfile: "प्रोफाइल जतन करा",
          saving: "जतन करत आहे...",
          savedSuccess: "तज्ज्ञ प्रोफाइल यशस्वीरित्या जतन झाले.",
        },
        emptyTitle: "सध्या येथे कोणतीही विनंती नाही",
        emptyDescription: "या टप्प्यातील शेतकऱ्यांच्या नवीन विनंत्या येथे दिसतील.",
      },
      farmerGuidance: {
        title: "कृषी तज्ज्ञ मार्गदर्शन व व्हिडिओ सल्ला",
        subtitle: "सत्यापित कृषी तज्ज्ञांशी संपर्क साधा आणि तुमच्या पिकासाठी थेट सल्ला मिळवा.",
        tabs: {
          findExperts: "तज्ज्ञ शोधा",
          myConsultations: "माझ्या सल्लामसलती",
        },
        searchPlaceholder: "तज्ज्ञांचे नाव, विषय, भाषा किंवा जिल्हा शोधा...",
        allSpecializations: "सर्व विषय",
        experienceYearsUnit: "वर्षे अनुभव",
        freeLabel: "मोफत",
        availableSlotsLabel: "वेळा",
        requestGuidanceCta: "मार्गदर्शन विनंती पाठवा",
        cancelRequest: "विनंती रद्द करा",
        bookingModal: {
          title: "तज्ज्ञ मार्गदर्शनाची विनंती करा",
          subtitle: "कॉलपूर्वी तज्ज्ञांना संपूर्ण माहिती मिळावी म्हणून तुमच्या पिकाची समस्या लिहा.",
          cropLabel: "नोंदवलेले पीक जोडा (ऐच्छिक)",
          noCropOption: "सर्वसाधारण प्रश्न (विशिष्ट पीक नाही)",
          issueTitleLabel: "समस्येचा विषय",
          issueTitlePlaceholder: "उदा. धुक्यानंतर कांद्याच्या पानांवर पिवळे डाग",
          issueDescriptionLabel: "सविस्तर माहिती",
          issueDescriptionPlaceholder: "लक्षणे, अलीकडील फवारणी/खते आणि बाधित क्षेत्राची माहिती लिहा...",
          uploadPhotoLabel: "पिकाचा फोटो अपलोड करा (ऐच्छिक)",
          uploadPhotoHint: "फोटो काढण्यासाठी किंवा गॅलरीतून निवडण्यासाठी टॅप करा",
          changePhoto: "फोटो बदला",
          removePhoto: "फोटो काढून टाका",
          uploadingPhoto: "फोटो अपलोड होत आहे...",
          invalidImageType: "कृपया वैध फोटो फाइल निवडा (JPG, PNG किंवा WebP).",
          uploadFailed: "फोटो अपलोड करता आला नाही. कृपया पुन्हा प्रयत्न करा.",
          preferredTimeLabel: "पसंतीची तारीख व वेळ",
          submit: "विनंती पाठवा",
          submitting: "पाठवत आहे...",
          cancel: "रद्द करा",
          validationRequired: "कृपया समस्येचा विषय आणि सविस्तर माहिती भरा.",
        },
        emptyExperts: "तुमच्या शोधाशी जुळणारे तज्ज्ञ सध्या उपलब्ध नाहीत.",
        emptyConsultations: "अद्याप कोणतीही सल्लामसलत नोंदवलेली नाही",
        emptyConsultationsDesc: "तुमचा पहिला व्हिडिओ सल्ला बुक करण्यासाठी वरील तज्ज्ञांमधून निवडा.",
        bookedSuccess: "विनंती पाठवली आहे! मंजुरीची स्थिती 'माझ्या सल्लामसलती' मध्ये पहा.",
      },
      videoCall: {
        backToWorkspace: "सल्लामसलतींकडे परत जा",
        title: "थेट तज्ज्ञ व्हिडिओ सल्लामसलत",
        openInNewTab: "नवीन टॅबमध्ये कॉल उघडा",
        endAndSaveAdvice: "कॉल संपवा व सल्ला जतन करा",
        issueContextTitle: "समस्या व पिकाचा संदर्भ",
        participantLabel: "सहभागी",
        noCropLinked: "या सल्लामसलतीशी कोणतेही पीक जोडलेले नाही.",
        unavailableTitle: "व्हिडिओ रूम सक्रिय नाही",
        unavailableDesc: "केवळ मंजूर (Approved) झालेल्या सल्लामसलतीसाठीच व्हिडिओ कॉल उपलब्ध असतो.",
        adviceSavedSuccess: "सल्ला नोंदी जतन झाल्या आणि सल्लामसलत पूर्ण झाली.",
      },
      feedback: {
        loadError: "सल्लामसलत माहिती लोड करता आली नाही.",
        actionError: "ही कृती पूर्ण होऊ शकली नाही. कृपया पुन्हा प्रयत्न करा.",
        retry: "पुन्हा प्रयत्न करा",
      },
    },
    marketplace: {
      types: {
        READY_STOCK: "तयार माल खरेदी",
        PRODUCTION_DEMAND: "हंगामी उत्पादन मागणी",
      },
      statuses: {
        PENDING: "प्रलंबित",
        NEGOTIATING: "दरात वाटाघाटी",
        ACCEPTED: "मंजूर",
        REJECTED: "नाकारले",
        CANCELLED: "रद्द केले",
      },
      buyerOffersBtn: "व्यापारी प्रस्ताव",
      buyerPortal: {
        title: "खरेदीदार व व्यापारी बाजारपेठ",
        subtitle: "शेतकऱ्यांकडून थेट तयार माल खरेदी करा किंवा पुढील हंगामासाठी आगाऊ उत्पादन मागणी पाठवा.",
        tabs: {
          harvests: "तयार व येणारे पीक",
          production: "भविष्यातील उत्पादन मागणी",
          requests: "माझे व्यापार प्रस्ताव",
        },
        filters: {
          cropPlaceholder: "पीक शोधा (उदा. कांदा, कापूस)...",
          statePlaceholder: "राज्य (उदा. महाराष्ट्र)",
          districtPlaceholder: "जिल्हा (उदा. नाशिक)",
          searchFarmerPlaceholder: "शेतकऱ्याचे नाव किंवा पीक शोधा...",
          allStages: "सर्व पीक टप्पे",
          allTypes: "सर्व प्रकार",
          allStatuses: "सर्व स्थिती",
        },
        listing: {
          expectedYield: "अपेक्षित उत्पादन",
          actualYield: "प्रत्यक्ष उत्पादन",
          expectedHarvest: "अपेक्षित काढणी",
          actualHarvest: "काढणी तारीख",
          sendOffer: "खरेदी प्रस्ताव पाठवा",
        },
        farmerCard: {
          activeCrops: "सक्रिय पिके",
          specialties: "घेतलेली पिके",
          noSpecialties: "हंगामी करारासाठी उपलब्ध",
          requestProduction: "उत्पादन मागणी पाठवा",
        },
        actions: {
          acceptCounter: "शेतकरी दर मान्य करा",
          cancel: "प्रस्ताव रद्द करा",
        },
        emptyHarvests: "सध्या या फिल्टरनुसार तयार पीक उपलब्ध नाही.",
        emptyFarmers: "या परिसरातील शेतकरी आढळले नाहीत.",
        emptyRequests: "तुम्ही अद्याप कोणताही खरेदी प्रस्ताव पाठवलेला नाही.",
        offerSentSuccess: "तुमचा प्रस्ताव शेतकऱ्याला पाठवला आहे! स्थिती 'माझे व्यापार प्रस्ताव' मध्ये पहा.",
      },
      farmerInbox: {
        title: "व्यापारी खरेदी व उत्पादन प्रस्ताव",
        subtitle: "थेट माल खरेदीचे दर आणि व्यापाऱ्यांच्या हंगामी उत्पादन मागण्या तपासा.",
        actions: {
          accept: "प्रस्ताव मंजूर करा",
          counter: "प्रति-दर (Counter) द्या",
          reject: "नाकारा",
        },
        counterModal: {
          title: "नवीन प्रति-दर (Counter-Offer) पाठवा",
          subtitle: "तुम्हाला अपेक्षित प्रति क्विंटल दर आणि व्यापाऱ्यासाठी संदेश लिहा.",
          counterPriceLabel: "प्रति-दर (₹ / क्विंटल)",
          noteLabel: "व्यापाऱ्यासाठी संदेश (ऐच्छिक)",
          notePlaceholder: "उदा. प्रतवारी केलेला माल शेतावर उपलब्ध होईल...",
          invalidPrice: "कृपया शून्यापेक्षा जास्त दर प्रविष्ट करा.",
          submit: "प्रति-दर पाठवा",
          submitting: "पाठवत आहे...",
          cancel: "रद्द करा",
        },
        emptyTitle: "सध्या कोणतेही व्यापारी प्रस्ताव नाहीत",
        emptyDesc: "खरेदीदारांचे नवीन दर व हंगामी उत्पादन मागण्या येथे दिसतील.",
      },
      offerModal: {
        readyTitle: "खरेदी प्रस्ताव पाठवा",
        demandTitle: "हंगामी उत्पादन मागणी पाठवा",
        readySubtitle: "या मालासाठी प्रमाण आणि प्रति क्विंटल दर सुचवा.",
        demandSubtitle: "पुढील हंगामात ठराविक पीक घेण्यासाठी शेतकऱ्याला मागणी पाठवा.",
        cropNameLabel: "पिकाचे नाव",
        cropNamePlaceholder: "उदा. कांदा, डाळिंब, सोयाबीन",
        varietyLabel: "वाण / जात (ऐच्छिक)",
        varietyPlaceholder: "उदा. N-53 लाल, भगवा",
        quantityLabel: "प्रमाण (क्विंटल)",
        priceLabel: "देऊ केलेला दर (₹ / क्विंटल)",
        estimatedTotal: "एकूण अंदाजित व्यवहार रक्कम",
        targetDateLabel: "अपेक्षित माल पोच तारीख",
        messageLabel: "शेतकऱ्यासाठी संदेश (ऐच्छिक)",
        messagePlaceholder: "दर्जा अपेक्षा, उचल ठिकाण किंवा पेमेंट अटी...",
        validationRequired: "कृपया पिकाचे नाव, योग्य प्रमाण आणि योग्य दर प्रविष्ट करा.",
        submitOffer: "खरेदी प्रस्ताव पाठवा",
        submitDemand: "उत्पादन मागणी पाठवा",
        submitting: "पाठवत आहे...",
        cancel: "रद्द करा",
      },
      card: {
        quantity: "प्रमाण",
        quintalUnit: "क्विंटल",
        offeredPrice: "व्यापारी दर",
        counterPrice: "शेतकरी प्रति-दर",
        agreedPrice: "निश्चित दर",
        dealValue: "एकूण व्यवहार रक्कम",
        targetDelivery: "अपेक्षित तारीख",
        buyerNote: "व्यापारी संदेश",
        farmerNote: "शेतकरी उत्तर",
        perQuintal: "/क्विंटल",
        notSet: "लवचिक",
      },
      feedback: {
        loadError: "बाजारपेठ माहिती लोड करता आली नाही.",
        actionError: "ही कृती पूर्ण होऊ शकली नाही. कृपया पुन्हा प्रयत्न करा.",
        retry: "पुन्हा प्रयत्न करा",
      },
    },
    notifications: {
      bellAriaLabel: "सूचना",
      title: "सूचना",
      unreadLabel: "न वाचलेल्या",
      markAllRead: "सर्व वाचल्याचे नोंदवा",
      markingAll: "नोंदवत आहे...",
      emptyTitle: "सर्व सूचना वाचल्या आहेत",
      emptyDesc: "दर अलर्ट्स, व्यापारी प्रस्ताव आणि तज्ज्ञ सल्ला सूचना येथे दिसतील.",
      justNow: "आत्ताच",
      minutesAgoSuffix: " मि. पूर्वी",
      hoursAgoSuffix: " ता. पूर्वी",
      daysAgoSuffix: " दि. पूर्वी",
    },
    reviews: {
      newBadge: "नवीन",
      reviewsUnit: "प्रतिक्रिया",
      rateExperience: "अनुभव नोंदवा",
      ratedBadge: "रेटिंग दिले",
      modal: {
        consultationTitle: "तज्ज्ञ सल्ल्याला रेटिंग द्या",
        tradeTitle: "व्यापार अनुभवाला रेटिंग द्या",
        subtitlePrefix: "यांच्यासाठी तुमचा अनुभव नोंदवा:",
        ratingLabel: "तुमचे रेटिंग (१ ते ५ तारे)",
        commentLabel: "तुमची प्रतिक्रिया (ऐच्छिक)",
        commentPlaceholder: "संवाद, मालाचा दर्जा किंवा वेळेबाबत तुमचा अनुभव लिहा...",
        validationRatingRequired: "कृपया १ ते ५ तारे निवडा.",
        submitError: "रेटिंग सबमिट करता आले नाही. कृपया पुन्हा प्रयत्न करा.",
        submit: "रेटिंग सबमिट करा",
        submitting: "सबमिट होत आहे...",
        cancel: "रद्द करा",
      },
    },
    pdf: {
      exportPdf: "PDF काढा",
      documentLanguageLabel: "दस्तऐवज भाषा",
      printSaveCta: "प्रिंट / PDF जतन करा",
      close: "बंद करा",
      generatedOn: "तयार दिनांक",
      officialSummaryFooter: "AgriTrack AI द्वारे तयार · प्रमाणित डिजिटल शेती नोंद",
      cropReport: {
        badge: "पीक नफा-तोटा विवरणपत्र",
        farmerName: "शेतकऱ्याचे नाव",
        location: "जिल्हा / राज्य",
        cropAndVariety: "पीक व जात",
        cultivatedArea: "लागवड क्षेत्र",
        lifecycleStage: "सध्याचा टप्पा",
        soilIrrigation: "माती व सिंचन",
        sowingDate: "पेरणी तारीख",
        harvestDate: "काढणी तारीख",
        expectedYield: "अपेक्षित उत्पादन",
        actualYield: "प्रत्यक्ष उत्पादन",
        estimatedCost: "अंदाजित खर्च",
        actualCost: "प्रत्यक्ष खर्च",
        saleRevenue: "विक्री उत्पन्न",
        netOutcome: "निव्वळ नफा / तोटा",
        notes: "शेती नोंदी",
      },
      adviceReport: {
        badge: "कृषी तज्ज्ञ डिजिटल सल्ला पत्र",
        farmerLabel: "शेतकरी",
        expertLabel: "कृषी तज्ज्ञ",
        specialization: "विशेषज्ञता",
        scheduledDate: "सल्लामसलत तारीख",
        linkedCrop: "संबंधित पीक",
        issueTitle: "तक्रार / विषय",
        issueDescription: "पिकाची लक्षणे व तपशील",
        adviceNotes: "निदान व तज्ज्ञ सल्ला",
        recommendedActions: "पुढील शिफारस केलेल्या कृती",
      },
      tradeReport: {
        badge: "मान्य शेतीमाल करार सारांश",
        dealType: "करार प्रकार",
        buyerLabel: "खरेदीदार / व्यापारी",
        farmerLabel: "शेतकरी / उत्पादक",
        commodityVariety: "शेतीमाल व जात",
        quantity: "करारित प्रमाण",
        agreedRate: "निश्चित दर",
        totalValue: "एकूण करार रक्कम",
        targetDelivery: "अपेक्षित पोच तारीख",
        buyerTerms: "व्यापारी अटी / संदेश",
        farmerTerms: "शेतकरी संमती नोंद",
      },
    },
    weather: {
      pageTitle: "हवामान व फवारणी वेळ सल्लागार",
      pageSubtitle: "जिल्हानिहाय ४८ तासांची फवारणी अनुकूलता, सिंचन मार्गदर्शन आणि बुरशीजन्य रोग सावधानता.",
      sourceLive: "थेट Open-Meteo हवामान अंदाज",
      sourceFallback: "हंगामी पर्यायी हवामान अंदाज",
      stateLabel: "राज्य",
      districtLabel: "जिल्हा",
      verdicts: {
        OPTIMAL: "फवारणीसाठी उत्तम",
        CAUTION: "सावधगिरीने फवारणी करा",
        AVOID: "फवारणी टाळा",
      },
      verdictBadgeTitle: "आजची फवारणी स्थिती",
      bestWindowLabel: "पुढील सर्वोत्तम फवारणी वेळ",
      sprayReasonLabel: "कृषी कारण",
      irrigationLabel: "सिंचन सल्ला",
      fungalWatchLabel: "बुरशी व करपा सावधानता",
      currentTemp: "तापमान",
      humidity: "आर्द्रता",
      windSpeed: "वारा वेग",
      rainChance: "पावसाची शक्यता",
      hourlyTitle: "पुढील २४ तास फवारणी अनुकूलता",
      hourlySubtitle: "तासानुसार तापमान, वारा, पावसाची शक्यता आणि फवारणी स्थिती.",
      dailyTitle: "५ दिवसांचा हवामान अंदाज",
      dailySubtitle: "दररोजचे किमान/कमाल तापमान, कमाल वारा व पावसाची शक्यता.",
      minMaxLabel: "किमान / कमाल",
      stripTitle: "आजची फवारणी वेळ",
      fullForecastCta: "पूर्ण अंदाज पहा",
      loadError: "सध्या हवामान सल्ला लोड करता आला नाही.",
      retry: "पुन्हा प्रयत्न करा",
    },
    news: {
      pageTitle: "कृषी बातम्या व तज्ज्ञ सल्ला केंद्र",
      pageSubtitle: "हमीभाव (MSP) निर्णय, बाजार अपडेट्स, अधिकृत PIB माहिती आणि सत्यापित कृषी तज्ज्ञ सल्ला.",
      refreshFeed: "ताज्या बातम्या घ्या",
      refreshing: "अद्यतनित होत आहे...",
      syncSuccessPrefix: "नवीन अपडेट्स जोडले:",
      syncFallback: "बाह्य PIB फीड सध्या उपलब्ध नाही; जतन केलेले सल्ले दाखवत आहे.",
      publishCta: "कृषी सल्ला प्रकाशित करा",
      expertBadge: "सत्यापित तज्ज्ञ सल्ला",
      readSource: "मूळ बातमी वाचा",
      readFullArticle: "संपूर्ण बातमी वाचा",
      minReadSuffix: "मि. वाचन",
      takeawaysUnit: "महत्त्वाचे मुद्दे",
      searchPlaceholder: "बातमी, योजना, पीक किंवा सल्ला शोधा...",
      forMyRole: "माझ्या भूमिकेसाठी",
      roles: {
        ALL: "सर्व घटक",
        FARMER: "शेतकरी",
        BUYER: "खरेदीदार",
        EXPERT: "कृषी तज्ज्ञ",
      },
      allCategories: "सर्व विभाग",
      categories: {
        POLICY_MSP: "हमीभाव व धोरण",
        MARKET_TRADE: "बाजार व निर्यात",
        AGRONOMY_PEST: "कीड व पीक सल्ला",
        WEATHER_BULLETIN: "हवामान सूचना",
      },
      emptyTitle: "या फिल्टरनुसार कोणतीही बातमी आढळली नाही",
      emptyDesc: "कृपया शोध शब्द काढा किंवा 'सर्व विभाग' निवडा.",
      loadError: "सध्या कृषी बातम्या लोड करता आल्या नाहीत.",
      retry: "पुन्हा प्रयत्न करा",
      reader: {
        close: "बंद करा",
        minReadUnit: "मि. वाचन",
        languagePreview: "वाचन भाषा",
        keyTakeawaysTitle: "महत्त्वाचे मुद्दे व कृती आराखडा",
        fullArticleTitle: "सविस्तर माहिती व मार्गदर्शन",
        openOfficialSource: "अधिकृत स्रोत उघडा",
        copyLink: "लिंक कॉपी करा",
        linkCopied: "लिंक कॉपी झाली",
      },
      modal: {
        title: "सत्यापित कृषी सल्ला प्रकाशित करा",
        subtitle: "शेतकरी, व्यापारी किंवा तज्ज्ञांसाठी तातडीचा पीक व कीड व्यवस्थापन सल्ला थेट फीडवर टाका.",
        categoryLabel: "विभाग",
        targetRoleLabel: "कोणासाठी",
        titleEnLabel: "शीर्षक (English)",
        titleEnPlaceholder: "उदा. Purple blotch watch in Nashik onion belts",
        titleMrLabel: "मराठी शीर्षक (ऐच्छिक)",
        titleMrPlaceholder: "उदा. नाशिक कांदा पट्ट्यात करपा रोग सावधानता",
        summaryEnLabel: "थोडक्यात सारांश (English)",
        summaryEnPlaceholder: "कार्डवर दिसण्यासाठी १-२ ओळींचा सारांश...",
        summaryMrLabel: "मराठी थोडक्यात सारांश (ऐच्छिक)",
        summaryMrPlaceholder: "मराठीत थोडक्यात सारांश...",
        contentEnLabel: "सविस्तर मार्गदर्शन (ऐच्छिक, English)",
        contentEnPlaceholder: "लक्षणे, फवारणीची योग्य वेळ आणि सविस्तर उपाय लिहा...",
        contentMrLabel: "सविस्तर मार्गदर्शन (ऐच्छिक, मराठी)",
        contentMrPlaceholder: "मराठीत सविस्तर सल्ला व उपाययोजना...",
        takeawaysEnLabel: "मुख्य कृती मुद्दे — प्रत्येक ओळीत एक (ऐच्छिक, English)",
        takeawaysEnPlaceholder: "Wait for morning dew to dry before spraying\nSpray only when wind speed < 12 km/h",
        takeawaysMrLabel: "मुख्य कृती मुद्दे — प्रत्येक ओळीत एक (ऐच्छिक, मराठी)",
        takeawaysMrPlaceholder: "दव सुकल्यानंतरच फवारणी सुरू करा\nवाऱ्याचा वेग १२ किमी/तास पेक्षा कमी असावा",
        validationRequired: "कृपया इंग्रजी शीर्षक आणि सारांश भरा.",
        submit: "सल्ला प्रकाशित करा",
        submitting: "प्रकाशित होत आहे...",
        cancel: "रद्द करा",
      },
    },
    schemes: {
      pageTitle: "शासकीय योजना व कृषी अनुदान माहिती केंद्र",
      pageSubtitle: "तुमच्या शेताच्या राज्य व क्षेत्रफळानुसार पात्र केंद्र आणि राज्य सरकारच्या योजना, लागणारी कागदपत्रे आणि अर्ज प्रगती एकाच ठिकाणी.",
      kpis: {
        eligibleMatches: "पात्र योजना",
        totalSchemes: "दाखवलेल्या योजना",
        trackedApplications: "जतन / पाठपुरावा",
      },
      matcher: {
        title: "शेती पात्रता पडताळणी",
        stateLabel: "शेताचे राज्य",
        allStatesOption: "राज्य निवडा",
        landAcresLabel: "लागवड क्षेत्र (एकर)",
        landAcresPlaceholder: "उदा. 3.5",
        eligibleOnlyLabel: "फक्त माझ्या शेतीस पात्र योजना",
        searchLabel: "योजना शोधा",
        searchPlaceholder: "पीएम-किसान, ठिबक सिंचन, महाडीबीटी, पीक कर्ज शोधा...",
        resetFilters: "रीसेट",
        acreUnit: "एकर",
      },
      allCategories: "सर्व विभाग",
      categories: {
        INCOME_SUPPORT: "आर्थिक सहाय्य",
        CROP_INSURANCE: "पीक विमा",
        IRRIGATION_EQUIPMENT: "सिंचन व कृषी अवजारे",
        CREDIT_LOAN: "पीक कर्ज व व्याज सवलत",
        INFRASTRUCTURE: "कृषी पायाभूत सुविधा",
      },
      allIndiaLabel: "संपूर्ण भारत",
      eligibleBadge: "तुमच्यासाठी पात्र",
      ineligibleBadge: "अटी जुळत नाहीत",
      noLandLimit: "क्षेत्र मर्यादा नाही",
      maxLandPrefix: "कमाल",
      viewDocumentsCta: "कागदपत्रे पहा व अर्ज करा",
      statuses: {
        SAVED: "जतन केले",
        DOCUMENTS_READY: "कागदपत्रे तयार",
        APPLIED: "अर्ज केला",
        APPROVED: "मंजूर झाले",
      },
      emptyTitle: "या फिल्टरनुसार कोणतीही योजना आढळली नाही",
      emptyDesc: "कृपया 'फक्त माझ्या शेतीस पात्र योजना' बंद करा किंवा शोध शब्द बदला.",
      loadError: "सध्या शासकीय योजना लोड करता आल्या नाहीत.",
      retry: "पुन्हा प्रयत्न करा",
      modal: {
        close: "बंद करा",
        eligibilityTitle: "पात्रता अटी",
        benefitsTitle: "मुख्य आर्थिक लाभ व अनुदान",
        documentsTitle: "आवश्यक कागदपत्रांची यादी",
        documentsSubtitle: "ऑनलाइन किंवा महा-ई-सेवा केंद्रावर अर्ज करण्यापूर्वी प्रत्येक कागदपत्र तपासा.",
        openPortalCta: "अधिकृत शासकीय पोर्टल उघडा",
        trackerTitle: "माझा अर्ज पाठपुरावा",
        trackerSubtitle: "योजना जतन करा आणि कागदपत्रापासून मंजुरीपर्यंतची प्रगती नोंदवा.",
        statusLabel: "अर्जाची सद्यस्थिती",
        notesLabel: "वैयक्तिक नोंद / अर्ज क्रमांक (ऐच्छिक)",
        notesPlaceholder: "उदा. ७/१२ व आधार कार्ड महा-ई-सेवा केंद्रात अपलोड केले...",
        saveTracker: "प्रगती जतन करा",
        savingTracker: "जतन होत आहे...",
        removeBookmark: "बुकमार्क काढा",
        removingBookmark: "काढत आहे...",
        trackerSavedSuccess: "योजनेची प्रगती जतन केली.",
        trackerRemovedSuccess: "योजना बुकमार्कमधून काढली.",
        trackerSaveError: "प्रगती जतन करता आली नाही. कृपया पुन्हा प्रयत्न करा.",
        nonFarmerHint: "योजना बुकमार्क करण्यासाठी आणि अर्ज स्थिती जतन करण्यासाठी शेतकरी खात्याने लॉगिन करा.",
      },
    },
  },
};
