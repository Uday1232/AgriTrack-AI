import type { LanguagePreference, Role } from "./types";

export interface Dictionary {
  brand: string;
  tagline: string;
  nav: {
    login: string;
    register: string;
    logout: string;
    dashboard: string;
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
  },
  MR: {
    brand: "AgriTrack AI",
    tagline: "स्मार्ट पीक नियोजन, थेट मंडी दर आणि थेट शेती व्यापार",
    nav: {
      login: "लॉगिन करा",
      register: "खाते तयार करा",
      logout: "बाहेर पडा",
      dashboard: "डॅशबोर्ड",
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
  },
};
