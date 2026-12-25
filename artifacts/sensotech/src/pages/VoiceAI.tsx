/// <reference path="../speech.d.ts" />
import { useState, useRef, useEffect, useCallback } from "react";
import {
  Leaf,
  Mic,
  Phone,
  MicOff,
  Trash2,
  Send,
  Volume2,
  VolumeX,
  Globe2,
  ChevronDown,
} from "lucide-react";
import { type Language } from "@/lib/translations";
import { useSensorData } from "@/lib/useSensorData";
import { apiFetch } from "@/lib/api-url";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface VoiceAIProps {
  farmId: string;
  onBack: () => void;
  currentFarmName: string;
  farmLocation: string;
  allowLegacyMauliFeed: boolean;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

class FarmAnswerError extends Error {}

interface ChatMessage {
  id: number;
  role: "user" | "ai";
  text: string;
  timestamp: Date;
}

type PdkvCropReference = {
  id: string;
  title: string;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  sourceRecommendationNumber?: number;
  applicability: string;
  matchReason: string;
};

type MpkvCropReference = {
  id: string;
  title: string;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  sourceRecommendationNumber: number;
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type VnmkvCropReference = {
  id: string;
  title: string;
  crop: string;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  approvalMeeting: string;
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type PdkvCropReferenceGroup = {
  crop: string;
  recommendations: PdkvCropReference[];
};

type CropsapVoiceReference = {
  id: string;
  advisoryDate: string;
  crop: string;
  pest: string;
  incidenceStatus: string;
  district: string;
  taluka: string;
  village: string;
};
type CropsapVoiceSource = {
  available: boolean;
  sourceUrl: string;
  retrievedAt: string;
  district?: { id: string; name: string };
  crop?: { id: string; name: string };
  totalAdvisories: number;
  advisories: CropsapVoiceReference[];
  notice: string;
};

type IpmVoiceReference = {
  id: string;
  title: string;
  crop: string;
  studyLocation: string;
  studyPeriod: string;
  matchType: "local-validation" | "regional-reference" | "general-guide";
  applicability: string;
  sourceLabel: string;
  sourceUrl: string;
  farmerGuidance: string;
};
type DbskkvVoiceReference = {
  id: string;
  title: string;
  district: string;
  sourceYear: 2023;
  sourceUrl: string;
  sourcePage: string;
  sowingWindows: Array<{
    meteorologicalWeek: string;
    calendarWindow: string;
    earlyVarieties: string[];
    midLateVarieties: string[];
    lateVarieties: string[];
  }>;
  verificationStatus: string;
};

type IpmVoiceSource = {
  available: boolean;
  sourceUrl: string;
  principlesSourceUrl: string;
  retrievedAt: string;
  localModules: IpmVoiceReference[];
  regionalReferences: IpmVoiceReference[];
  generalGuides: IpmVoiceReference[];
  promptContext: string;
  notice: string;
};

type GkmsVoiceSource = {
  available: boolean;
  district: string | null;
  sourceUrl: string;
  retrievedAt: string;
  documentType: "application/pdf" | null;
  sizeBytes: number | null;
  notice: string;
};

type AkolaDsaVoiceSource = {
  available: boolean;
  district: string | null;
  publicationYear: number | null;
  referenceYear: string | null;
  issueDate: string | null;
  sourceUrl: string;
  sourceTables: Array<{ table: string; coverage: string; printedPage: string }>;
  notIngestedTables: Array<{ table: string; subject: string }>;
  provisional: boolean;
  landUse: { totalGeographicalAreaHa: number; cultivableAreaHa: number; areaSownMoreThanOnceHa: number; sourceTable: string; printedPage: string } | null;
  cropAreas: Array<{ category: string; areaHa: number; sourceTable: string; printedPage: string }>;
  cropYields: Array<{ crop: string; unit: string; talukaValues: Array<{ taluka: string; value: number }>; coverageNote: string }>;
  rainfall: Array<{ taluka: string; averageRainDays: number; averageRainfallMm: number; referenceYearRainDays: number; referenceYearRainfallMm: number; deviationPercent: number }>;
  notice: string;
};

type MahabeejVoiceSource = {
  available: boolean;
  districtOrState: string | null;
  catalogueUpdatedAt: string;
  sourceUrl: string;
  researchSourceUrl: string;
  references: Array<{
    id: string;
    crop: string;
    variety: string;
    productType: "hybrid" | "variety";
    cropDurationDays: { min: number; max: number } | null;
    season: "Kharif" | null;
    applicabilityNote: string;
    traits: string[];
    releaseStatus: string;
    sourceUrl: string;
    sourcePage: string;
    verificationStatus: string;
  }>;
  notice: string;
};

type HortsapVoiceSource = {
  available: boolean;
  reportYear: 2025;
  crop: string | null;
  district: string | null;
  annualReportUrl: string;
  currentPortalUrl: string;
  cropCoverage: {
    crop: string;
    areaHa: number;
    districts: number;
    talukas: number;
    villages: number;
    pestScoutEntries: number;
    pestMonitorEntries: number;
    advisoriesIssued: number;
  } | null;
  matchedObservations: Array<{
    id: string;
    crop: string;
    pest: string;
    district: string;
    etCrossedVillages: number;
    reportingWindow: string | null;
  }>;
  notice: string;
};

type GsdaGroundwaterVoiceSource = {
  registered: boolean;
  ingested: boolean;
  liveTelemetryValidated: boolean;
  agency: string;
  manualMonthlyDataset: {
    title: string;
    period: string;
    catalogueLastUpdated: string;
    catalogueLicenseLabel: string;
    datasetUrl: string;
    resourceUrl: string;
    ingestionStatus: string;
  };
  rechargePriorityMapsUrl: string;
  agencyHomeUrl: string;
  nationalHydrologyProjectUrl: string;
  telemetry: { status: string; notice: string };
  notice: string;
};

type IcarBhoomiVoiceSource = {
  registered: boolean;
  dataIngested: boolean;
  directApiVerified: boolean;
  farmSpecificValuesAvailable: boolean;
  recommendationReady: boolean;
  agency: string;
  portalUrl: string;
  servicesCatalogueUrl: string;
  researchMethodologyUrl: string;
  soilResourceScales: Array<{ scale: string; catalogueCoverage: string }>;
  fertilityLayers: Array<{ id: string; label: string; portalLabel: string; year: number }>;
  catalogueGaps: {
    noListed2025NpkLayer: boolean;
    noListed2025EcLayer: boolean;
    layerSpecificMaharashtraCoverageUnverified: boolean;
    directFeatureOrRasterDownloadEndpointUnverified: boolean;
  };
  notice: string;
};

type MahavedhWeatherSource = {
  registered: boolean;
  dataIngested: boolean;
  stationLevelFeedVerified: boolean;
  apiContractVerified: boolean;
  farmSpecificWeatherAvailable: boolean;
  recommendationReady: boolean;
  agency: string;
  implementationPartner: string;
  portalUrl: string;
  publicRainfallPageUrl: string;
  publicRainfallTimingUrl: string;
  governmentAuditTermsUrl: string;
  skymetApiRequestUrl: string;
  pocraInstitutionalReferenceUrl: string;
  documentedParameters: Array<{ id: string; label: string; unit: string }>;
  documentedSamplingIntervalMinutes: number;
  publicRainfallSummary: {
    available: boolean;
    aggregationWindow: string;
    correctionWindowDays: number;
    stationLevelRecordsExposedToSENSOTECH: boolean;
    notice: string;
  };
  stationCountEvidence: Array<{ count: number; sourceLabel: string; sourceUrl: string; scope: string }>;
  stationCountDiscrepancy: { unresolved: boolean; notice: string };
  apiAccess: {
    skymetAdvertisesAwsLiveAndHistoricalWeatherApis: boolean;
    publicUnauthenticatedStationApiVerified: boolean;
    credentialsOrCommercialTermsVerified: boolean;
    status: string;
    notice: string;
  };
  institutionalIntegration: {
    pocraReportMentionsMahavedhHistoricalWeatherIntegratedThroughApis: boolean;
    sourceUrl: string;
    notice: string;
  };
  qualityControls: {
    rainfallMayBeRevisedWithinDays: number;
    independentStationQualityValidationRequired: boolean;
    reported2026JalnaTamperingInvestigationUrl: string;
    notice: string;
  };
  notice: string;
};

type MarketPriceSources = {
  registered: boolean;
  dataIngested: boolean;
  liveApiVerified: boolean;
  apiCredentialsOrDataSharingTermsVerified: boolean;
  recommendationReady: boolean;
  agency: string;
  msambDailyReportUrl: string;
  msambArrivalPriceInformationUrl: string;
  msamb: {
    reportFrequency: string;
    priceStatistic: string;
    reportDateObserved: string;
    publicReportReadTested: boolean;
    machineReadableFeedVerified: boolean;
    note: string;
  };
  agmarknetUrl: string;
  ogdMandiPriceCatalogueUrl: string;
  ogdVarietyWiseDailyPricesUrl: string;
  ogdCurrentDailyPriceResourceUrl: string;
  ogdCatalogApiDirectoryUrl: string;
  agmarknet: {
    priceStatistic: string;
    granularity: string;
    catalogApiListed: boolean;
    exactAuthorizedResourceEndpointVerified: boolean;
    projectApiCredentialsVerified: boolean;
    note: string;
  };
  enamLivePriceDashboardUrl: string;
  enamTradeDetailsUrl: string;
  enam: {
    tradeDetailsPagePublic: boolean;
    nationalCoverageOnly: boolean;
    maharashtraMandiCoverageVerifiedForEveryApmc: boolean;
    note: string;
  };
  marketIntelligenceCellMethodologyUrl: string;
  statisticSemantics: { msambAveragePriceIsNotAgmarknetModalPrice: boolean; note: string };
  qualityAndDecisionSafeguards: { notice: string };
  notice: string;
};

type Phase = "idle" | "listening" | "processing" | "speaking";

type CropFlowState =
  | "idle" // Normal AI conversation
  | "recommend" // Step 1: Just showed crop recommendations
  | "selected" // Step 2: Farmer selected a crop, asking for plan confirmation
  | "askDate" // Step 3: Farmer confirmed, asking for start date
  | "schedule"; // Step 4: Generated full schedule

const LS_KEY = "ai_lang";

const LANG_META: {
  code: Language;
  label: string;
  flag: string;
  native: string;
  locale: string;
}[] = [
  {
    code: "hi",
    label: "Hindi",
    flag: "\u{1F1EE}\u{1F1F3}",
    native: "\u0939\u093F\u0902\u0926\u0940",
    locale: "hi-IN",
  },
  {
    code: "en",
    label: "English",
    flag: "\u{1F1EC}\u{1F1E7}",
    native: "English",
    locale: "en-IN",
  },
  {
    code: "mr",
    label: "Marathi",
    flag: "\u{1F1EE}\u{1F1F3}",
    native: "\u092E\u0930\u093E\u0920\u0940",
    locale: "mr-IN",
  },
];

const DESTRUCTIVE_ACTION_COPY: Record<Language, {
  clearChatTitle: string;
  clearChatDescription: string;
  cancel: string;
  confirmClearChat: string;
}> = {
  en: {
    clearChatTitle: "Clear this conversation?",
    clearChatDescription: "This removes the messages currently shown in this voice assistant chat. This action cannot be undone.",
    cancel: "Cancel",
    confirmClearChat: "Clear chat",
  },
  hi: {
    clearChatTitle: "यह बातचीत साफ़ करें?",
    clearChatDescription: "इससे इस वॉइस असिस्टेंट चैट में दिख रहे सभी संदेश हट जाएंगे। इस कार्रवाई को वापस नहीं किया जा सकता।",
    cancel: "रद्द करें",
    confirmClearChat: "चैट साफ़ करें",
  },
  mr: {
    clearChatTitle: "हे संभाषण साफ करायचे?",
    clearChatDescription: "यामुळे या व्हॉइस सहाय्यकातील सध्या दिसणारे सर्व संदेश हटवले जातील. ही कृती पूर्ववत करता येणार नाही.",
    cancel: "रद्द करा",
    confirmClearChat: "संभाषण साफ करा",
  },
};

const UI: Record<
  Language,
  {
    title: string;
    youSaid: string;
    clearChat: string;
    noHistory: string;
    sensorLive: string;
    typeHere: string;
    listening: string;
    processing: string;
    speaking: string;
    errPermission: string;
    errNoSpeech: string;
    errNetwork: string;
    errBrowser: string;
    errAI: string;
    replay: string;
    stopSpeech: string;
    examplesLabel: string;
    greetings: string[];
    pickLang: string;
    langSaved: string;
    examples: string[];
    changeLang: string;
    changeLangTitle: string;
  }
> = {
  en: {
    title: "AI Farm Assistant",
    youSaid: "You",
    clearChat: "Clear chat",
    noHistory: "Ask SENSOTECH AI anything about your farm",
    sensorLive: "Live sensors",
    typeHere: "Type your farming question\u2026",
    listening: "Listening\u2026",
    processing: "AI thinking\u2026",
    speaking: "Speaking\u2026",
    errPermission: "Mic blocked \u2014 type your question below instead.",
    errNoSpeech: "No speech detected \u2014 type your question below.",
    errNetwork: "Network error with voice \u2014 type your question.",
    errBrowser: "Voice not supported here \u2014 use the text box.",
    errAI: "AI request failed. Please try again.",
    replay: "Replay answer",
    stopSpeech: "Stop speaking",
    examplesLabel: "Tap a question to ask instantly:",
    greetings: [
      "Hello! I am sensotech AI, your smart farming assistant. How can I help you today?",
      "Namaste! I am here to help you with your farm. Ask me about crops, soil, or fertilizers.",
    ],
    pickLang: "Please choose your language",
    langSaved: "Language saved!",
    examples: [
      "What is your name?",
      "Which crop should I grow?",
      "Is my soil healthy?",
      "Which fertilizer should I use?",
      "When should I water my farm?",
    ],
    changeLang: "Change Language",
    changeLangTitle: "Change Language",
  },
  mr: {
    title:
      "AI \u0936\u0947\u0924\u0940 \u0938\u0939\u093E\u092F\u094D\u092F\u0915",
    youSaid: "\u0924\u0941\u092E\u094D\u0939\u0940",
    clearChat:
      "\u092C\u093E\u0924\u091A\u0940\u0924 \u0938\u093E\u092B \u0915\u0930\u093E",
    noHistory:
      "\u0924\u0941\u092E\u091A\u094D\u092F\u093E \u0936\u0947\u0924\u093E\u092C\u0926\u094D\u0926\u0932 SENSOTECH AI \u0932\u093E \u0915\u093E\u0939\u0940\u0939\u0940 \u0935\u093F\u091A\u093E\u0930\u093E",
    sensorLive:
      "\u0932\u093E\u0907\u0935\u094D\u0939 \u0938\u0947\u0928\u094D\u0938\u0930",
    typeHere:
      "\u0936\u0947\u0924\u0940\u092C\u0926\u094D\u0926\u0932 \u092A\u094D\u0930\u0936\u094D\u0928 \u091F\u093E\u0907\u092A \u0915\u0930\u093E\u2026",
    listening: "\u0910\u0915\u0924 \u0906\u0939\u0947\u2026",
    processing:
      "AI \u0935\u093F\u091A\u093E\u0930 \u0915\u0930\u0924 \u0906\u0939\u0947\u2026",
    speaking: "\u092C\u094B\u0932\u0924 \u0906\u0939\u0947\u2026",
    errPermission:
      "\u092E\u093E\u0907\u0915 \u092C\u094D\u0932\u0949\u0915 \u2014 \u0916\u093E\u0932\u0940 \u092A\u094D\u0930\u0936\u094D\u0928 \u091F\u093E\u0907\u092A \u0915\u0930\u093E.",
    errNoSpeech:
      "\u0906\u0935\u093E\u091C \u0910\u0915\u0942 \u0906\u0932\u093E \u0928\u093E\u0939\u0940 \u2014 \u0916\u093E\u0932\u0940 \u091F\u093E\u0907\u092A \u0915\u0930\u093E.",
    errNetwork:
      "\u0935\u094D\u0939\u0949\u0907\u0938 \u0928\u0947\u091F\u0935\u0930\u094D\u0915 \u0924\u094D\u0930\u0941\u091F\u0940 \u2014 \u091F\u093E\u0907\u092A \u0915\u0930\u093E.",
    errBrowser:
      "\u0935\u094D\u0939\u0949\u0907\u0938 \u0938\u092E\u0930\u094D\u0925\u093F\u0924 \u0928\u093E\u0939\u0940 \u2014 \u091F\u0947\u0915\u094D\u0938\u094D\u091F \u092C\u0949\u0915\u094D\u0938 \u0935\u093E\u092A\u0930\u093E.",
    errAI:
      "AI \u0935\u093F\u0928\u0902\u0924\u0940 \u0905\u092F\u0936\u0938\u094D\u0935\u0940. \u092A\u0941\u0928\u094D\u0939\u093E \u092A\u094D\u0930\u092F\u0924\u094D\u0928 \u0915\u0930\u093E.",
    replay:
      "\u0909\u0924\u094D\u0924\u0930 \u092A\u0941\u0928\u094D\u0939\u093E \u0910\u0915\u093E",
    stopSpeech: "\u0925\u093E\u0902\u092C\u0935\u093E",
    examplesLabel:
      "\u0925\u0947\u091F \u0935\u093F\u091A\u093E\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u092A\u094D\u0930\u0936\u094D\u0928 \u0926\u093E\u092C\u093E:",
    greetings: [
      "\u0928\u092E\u0938\u094D\u0915\u093E\u0930! \u092E\u0940 SENSOTECH AI \u0906\u0939\u0947, \u0924\u0941\u092E\u091A\u093E \u0936\u093E\u0930\u094D\u0921 \u0936\u0947\u0924\u0940 \u0938\u0939\u093E\u092F\u094D\u092F\u0915. \u092E\u0940 \u0924\u0941\u092E\u093E\u0932\u093E \u0915\u0938\u0947 \u092E\u0926\u0924 \u0915\u0930\u0942 \u0936\u0915\u0924\u094B?",
      "\u0939\u0947\u0932\u094D\u0932\u094B! \u092E\u0940 \u0924\u0941\u092E\u091A\u094D\u092F\u093E \u0936\u0947\u0924\u093E\u0935\u0930 \u0939\u0947\u0930\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0906\u0939\u0947. \u092A\u093F\u0915, \u092E\u093E\u0924\u0940, \u0916\u0924 \u092C\u0926\u094D\u0926\u0932 \u0915\u093E\u0939\u0940\u0939\u0940 \u0935\u093F\u091A\u093E\u0930\u093E.",
    ],
    pickLang:
      "\u0915\u0943\u092A\u092F\u093E \u0924\u0941\u092E\u091A\u0940 \u092D\u093E\u0937\u093E \u0928\u093F\u0935\u0921\u093E",
    langSaved: "\u092D\u093E\u0937\u093E \u0938\u093E\u0935\u0930\u0932\u0940!",
    examples: [
      "\u0924\u0941\u092E\u091A\u0947 \u0928\u093E\u0935 \u0915\u093E\u092F \u0906\u0939\u0947?",
      "\u0915\u094B\u0923\u0924\u0947 \u092A\u0940\u0915 \u0918\u094D\u092F\u093E\u0935\u0947?",
      "\u092E\u093E\u091D\u0940 \u092E\u093E\u0924\u0940 \u0928\u093F\u0930\u094B\u0917\u0940 \u0906\u0939\u0947 \u0915\u093E?",
      "\u0915\u094B\u0923\u0924\u0947 \u0916\u0924 \u0935\u093E\u092A\u0930\u093E\u0935\u0947?",
      "\u0936\u0947\u0924\u093E\u0924 \u092A\u093E\u0923\u0940 \u0915\u0927\u0940 \u0926\u094D\u092F\u093E\u0935\u0947?",
    ],
    changeLang: "\u092D\u093E\u0937\u093E \u092C\u0926\u0932\u093E",
    changeLangTitle: "\u092D\u093E\u0937\u093E \u092C\u0926\u0932\u093E",
  },
  hi: {
    title: "AI \u0916\u0947\u0924\u0940 \u0938\u0939\u093E\u092F\u0915",
    youSaid: "\u0906\u092A",
    clearChat:
      "\u092C\u093E\u0924\u091A\u0940\u0924 \u0938\u093E\u092B \u0915\u0930\u0947\u0902",
    noHistory:
      "\u0905\u092A\u0928\u0947 \u0916\u0947\u0924 \u0915\u0947 \u092C\u093E\u0930\u0947 \u092E\u0947\u0902 SENSOTECH AI \u0938\u0947 \u0915\u0941\u091B \u092D\u0940 \u092A\u0942\u091B\u0947\u0902",
    sensorLive: "\u0932\u093E\u0907\u0935 \u0938\u0947\u0902\u0938\u0930",
    typeHere:
      "\u0916\u0947\u0924\u0940 \u0915\u0947 \u092C\u093E\u0930\u0947 \u092E\u0947\u0902 \u0938\u0935\u093E\u0932 \u091F\u093E\u0907\u092A \u0915\u0930\u0947\u0902\u2026",
    listening: "\u0938\u0941\u0928 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    processing: "AI \u0938\u094B\u091A \u0930\u0939\u093E \u0939\u0948\u2026",
    speaking: "\u092C\u094B\u0932 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    errPermission:
      "\u092E\u093E\u0907\u0915 \u092C\u094D\u0932\u0949\u0915 \u2014 \u0928\u0940\u091A\u0947 \u0938\u0935\u093E\u0932 \u091F\u093E\u0907\u092A \u0915\u0930\u0947\u0902\u0964",
    errNoSpeech:
      "\u0906\u0935\u093E\u091C \u0928\u0939\u0940\u0902 \u0938\u0941\u0928\u093E\u0908 \u0926\u0940 \u2014 \u0928\u0940\u091A\u0947 \u091F\u093E\u0907\u092A \u0915\u0930\u0947\u0902\u0964",
    errNetwork:
      "\u0935\u0949\u0907\u0938 \u0928\u0947\u091F\u0935\u0930\u094D\u0915 \u0924\u094D\u0930\u0941\u091F\u093F \u2014 \u091F\u093E\u0907\u092A \u0915\u0930\u0947\u0902\u0964",
    errBrowser:
      "\u0935\u0949\u0907\u0938 \u0938\u092E\u0930\u094D\u0925\u093F\u0924 \u0928\u0939\u0940\u0902 \u2014 \u091F\u0947\u0915\u094D\u0938\u094D\u091F \u092C\u0949\u0915\u094D\u0938 \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0947\u0902\u0964",
    errAI:
      "AI \u0905\u0928\u0941\u0930\u094B\u0927 \u0935\u093F\u092B\u0932\u0964 \u0926\u094B\u092C\u093E\u0930\u093E \u0915\u094B\u0936\u093F\u0936 \u0915\u0930\u0947\u0902\u0964",
    replay:
      "\u091C\u0935\u093E\u092C \u092B\u093F\u0930 \u0938\u0941\u0928\u0947\u0902",
    stopSpeech: "\u0930\u094B\u0915\u0947\u0902",
    examplesLabel:
      "\u0938\u0940\u0927\u0947 \u092A\u0942\u091B\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0938\u0935\u093E\u0932 \u0926\u092C\u093E\u090F\u0902:",
    greetings: [
      "\u0928\u092E\u0938\u094D\u0924\u0947! \u092E\u0948\u0902 SENSOTECH AI \u0939\u0942\u0902, \u0906\u092A\u0915\u093E \u0938\u094D\u092E\u093E\u0930\u094D\u091F \u092B\u093C\u093E\u0930\u094D\u092E\u093F\u0902\u0917 \u0938\u0939\u093E\u092F\u0915\u0964 \u092E\u0948\u0902 \u0906\u092A\u0915\u0940 \u0915\u0948\u0938\u0947 \u092E\u0926\u0926 \u0915\u0930 \u0938\u0915\u0924\u093E \u0939\u0942\u0902?",
      "\u0939\u0948\u0932\u094B! \u092E\u0948\u0902 \u092F\u0939\u093E\u0902 \u0906\u092A\u0915\u0947 \u0916\u0947\u0924 \u0915\u0947 \u0938\u093E\u0925 \u0939\u0942\u0902\u0964 \u092B\u093C\u0938\u0932, \u092E\u093F\u091F\u094D\u091F\u0940, \u0916\u093E\u0926 \u0915\u0947 \u092C\u093E\u0930\u0947 \u092E\u0947\u0902 \u0915\u0941\u091B \u092D\u0940 \u092A\u0942\u091B\u0947\u0902\u0964",
    ],
    pickLang:
      "\u0915\u0943\u092A\u092F\u093E \u0905\u092A\u0928\u0940 \u092D\u093E\u0937\u093E \u091A\u0941\u0928\u0947\u0902",
    langSaved:
      "\u092D\u093E\u0937\u093E \u0938\u0939\u0947\u091C \u0932\u0940!",
    examples: [
      "\u0906\u092A\u0915\u093E \u0928\u093E\u092E \u0915\u094D\u092F\u093E \u0939\u0948?",
      "\u0915\u094C\u0928 \u0938\u0940 \u092B\u093C\u0938\u0932 \u0932\u0917\u093E\u090F\u0902?",
      "\u092E\u0947\u0930\u0940 \u092E\u093F\u091F\u094D\u091F\u0940 \u0938\u094D\u0935\u0938\u094D\u0925 \u0939\u0948?",
      "\u0915\u094C\u0928 \u0938\u093E \u0916\u093E\u0926 \u0907\u0938\u094D\u0924\u0947\u092E\u093E\u0932 \u0915\u0930\u0947\u0902?",
      "\u0916\u0947\u0924 \u092E\u0947\u0902 \u092A\u093E\u0928\u0940 \u0915\u092C \u0926\u0947\u0902?",
    ],
    changeLang: "\u092D\u093E\u0937\u093E \u092C\u0926\u0932\u0947\u0902",
    changeLangTitle: "\u092D\u093E\u0937\u093E \u092C\u0926\u0932\u0947\u0902",
  },
};

let msgCounter = 0;

function getSavedLang(): Language | null {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v === "hi" || v === "en" || v === "mr") return v;
  } catch {
    /* storage may be blocked */
  }
  return null;
}

function saveLang(l: Language) {
  try {
    localStorage.setItem(LS_KEY, l);
  } catch {
    /* noop */
  }
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */
/*  INTENT DETECTION HELPERS                                                    */
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

function isCropRecommendIntent(q: string): boolean {
  const lower = q.toLowerCase();
  const patterns = [
    "which crop",
    "konsi fasal",
    "konsi phasl",
    "konsi piik",
    "konsi pik",
    "konsa crop",
    "kaun sa crop",
    "kaun si fasal",
    "kaun sa beej",
    "konsi beej",
    "suggest crop",
    "recommend crop",
    "best crop",
    "suitable crop",
    "which crop to",
    "what crop to",
    "ko\u1e47te p\u012bk",
    "ko\u1e47te pik",
    "kounsi fasal",
    "koun sa crop",
    "konsi fasal",
    "konsi fasl",
    "ko\u1e47ate p\u012bk",
    "konate pik",
  ];
  return patterns.some((p) => lower.includes(p));
}

function isYes(q: string): boolean {
  const t = q.trim().toLowerCase();
  const yesWords = [
    "yes",
    "haan",
    "ha",
    "h",
    "y",
    "hooo",
    "hoo",
    "han",
    "hnn",
    "haa",
    "ho",
    "hn",
    "\u0939\u093E\u0901",
    "\u0939\u093E\u0902",
    "\u0939\u094B",
    "\u0939\u093E\u0902",
    "\u0939\u093E\u0902",
  ];
  return yesWords.includes(t);
}

function isNo(q: string): boolean {
  const t = q.trim().toLowerCase();
  const noWords = [
    "no",
    "nahi",
    "na",
    "n",
    "nhi",
    "naa",
    "nah",
    "nahe",
    "naheen",
    "nahin",
    "nahii",
    "\u0928\u0939\u0940\u0902",
    "\u0928\u0939\u0940",
    "\u0928\u093E",
    "\u0928\u093E\u0939\u0940",
    "\u0928\u093E\u0939\u0940",
  ];
  return noWords.includes(t);
}

function extractCropName(q: string, knownCrops: string[]): string | null {
  const lower = q.trim().toLowerCase();
  for (const c of knownCrops) {
    if (lower.includes(c.toLowerCase())) return c;
  }
  const aliases: Record<string, string[]> = {
    Cotton: ["kapas", "kapas", "kapas", "kapas"],
    Pomegranate: ["anaar", "anaar", "dalimb", "dalimb"],
    Soybean: ["soya", "soyabean", "soyabean", "soyabean"],
    Wheat: ["gehu", "gehu", "gehun", "gehun"],
    "Bengal Gram": ["chana", "chana", "chana", "harbara", "harbara"],
    Rice: ["dhan", "dhan", "dhan", "dhan"],
    Maize: ["makka", "makka", "makka", "makka"],
    Turmeric: ["haldi", "haldi", "halad", "halad"],
    Onion: ["pyaaz", "pyaaz", "pyaaz", "kanda", "kanda"],
    Tomato: ["tamatar", "tamatar", "tamatar", "tomato", "tomato"],
    Lemon: ["nimbu", "nimbu", "nimbu", "limbu", "limbu"],
    Groundnut: [
      "moongfali",
      "moongfali",
      "moongfali",
      "shengdana",
      "shengdana",
    ],
    Jowar: ["jowar", "jowar", "jowar", "jowar"],
    Bajra: ["bajra", "bajra", "bajra", "bajra"],
  };
  for (const [crop, names] of Object.entries(aliases)) {
    for (const n of names) {
      if (lower.includes(n)) return crop;
    }
  }
  return null;
}

function looksLikeDate(q: string): boolean {
  const t = q.trim().toLowerCase();
  const months = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
    "\u091C\u0928",
    "\u092B\u093C\u0930",
    "\u092E\u093E\u0930\u094D\u091A",
    "\u0905\u092A\u094D\u0930\u0948",
    "\u092E\u0908",
    "\u091C\u0942\u0928",
    "\u091C\u0941\u0932",
    "\u0905\u0917",
    "\u0938\u093F\u0924\u0902",
    "\u0905\u0915\u094D\u091F\u0942",
    "\u0928\u0935\u0902",
    "\u0926\u093F\u0938\u0902",
    "\u091C\u093E\u0928",
    "\u092B\u0947\u092C",
    "\u092E\u093E\u0930\u094D\u091A",
    "\u090F\u092A\u094D\u0930\u093F",
    "\u092E\u0947",
    "\u091C\u0942\u0928",
    "\u091C\u0941\u0932\u0948",
    "\u0910\u0917",
    "\u0938\u0947\u092A\u094D\u091F\u0940",
    "\u0913\u0915\u094D\u091F\u094B",
    "\u0928\u094B\u0935\u094D\u0939\u0940",
    "\u0921\u093F\u0938\u0947",
  ];
  const hasMonth = months.some((m) => t.includes(m));
  const hasNumber = /\d/.test(t);
  const hasSlash = /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(t);
  const hasDash = /\d{1,2}-\d{1,2}-\d{2,4}/.test(t);
  const hasToday =
    t.includes("today") ||
    t.includes("tomorrow") ||
    t.includes("next week") ||
    t.includes("\u0906\u091C") ||
    t.includes("\u0915\u0932") ||
    t.includes("\u0909\u0926\u094D\u092F\u093E") ||
    t.includes("\u0906\u0939\u093F\u093E\u0932") ||
    t.includes("\u0906\u0924\u093E");
  return hasMonth || hasNumber || hasSlash || hasDash || hasToday;
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */
/*  VOICEAI COMPONENT                                                           */
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

export default function VoiceAI({ farmId, onBack, currentFarmName, farmLocation, allowLegacyMauliFeed, onMenuNavigate }: VoiceAIProps) {
  const [lang, setLang] = useState<Language>(() => getSavedLang() ?? "en");
  const [showPicker, setShowPicker] = useState(() => !getSavedLang());
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const sensor = useSensorData(farmId, allowLegacyMauliFeed);
  const { data: sensorData } = sensor;
  const [phase, setPhase] = useState<Phase>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = getSavedLang();
    if (saved) {
      const greeting = UI[saved].greetings[0];
      return [
        { id: ++msgCounter, role: "ai", text: greeting, timestamp: new Date() },
      ];
    }
    return [];
  });
  const [textInput, setTextInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [lastAIText, setLastAIText] = useState(() => {
    const saved = getSavedLang();
    return saved ? UI[saved].greetings[0] : "";
  });
  const [expertMode, setExpertMode] = useState(false);

  // Crop planning conversation state
  const [cropFlow, setCropFlow] = useState<CropFlowState>("idle");
  const [recommendedCrops, setRecommendedCrops] = useState<string[]>([]);
  const [pdkvReferences, setPdkvReferences] = useState<PdkvCropReferenceGroup[]>([]);
  const [mpkvReferences, setMpkvReferences] = useState<Array<{ crop: string; recommendations: MpkvCropReference[] }>>([]);
  const [vnmkvReferences, setVnmkvReferences] = useState<Array<{ crop: string; recommendations: VnmkvCropReference[] }>>([]);
  const [cropsapSource, setCropsapSource] = useState<CropsapVoiceSource | null>(null);
  const [ipmSource, setIpmSource] = useState<IpmVoiceSource | null>(null);
  const [dbskkvReferences, setDbskkvReferences] = useState<DbskkvVoiceReference[]>([]);
  const [gkmsSource, setGkmsSource] = useState<GkmsVoiceSource | null>(null);
  const [akolaDsaSource, setAkolaDsaSource] = useState<AkolaDsaVoiceSource | null>(null);
  const [mahabeejSource, setMahabeejSource] = useState<MahabeejVoiceSource | null>(null);
  const [hortsapSource, setHortsapSource] = useState<HortsapVoiceSource | null>(null);
  const [gsdaGroundwaterSource, setGsdaGroundwaterSource] = useState<GsdaGroundwaterVoiceSource | null>(null);
  const [icarBhoomiSoilReference, setIcarBhoomiSoilReference] = useState<IcarBhoomiVoiceSource | null>(null);
  const [mahavedhWeatherSource, setMahavedhWeatherSource] = useState<MahavedhWeatherSource | null>(null);
  const [marketPriceSources, setMarketPriceSources] = useState<MarketPriceSources | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>("");

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ui = UI[lang];

  // ── Load TTS voices ───────────────────────────────────────────────────
  useEffect(() => {
    const load = () => {
      voicesRef.current = window.speechSynthesis?.getVoices() ?? [];
    };
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", load);
      stopSpeech();
      recognitionRef.current?.abort();
    };
  }, []);

  // Auto-focus
  useEffect(() => {
    if (!showPicker) setTimeout(() => inputRef.current?.focus(), 300);
  }, [showPicker]);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, phase]);

  // ── Pick best voice ──────────────────────────────────────────────────
  const getBestVoice = useCallback(
    (langCode: string): SpeechSynthesisVoice | null => {
      const voices = voicesRef.current;
      if (!voices.length) return null;
      let v = voices.find((x) => x.lang === langCode);
      if (v) return v;
      const prefix = langCode.split("-")[0];
      v = voices.find((x) => x.lang.toLowerCase().startsWith(prefix));
      if (v) return v;
      return voices.find((x) => x.lang.startsWith("en")) ?? null;
    },
    [],
  );

  // ── Stop speech ────────────────────────────────────────────────────
  const stopSpeech = useCallback(() => {
    if (window.speechSynthesis?.speaking) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // ── Speak text ──────────────────────────────────────────────────────
  const speakText = useCallback(
    (text: string, targetLang?: Language) => {
      if (!window.speechSynthesis) return;
      stopSpeech();
      const l = targetLang ?? lang;
      const langCode = LANG_META.find((m) => m.code === l)?.locale ?? "en-IN";
      let speechText = text;

      if (lang === "hi") {
        speechText = speechText.replace(/SENSOTECH AI/gi, "सेंसोटेक एआई");
      }

      if (lang === "mr") {
        speechText = speechText.replace(/SENSOTECH AI/gi, "सेंसोटेक एआय");
      }

      if (lang === "en") {
        speechText = speechText.replace(/SENSOTECH AI/gi, "Sensotech AI");
      }

      speechText = speechText
        .replace(/📉|🌾|💧|🌱|🌟|👉|🤖/g, "")
        .replace(/\*\*/g, "")
        .replace(/#/g, "")
        .replace(/\n/g, ". ");

      const utter = new SpeechSynthesisUtterance(speechText);

      utter.lang = langCode;
      utter.rate = 0.88;
      utter.pitch = 1.05;
      utter.volume = 1;
      const voice = getBestVoice(langCode);
      if (voice) utter.voice = voice;
      utter.onstart = () => setPhase("speaking");
      utter.onend = () => setPhase("idle");
      utter.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") {
          console.warn("TTS error:", e.error);
        }
        setPhase("idle");
      };
      utterRef.current = utter;
      setTimeout(() => window.speechSynthesis?.speak(utter), 50);
    },
    [lang, getBestVoice, stopSpeech],
  );

  // ── Add message ──────────────────────────────────────────────────────
  const addMessage = (role: "user" | "ai", text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: ++msgCounter, role, text, timestamp: new Date() },
    ]);
  };

  // ── Language selection handler ─────────────────────────────────────
  const handlePickLang = (l: Language) => {
    setLang(l);
    saveLang(l);
    setShowPicker(false);
    setShowLangDropdown(false);
    const greeting = UI[l].greetings[0];
    setLastAIText(greeting);
    setMessages((prev) => {
      const msg = {
        id: ++msgCounter,
        role: "ai" as const,
        text: greeting,
        timestamp: new Date(),
      };
      return [msg];
    });
    speakText(greeting, l);
  };

  const handleChangeLang = (l: Language) => {
    stopSpeech();
    setLang(l);
    saveLang(l);
    setShowLangDropdown(false);
    setError("");
    const greeting = UI[l].greetings[0];
    setLastAIText(greeting);
    setMessages((prev) => {
      const msg = {
        id: ++msgCounter,
        role: "ai" as const,
        text: greeting,
        timestamp: new Date(),
      };
      return [msg];
    });
    speakText(greeting, l);
  };

  // ── API helpers ────────────────────────────────────────────────────
  const callRecommend = async () => {
    setPdkvReferences([]);
    setMpkvReferences([]);
    if (!sensor.isFresh || !sensor.hasCompleteReadings) {
      return lang === "hi"
        ? "फसल की सिफारिश के लिए ताज़ा और पूरी सेंसर रीडिंग चाहिए। पहले सेंसर जांचें।"
        : lang === "mr"
          ? "पीक शिफारशीसाठी नवीन आणि पूर्ण सेन्सर रीडिंग आवश्यक आहेत. आधी सेन्सर तपासा."
          : "Fresh, complete sensor readings are required for a crop screening. Check the sensor first.";
    }

    const resp = await apiFetch("/api/crop-plan/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sensorData,
        language: lang,
        farmId,
        farmLocation,
        sensorStatus: {
          status: sensor.status,
          isFresh: sensor.isFresh,
          isDemoFallback: sensor.isDemoFallback,
          lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
        },
      }),
    });
    const json = await resp.json();
    if (!resp.ok) throw new Error(json.error || json.answer || ui.errAI);
    setRecommendedCrops(json.crops || []);
    setPdkvReferences(
      Array.isArray(json.pdkv2026References) ? (json.pdkv2026References as PdkvCropReferenceGroup[]) : [],
    );
    setMpkvReferences(
      Array.isArray(json.mpkv2026References) ? (json.mpkv2026References as Array<{ crop: string; recommendations: MpkvCropReference[] }>) : [],
    );
    setVnmkvReferences(
      Array.isArray(json.vnmkv2026References) ? (json.vnmkv2026References as Array<{ crop: string; recommendations: VnmkvCropReference[] }>) : [],
    );
    return json.answer || ui.errAI;
  };

  const callConfirm = async (crop: string) => {
    const resp = await apiFetch("/api/crop-plan/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crop, language: lang }),
    });
    const json = await resp.json();
    return json.answer || ui.errAI;
  };

  const callAskDate = async (crop: string) => {
    const resp = await apiFetch("/api/crop-plan/ask-date", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crop, language: lang }),
    });
    const json = await resp.json();
    return json.answer || ui.errAI;
  };

  const callSchedule = async (crop: string, startDate: string) => {
    const resp = await apiFetch("/api/crop-plan/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crop, startDate, language: lang }),
    });
    const json = await resp.json();
    return json.answer || ui.errAI;
  };

  const callGeneralAI = async (question: string) => {
    const resp = await apiFetch("/api/farm-ai/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        language: lang,
        sensorData: {
          moisture: sensorData.moisture,
          ph: sensorData.ph,
          nitrogen: sensorData.nitrogen,
          phosphorus: sensorData.phosphorus,
          potassium: sensorData.potassium,
          temperature: sensorData.temperature,
          ec: sensorData.ec,
          salinity: sensorData.salinity,
          crop: sensorData.crop,
          fertilizer: sensorData.fertilizer,
        },
        farmId,
        farmName: currentFarmName,
        farmLocation,
        cropType: sensor.isDemoFallback ? null : sensorData.crop,
        sensorStatus: {
          status: sensor.status,
          isFresh: sensor.isFresh,
          isDemoFallback: sensor.isDemoFallback,
          lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
        },
      }),
    });

    const json = (await resp.json().catch(() => ({}))) as {
      answer?: string;
      error?: string;
      dataSources?: { cropsapContext?: CropsapVoiceSource; ipmContext?: IpmVoiceSource; dbskkvAgronomy2023Recommendations?: DbskkvVoiceReference[]; gkmsContext?: GkmsVoiceSource; akolaDsaContext?: AkolaDsaVoiceSource; mahabeejContext?: MahabeejVoiceSource; hortsapContext?: HortsapVoiceSource; gsdaGroundwaterSource?: GsdaGroundwaterVoiceSource; icarBhoomiSoilReference?: IcarBhoomiVoiceSource; mahavedhWeatherSource?: MahavedhWeatherSource; marketPriceSources?: MarketPriceSources };
    };
    if (!resp.ok || !json.answer?.trim()) {
      throw new FarmAnswerError(json.error || ui.errAI);
    }
    setCropsapSource(json.dataSources?.cropsapContext?.available ? json.dataSources.cropsapContext : null);
    setIpmSource(json.dataSources?.ipmContext?.available ? json.dataSources.ipmContext : null);
    setDbskkvReferences(Array.isArray(json.dataSources?.dbskkvAgronomy2023Recommendations) ? json.dataSources.dbskkvAgronomy2023Recommendations : []);
    setGkmsSource(json.dataSources?.gkmsContext?.available ? json.dataSources.gkmsContext : null);
    setAkolaDsaSource(json.dataSources?.akolaDsaContext?.available ? json.dataSources.akolaDsaContext : null);
    setMahabeejSource(json.dataSources?.mahabeejContext?.available ? json.dataSources.mahabeejContext : null);
    setHortsapSource(json.dataSources?.hortsapContext?.available ? json.dataSources.hortsapContext : null);
    setGsdaGroundwaterSource(json.dataSources?.gsdaGroundwaterSource?.registered ? json.dataSources.gsdaGroundwaterSource : null);
    setIcarBhoomiSoilReference(json.dataSources?.icarBhoomiSoilReference?.registered ? json.dataSources.icarBhoomiSoilReference : null);
    setMahavedhWeatherSource(json.dataSources?.mahavedhWeatherSource?.registered ? json.dataSources.mahavedhWeatherSource : null);
    setMarketPriceSources(json.dataSources?.marketPriceSources?.registered ? json.dataSources.marketPriceSources : null);
    return json.answer;
  };

  // ── Main ask handler with crop planning flow ───────────────────────
  const askAI = async (question: string) => {
    if (!question.trim()) return;
    setPdkvReferences([]);
    setMpkvReferences([]);
    setVnmkvReferences([]);
    setCropsapSource(null);
    setIpmSource(null);
    setDbskkvReferences([]);
    setGkmsSource(null);
    setAkolaDsaSource(null);
    setMahabeejSource(null);
    setHortsapSource(null);
    setGsdaGroundwaterSource(null);
    setIcarBhoomiSoilReference(null);
    setMahavedhWeatherSource(null);
    setMarketPriceSources(null);
    addMessage("user", question);
    setPhase("processing");
    setError("");
    try {
      let answer: string;
      // ── Expert Call Mode ──
      if (expertMode) {
        const q = question.toLowerCase();

        if (
          q.includes("customer care") ||
          q.includes("expert") ||
          q.includes("specialist") ||
          q.includes("agent") ||
          q.includes("human")
        ) {
          answer =
            lang === "hi"
              ? "📞 क्षमा करें। फिलहाल लाइव Customer Care उपलब्ध नहीं है। कृपया अपना खेती संबंधी प्रश्न बताइए।"
              : lang === "mr"
                ? "📞 क्षमस्व. सध्या Live Customer Care उपलब्ध नाही. कृपया तुमचा शेतीसंबंधित प्रश्न विचारा."
                : "📞 Sorry. Live Customer Care is currently unavailable. Please tell me your farming question.";

          addMessage("ai", answer);
          setLastAIText(answer);
          speakText(answer);
          setPhase("idle");
          return;
        }
        if (expertMode) {
          answer = await callGeneralAI(question);
          setExpertMode(false);

          addMessage("ai", answer);
          setLastAIText(answer);
          speakText(answer);
          setPhase("idle");
          setExpertMode(false);
          return;
        }
      }
      // ── Crop Planning Flow State Machine ──
      if (cropFlow === "idle") {
        // Step 1: Detect recommendation intent
        if (isCropRecommendIntent(question)) {
          answer = await callRecommend();
          setCropFlow("recommend");
        } else {
          answer = await callGeneralAI(question);
        }
      } else if (cropFlow === "recommend") {
        // Step 2: Farmer may have selected a crop or said yes
        const crop = extractCropName(question, recommendedCrops);
        if (crop) {
          setSelectedCrop(crop);
          answer = await callConfirm(crop);
          setCropFlow("selected");
        } else if (isYes(question)) {
          // Yes without crop selection - ask which crop
          if (lang === "hi") {
            answer =
              "\u0915\u0943\u092A\u092F\u093E \u092A\u0939\u0932\u0947 \u092B\u093C\u0938\u0932 \u0915\u093E \u0928\u093E\u092E \u092C\u0924\u093E\u090F\u0902 \u091C\u093F\u0938\u0915\u0947 \u0932\u093F\u090F \u0915\u094D\u0937\u0947\u0924\u0940 \u092F\u094B\u091C\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964";
          } else if (lang === "mr") {
            answer =
              "\u0915\u0943\u092A\u092F\u093E \u0927\u093E\u0932\u0940 \u092A\u093F\u0915\u093E\u091A\u0947 \u0928\u093E\u0935 \u0938\u093E\u0902\u0917\u093E \u091C\u094D\u092F\u093E\u091A\u0940 \u0936\u0947\u0924\u0940 \u092F\u094B\u091C\u0928\u093E \u0939\u0935\u0940 \u0906\u0939\u0947.";
          } else {
            answer =
              "\u{1F33E} Please tell me which crop you want the plan for.";
          }
        } else {
          // Fallback: treat as general question
          answer = await callGeneralAI(question);
          setCropFlow("idle");
        }
      } else if (cropFlow === "selected") {
        // Step 3: Farmer confirmed yes/no for plan
        if (isYes(question)) {
          answer = await callAskDate(selectedCrop);
          setCropFlow("askDate");
        } else if (isNo(question)) {
          if (lang === "hi") {
            answer =
              "\u0920\u0940\u0915 \u0939\u0948\u0964 \u0905\u0917\u0930 \u0906\u092A\u0915\u094B \u0915\u092D\u0940 \u092D\u0940 \u0916\u0947\u0924\u0940 \u092F\u094B\u091C\u0928\u093E \u091A\u093E\u0939\u093F\u090F \u0924\u094B \u0915\u0943\u092A\u092F\u093E \u092E\u0941\u091D\u0947 \u092C\u0924\u093E\u090F\u0902\u0964";
          } else if (lang === "mr") {
            answer =
              "\u091B\u093E\u0928 \u0906\u0939\u0947. \u0906\u0935\u0921\u0932\u094D\u092F\u093E\u0938 \u0936\u0947\u0924\u0940 \u092F\u094B\u091C\u0928\u093E \u0939\u0935\u0940 \u0932\u093E\u0917\u0932\u093E\u0938 \u0924\u0930\u0940 \u0915\u093E\u0916\u093E.";
          } else {
            answer =
              "\u270C\uFE0F No problem! Let me know anytime if you want a cultivation plan.";
          }
          setCropFlow("idle");
        } else {
          // Fallback: treat as general question
          answer = await callGeneralAI(question);
          setCropFlow("idle");
        }
      } else if (cropFlow === "askDate") {
        // Step 4: Farmer provided date
        if (looksLikeDate(question)) {
          answer = await callSchedule(selectedCrop, question);
          setCropFlow("schedule");
        } else {
          // Ask again for date
          if (lang === "hi") {
            answer =
              "\u0915\u0943\u092A\u092F\u093E \u0938\u0939\u0940 \u0924\u093E\u0930\u0940\u0916 \u092C\u0924\u093E\u090F\u0902 \u0909\u0926\u093E\u0939\u0930\u0923: \u201C15 \u091C\u0928\u0935\u0930\u0940 2026\u201D";
          } else if (lang === "mr") {
            answer =
              "\u0915\u0943\u092A\u092F\u093E \u092F\u094B\u0917\u094D\u092F \u0924\u093E\u0930\u0940\u0916 \u0938\u093E\u0902\u0917\u093E \u0909\u0926\u093E\u0939\u0930\u0923: \u201C15 \u091C\u093E\u0928\u0947\u0935\u093E\u0930\u0940 2026\u201D";
          } else {
            answer =
              "\u{1F4C5} Please provide a valid date. Example: \u201C15 January 2026\u201D";
          }
        }
      } else if (cropFlow === "schedule") {
        // Step 5: After schedule, reset to idle for general questions
        answer = await callGeneralAI(question);
        setCropFlow("idle");
      } else {
        answer = await callGeneralAI(question);
      }

      addMessage("ai", answer);
      setLastAIText(answer);
      speakText(answer);
    } catch (cause) {
      setError(cause instanceof FarmAnswerError ? cause.message : ui.errAI);
      setPhase("idle");
    }
  };

  // ── Replay last AI response ─────────────────────────────────────────

  const handleReplay = () => {
    if (!lastAIText) return;
    if (phase === "speaking") {
      stopSpeech();
      setPhase("idle");
    } else {
      speakText(lastAIText);
    }
  };

  // ── Text send ──────────────────────────────────────────────────────
  const handleTextSend = async () => {
    const q = textInput.trim();
    if (!q || isSending || phase === "processing") return;
    setTextInput("");
    setIsSending(true);
    await askAI(q);
    setIsSending(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleTextSend();
  };

  // ── Example question tap ───────────────────────────────────────────
  const handleExampleTap = async (ex: string) => {
    if (phase === "processing" || isSending) return;
    setIsSending(true);
    await askAI(ex);
    setIsSending(false);
    inputRef.current?.focus();
  };

  // ── Voice recognition ───────────────────────────────────────────────
  const startListening = () => {
    if (phase !== "idle") {
      recognitionRef.current?.abort();
      stopSpeech();
      setPhase("idle");
      return;
    }
    setError("");
    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SR) {
      setError(ui.errBrowser);
      return;
    }
    const recognition: SpeechRecognition = new SR();
    const locale = LANG_META.find((m) => m.code === lang)?.locale ?? "en-IN";
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    setPhase("listening");
    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      setIsSending(true);
      await askAI(transcript);
      setIsSending(false);
    };
    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === "aborted") return;
      if (
        e.error === "not-allowed" ||
        e.error === "audio-capture" ||
        e.error === "service-not-allowed"
      ) {
        setError(ui.errPermission);
      } else if (e.error === "network") {
        setError(ui.errNetwork);
      } else {
        setError(ui.errNoSpeech);
      }
      setPhase("idle");
    };
    recognition.onend = () => setPhase((p) => (p === "listening" ? "idle" : p));
    recognition.start();
  };

  const formatTime = (d: Date) =>
    d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const isbusy = phase === "processing" || isSending;

  const phaseColor = {
    listening: {
      bg: "rgba(239,68,68,0.15)",
      border: "rgba(239,68,68,0.4)",
      dot: "#ef4444",
      text: "#fca5a5",
    },
    processing: {
      bg: "rgba(245,158,11,0.15)",
      border: "rgba(245,158,11,0.4)",
      dot: "#f59e0b",
      text: "#fcd34d",
    },
    speaking: {
      bg: "rgba(96,165,250,0.15)",
      border: "rgba(96,165,250,0.4)",
      dot: "#60a5fa",
      text: "#93c5fd",
    },
    idle: null,
  }[phase];

  // ────────────────────────────────────────────────────────────────
  // Language Picker Screen
  // ────────────────────────────────────────────────────────────────
  if (showPicker) {
    return (
      <div
        className="relative min-h-screen flex flex-col items-center justify-center"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920&q=80')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          
        }}
      >
        <div
          className="absolute inset-0"
          style={{ background: "rgba(0,6,0,0.84)" }}
        />
        <div className="relative z-10 flex flex-col items-center gap-6 w-full max-w-sm px-6">
          <div className="flex items-center gap-2">
            <Leaf size={18} color="#4ade80" />
            <span className="text-white/50 text-xs font-bold tracking-widest">
              SENSOTECH
            </span>
          </div>
          <h1 className="text-white text-lg font-bold text-center">
            {ui.pickLang}
          </h1>
          <div className="flex flex-col gap-3 w-full">
            {LANG_META.map((l) => (
              <button
                key={l.code}
                onClick={() => handlePickLang(l.code)}
                className="flex items-center gap-4 rounded-2xl px-5 py-4 text-left transition-all duration-200 active:scale-95"
                style={{
                  background: "rgba(74,222,128,0.08)",
                  border: "1px solid rgba(74,222,128,0.22)",
                }}
              >
                <span className="text-2xl">{l.flag}</span>
                <div>
                  <p className="text-white font-bold text-base">{l.native}</p>
                  <p className="text-white/35 text-xs">{l.label}</p>
                </div>
                <div
                  className="ml-auto w-6 h-6 rounded-full flex items-center justify-center"
                  style={{
                    background: "rgba(74,222,128,0.15)",
                    border: "1px solid rgba(74,222,128,0.3)",
                  }}
                >
                  <span className="text-green-400 text-xs">\u2192</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="sens-app-screen sens-app-voice relative min-h-screen flex flex-col"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920&q=80')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        
      }}
    >
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0,6,0,0.84)" }}
      />

      <div className="sens-app-inner relative z-10 flex flex-col min-h-screen">
        {/* ── Header ── */}
        <div
          className="sens-app-header flex items-center gap-3 px-4 py-4 flex-shrink-0"
          style={{ borderBottom: "1px solid rgba(74,222,128,0.13)" }}
        >
          <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
          <button
            onClick={onBack}
            className="sens-adaptive-touch-target w-9 h-9 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(74,222,128,0.1)",
              border: "1px solid rgba(74,222,128,0.28)",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4ade80"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <Leaf size={12} color="#4ade80" />
              <span className="text-white/45 text-xs font-bold tracking-widest">
                SENSOTECH
              </span>
            </div>
            <h1 className="text-white font-black text-base leading-tight">
              {ui.title}
            </h1>
          </div>

          {/* Phase badge */}
          {phaseColor && (
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{
                background: phaseColor.bg,
                border: `1px solid ${phaseColor.border}`,
              }}
            >
              <div
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: phaseColor.dot }}
              />
              <span
                className="text-xs font-medium"
                style={{ color: phaseColor.text }}
              >
                {phase === "listening"
                  ? ui.listening
                  : phase === "speaking"
                    ? ui.speaking
                    : ui.processing}
              </span>
            </div>
          )}

          {/* Replay */}
          {phase === "idle" && lastAIText && (
            <button
              onClick={handleReplay}
              className="sens-adaptive-touch-target sens-icon-button w-9 h-9 rounded-full flex items-center justify-center transition-all"
              style={{
                background: "rgba(96,165,250,0.1)",
                border: "1px solid rgba(96,165,250,0.28)",
              }}
              title={ui.replay}
              aria-label={ui.replay}
            >
              <Volume2 size={15} color="#93c5fd" />
            </button>
          )}
          {/* Stop speech */}
          {phase === "speaking" && (
            <button
              onClick={() => {
                stopSpeech();
                setPhase("idle");
              }}
              className="sens-adaptive-touch-target sens-icon-button w-9 h-9 rounded-full flex items-center justify-center transition-all"
              style={{
                background: "rgba(96,165,250,0.15)",
                border: "1px solid rgba(96,165,250,0.5)",
              }}
              title={ui.stopSpeech}
              aria-label={ui.stopSpeech}
            >
              <VolumeX size={15} color="#60a5fa" />
            </button>
          )}
          {/* Clear chat */}
          {messages.length > 0 && phase === "idle" && !lastAIText && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  className="sens-adaptive-touch-target sens-destructive-icon h-9 w-9"
                  aria-label={ui.clearChat}
                  title={ui.clearChat}
                >
                  <Trash2 size={14} />
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="sens-destructive-dialog">
                <div className="sens-destructive-dialog-icon">
                  <Trash2 size={20} />
                </div>
                <AlertDialogHeader className="sens-destructive-dialog-header">
                  <AlertDialogTitle className="sens-destructive-dialog-title">
                    {DESTRUCTIVE_ACTION_COPY[lang].clearChatTitle}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="sens-destructive-dialog-description">
                    {DESTRUCTIVE_ACTION_COPY[lang].clearChatDescription}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="sens-destructive-dialog-footer">
                  <AlertDialogCancel className="sens-destructive-cancel">
                    {DESTRUCTIVE_ACTION_COPY[lang].cancel}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="sens-destructive-confirm"
                    onClick={() => {
                      setMessages([]);
                      setError("");
                      setLastAIText("");
                      setCropFlow("idle");
                    }}
                  >
                    {DESTRUCTIVE_ACTION_COPY[lang].confirmClearChat}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* ── Language switch bar ── */}
        <div className="relative flex-shrink-0 mx-4 mt-2">
          <button
            onClick={() => setShowLangDropdown((s) => !s)}
            className="sens-adaptive-touch-target flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all"
            style={{
              background: "rgba(74,222,128,0.08)",
              border: "1px solid rgba(74,222,128,0.2)",
              color: "#4ade80",
            }}
          >
            <Globe2 size={13} />
            <span>{LANG_META.find((m) => m.code === lang)?.native}</span>
            <ChevronDown size={12} />
          </button>
          {showLangDropdown && (
            <div
              className="absolute top-full left-0 mt-1 rounded-xl overflow-hidden z-50"
              style={{
                background: "rgba(0,10,0,0.95)",
                border: "1px solid rgba(74,222,128,0.2)",
                boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
              }}
            >
              <div
                className="px-3 py-2"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
              >
                <p className="text-white/30 text-xs font-bold">
                  {ui.changeLangTitle}
                </p>
              </div>
              {LANG_META.map((l) => (
                <button
                  key={l.code}
                  onClick={() => handleChangeLang(l.code)}
                  className="flex items-center gap-3 w-full text-left px-3 py-2.5 transition-all hover:bg-white/5"
                >
                  <span className="text-base">{l.flag}</span>
                  <div className="flex-1">
                    <p
                      className={`text-sm font-medium ${l.code === lang ? "text-green-400" : "text-white/80"}`}
                    >
                      {l.native}
                    </p>
                    <p className="text-white/30 text-xs">{l.label}</p>
                  </div>
                  {l.code === lang && (
                    <div className="w-2 h-2 rounded-full bg-green-400" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Sensor strip ── */}
        <div className="flex items-center gap-1.5 mx-4 mt-2 flex-shrink-0 flex-wrap">
          <div className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${sensor.isFresh ? "bg-green-400 animate-pulse" : "bg-amber-400"}`} />
          <span className="text-white/55 text-xs flex-shrink-0">
            {sensor.isFresh ? ui.sensorLive : sensor.message}
          </span>
          {[
            { label: `\u{1F4A7} ${sensorData.moisture === null ? "—" : sensorData.moisture + "%"}`, c: "#60a5fa" },
            { label: `pH ${sensorData.ph === null ? "—" : sensorData.ph}`, c: "#fde047" },
            { label: `N ${sensorData.nitrogen === null ? "—" : sensorData.nitrogen}`, c: "#4ade80" },
            { label: `P ${sensorData.phosphorus === null ? "—" : sensorData.phosphorus}`, c: "#c084fc" },
            { label: `K ${sensorData.potassium === null ? "—" : sensorData.potassium}`, c: "#fb923c" },
          ].map((s) => (
            <span
              key={s.label}
              className="text-xs px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={{
                background: `${s.c}15`,
                color: s.c,
                border: `1px solid ${s.c}35`,
              }}
            >
              {s.label}
            </span>
          ))}
        </div>

        {/* ── Chat area ── */}
        <div
          className="sens-voice-chat flex-1 overflow-y-auto px-4 pt-4 pb-2"
          onClick={() => setShowLangDropdown(false)}
        >
          {messages.length === 0 ? (
            <div className="flex flex-col gap-2 pt-2">
              <p className="text-white/30 text-sm text-center pb-1">
                {ui.noHistory}
              </p>
              <p className="text-white/25 text-xs text-center">
                {ui.examplesLabel}
              </p>
              <div className="flex flex-col gap-2 mt-1">
                {ui.examples.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => handleExampleTap(ex)}
                    disabled={isbusy}
                    className="sens-secondary-button sens-secondary-button--pill text-left rounded-xl px-4 py-3 transition-all duration-150"
                    style={{
                      background: "rgba(74,222,128,0.06)",
                      border: "1px solid rgba(74,222,128,0.18)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-green-400 text-sm flex-shrink-0">
                        \u2192
                      </span>
                      <span className="text-white/70 text-sm">{ex}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {messages.map((msg, idx) => {
                const isLastAI =
                  msg.role === "ai" && idx === messages.length - 1;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "ai" && (
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-1 flex-shrink-0"
                        style={{
                          background: "linear-gradient(135deg,#15803d,#4ade80)",
                        }}
                      >
                        <span className="text-xs">🤖</span>
                      </div>
                    )}
                    <div style={{ maxWidth: "82%" }}>
                      <div
                        className="rounded-2xl px-4 py-3"
                        style={
                          msg.role === "user"
                            ? {
                                background: "rgba(74,222,128,0.13)",
                                border: "1px solid rgba(74,222,128,0.26)",
                                borderBottomRightRadius: 4,
                              }
                            : {
                                background: "rgba(0,12,0,0.92)",
                                border: "1px solid rgba(74,222,128,0.16)",
                                borderBottomLeftRadius: 4,
                              }
                        }
                      >
                        {msg.role === "user" && (
                          <p className="text-green-300/70 text-xs font-semibold mb-0.5">
                            {ui.youSaid}
                          </p>
                        )}
                        {msg.role === "ai" && (
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-green-400 text-xs font-bold">
                              🤖 SENSOTECH AI
                            </p>
                            <button
                              onClick={() => {
                                if (phase === "speaking" && isLastAI) {
                                  stopSpeech();
                                  setPhase("idle");
                                } else {
                                  setLastAIText(msg.text);
                                  speakText(msg.text);
                                }
                              }}
                              className="sens-icon-button ml-2 w-8 h-8 flex items-center justify-center rounded-full transition-all"
                              style={{
                                background:
                                  isLastAI && phase === "speaking"
                                    ? "rgba(96,165,250,0.2)"
                                    : "rgba(74,222,128,0.08)",
                                border: `1px solid ${isLastAI && phase === "speaking" ? "rgba(96,165,250,0.4)" : "rgba(74,222,128,0.15)"}`,
                              }}
                              title={
                                isLastAI && phase === "speaking"
                                  ? ui.stopSpeech
                                  : ui.replay
                              }
                              aria-label={isLastAI && phase === "speaking" ? ui.stopSpeech : ui.replay}
                            >
                              {isLastAI && phase === "speaking" ? (
                                <VolumeX size={11} color="#60a5fa" />
                              ) : (
                                <Volume2 size={11} color="#4ade80" />
                              )}
                            </button>
                          </div>
                        )}
                        <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      </div>
                      <p className="text-white/18 text-xs mt-0.5 px-1 text-right">
                        {formatTime(msg.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {pdkvReferences.length > 0 && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(20,83,45,0.18)",
                    border: "1px solid rgba(74,222,128,0.22)",
                  }}
                >
                  <p className="text-green-300 text-xs font-bold mb-1">
                    {lang === "hi"
                      ? "PDKV 2025–26 ke matched research references"
                      : lang === "mr"
                        ? "PDKV 2025–26 मधील जुळणारे संशोधन संदर्भ"
                        : "PDKV 2025–26 matched research references"}
                  </p>
                  <p className="text-white/45 text-xs leading-relaxed mb-2">
                    {lang === "hi"
                      ? "Ye crop-suitability ranking nahi hai. Sirf sambandhit research records hain."
                      : lang === "mr"
                        ? "ही पीक-योग्यता क्रमवारी नाही; हे फक्त संबंधित संशोधन संदर्भ आहेत."
                        : "These are related research references only, not evidence that a crop is suitable to plant."}
                  </p>
                  {pdkvReferences.map((group) => (
                    <div key={group.crop} className="mb-2 last:mb-0">
                      <p className="text-white/75 text-xs font-semibold mb-1">{group.crop}</p>
                      {group.recommendations.map((item) => (
                        <a
                          key={item.id}
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-green-300/90 underline underline-offset-2 py-1"
                        >
                          {item.sourceRecommendationNumber ? `#${item.sourceRecommendationNumber} · ` : ""}{item.title} · {item.sourcePage} ↗
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {mpkvReferences.length > 0 && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(76,29,149,0.16)",
                    border: "1px solid rgba(167,139,250,0.22)",
                  }}
                >
                  <p className="text-violet-300 text-xs font-bold mb-1">
                    {lang === "hi"
                      ? "MPKV Rahuri 2026 ke matched research references"
                      : lang === "mr"
                        ? "MPKV राहुरी २०२६ मधील जुळणारे संशोधन संदर्भ"
                        : "MPKV Rahuri 2026 matched research references"}
                  </p>
                  <p className="text-white/45 text-xs leading-relaxed mb-2">
                    {lang === "hi"
                      ? "Ye research references hain, crop suitability ya exact dose ki guarantee nahi."
                      : lang === "mr"
                        ? "हे संशोधन संदर्भ आहेत; पीक-योग्यता किंवा अचूक मात्रेची हमी नाही."
                        : "Research references only; they are not a crop-suitability ranking or exact input prescription."}
                  </p>
                  {mpkvReferences.map((group) => (
                    <div key={group.crop} className="mb-2 last:mb-0">
                      <p className="text-white/75 text-xs font-semibold mb-1">{group.crop}</p>
                      {group.recommendations.map((item) => (
                        <a
                          key={item.id}
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={item.applicability + " | " + item.matchReason + " | " + item.verificationStatus}
                          className="block text-xs text-violet-300/90 underline underline-offset-2 py-1"
                        >
                          #{item.sourceRecommendationNumber} · {item.title} · {item.sourcePage} ↗
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {vnmkvReferences.length > 0 && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(120,53,15,0.16)",
                    border: "1px solid rgba(251,191,36,0.22)",
                  }}
                >
                  <p className="text-amber-300 text-xs font-bold mb-1">
                    {lang === "hi"
                      ? "VNMKV Parbhani 2026 variety-release references"
                      : lang === "mr"
                        ? "VNMKV परभणी २०२६ वाण-मुक्तता संदर्भ"
                        : "VNMKV Parbhani 2026 variety-release references"}
                  </p>
                  <p className="text-white/45 text-xs leading-relaxed mb-2">
                    {lang === "hi"
                      ? "Ye release references hain, kheti ke liye suitability ki guarantee nahi."
                      : lang === "mr"
                        ? "हे वाण-मुक्तता संदर्भ आहेत; लागवडीसाठी योग्यतेची हमी नाही."
                        : "Release references only; they do not confirm crop suitability or a full cultivation package."}
                  </p>
                  {vnmkvReferences.map((group) => (
                    <div key={group.crop} className="mb-2 last:mb-0">
                      <p className="text-white/75 text-xs font-semibold mb-1">{group.crop}</p>
                      {group.recommendations.map((item) => (
                        <a
                          key={item.id}
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={item.applicability + " | " + item.verificationStatus}
                          className="block text-xs text-amber-300/90 underline underline-offset-2 py-1"
                        >
                          {item.title} · {item.sourcePage} ↗
                        </a>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {dbskkvReferences.length > 0 && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(180,83,9,0.14)",
                    border: "1px solid rgba(251,191,36,0.22)",
                  }}
                >
                  <p className="text-amber-300 text-xs font-bold mb-1">
                    {lang === "hi"
                      ? "DBSKKV 2023 ke historical Konkan rice references"
                      : lang === "mr"
                        ? "DBSKKV २०२३ ऐतिहासिक कोकण भात संदर्भ"
                        : "DBSKKV 2023 historical Konkan rice references"}
                  </p>
                  <p className="text-white/45 text-xs leading-relaxed mb-2">
                    {lang === "hi"
                      ? "Ye purane research records hain, aaj ki sowing advice nahi."
                      : lang === "mr"
                        ? "हे जुने संशोधन संदर्भ आहेत; आजचा पेरणी सल्ला नाही."
                        : "Historical research only; not a current-season sowing instruction."}
                  </p>
                  {dbskkvReferences.map((source) => (
                    <div key={source.id} className="mb-2 last:mb-0 rounded-lg border border-white/10 bg-black/20 p-2">
                      <p className="text-white/85 text-xs font-semibold">{source.district} · {source.title}</p>
                      {source.sowingWindows.map((window) => (
                        <p key={window.meteorologicalWeek} className="mt-1 text-[10px] leading-relaxed text-white/65">
                          {window.meteorologicalWeek} ({window.calendarWindow}) · Early: {window.earlyVarieties.join(", ") || "—"} · Mid-late: {window.midLateVarieties.join(", ") || "—"} · Late: {window.lateVarieties.join(", ") || "—"}
                        </p>
                      ))}
                      <p className="mt-1 text-[10px] leading-relaxed text-amber-100/70">{source.verificationStatus}</p>
                      <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-[10px] text-amber-200 underline">Open DBSKKV source ↗</a>
                    </div>
                  ))}
                </div>
              )}


              {gkmsSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(12,74,110,0.18)",
                    border: "1px solid rgba(56,189,248,0.24)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sky-200 text-xs font-bold">IMD GKMS official district bulletin</p>
                    <a href={gkmsSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-200 text-xs underline">Open IMD PDF ↗</a>
                  </div>
                  <p className="mt-1 text-white/50 text-[10px]">{gkmsSource.district} district · Retrieved {new Date(gkmsSource.retrievedAt).toLocaleString()}</p>
                  <p className="mt-2 text-sky-100/75 text-[10px] leading-relaxed">{gkmsSource.notice}</p>
                </div>
              )}

              {akolaDsaSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(77,124,15,0.14)",
                    border: "1px solid rgba(163,230,53,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-lime-200 text-xs font-bold">Maharashtra DES · Akola district baseline · {akolaDsaSource.referenceYear}</p>
                    <a href={akolaDsaSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-lime-200 text-xs underline">Open official report ↗</a>
                  </div>
                  <p className="mt-1 text-white/55 text-[10px]">Published {akolaDsaSource.issueDate} · {akolaDsaSource.provisional ? "Area figures marked provisional" : "Annual statistics"}</p>
                  {akolaDsaSource.landUse && (
                    <p className="mt-2 text-[10px] leading-relaxed text-lime-100/80">
                      Cultivable area {akolaDsaSource.landUse.cultivableAreaHa.toLocaleString("en-IN")} ha · Area sown more than once {akolaDsaSource.landUse.areaSownMoreThanOnceHa.toLocaleString("en-IN")} ha
                    </p>
                  )}
                  <p className="mt-1 text-[10px] leading-relaxed text-white/65">
                    Crop-area figures: {akolaDsaSource.cropAreas.map((item) => item.category + " " + item.areaHa.toLocaleString("en-IN") + " ha").join(" · ")}
                  </p>
                  <p className="mt-2 text-[10px] leading-relaxed text-lime-100/70">{akolaDsaSource.notice}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-white/40">
                    Extracted tables: {akolaDsaSource.sourceTables.map((item) => item.table).join(", ")}. Tables not yet ingested: {akolaDsaSource.notIngestedTables.map((item) => item.table).join(", ")}.
                  </p>
                </div>
              )}

              {mahabeejSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(6,78,59,0.18)",
                    border: "1px solid rgba(52,211,153,0.24)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-emerald-200 text-xs font-bold">MAHABEEJ / MSSCL R&amp;D portfolio references</p>
                    <a href={mahabeejSource.researchSourceUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-200 text-xs underline">Open official R&amp;D page ↗</a>
                  </div>
                  <p className="mt-1 text-white/50 text-[10px]">Catalogue website update: {mahabeejSource.catalogueUpdatedAt}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {mahabeejSource.references.map((item) => (
                      <a key={item.id} href={item.sourceUrl} target="_blank" rel="noopener noreferrer" title={item.applicabilityNote + " " + item.verificationStatus} className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 text-[10px] text-emerald-100 underline">
                        {item.crop} · {item.variety}
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/70">{mahabeejSource.notice}</p>
                </div>
              )}

              {hortsapSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(120,53,15,0.16)",
                    border: "1px solid rgba(251,191,36,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-amber-200 text-xs font-bold">HORTSAP · ICAR-NRIIPM historical surveillance · {hortsapSource.reportYear}</p>
                    <div className="flex gap-3 text-xs">
                      <a href={hortsapSource.annualReportUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">Annual report ↗</a>
                      <a href={hortsapSource.currentPortalUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">Current portal ↗</a>
                    </div>
                  </div>
                  <p className="mt-1 text-white/55 text-[10px]">{hortsapSource.crop}{hortsapSource.district ? " · " + hortsapSource.district : " · Maharashtra coverage"}</p>
                  {hortsapSource.cropCoverage && (
                    <p className="mt-1 text-white/70 text-[10px] leading-relaxed">
                      2025 programme coverage: {hortsapSource.cropCoverage.areaHa.toLocaleString("en-IN")} ha · {hortsapSource.cropCoverage.districts} districts · {hortsapSource.cropCoverage.villages} villages · {hortsapSource.cropCoverage.pestScoutEntries.toLocaleString("en-IN")} scout entries.
                    </p>
                  )}
                  {hortsapSource.matchedObservations.map((item) => (
                    <p key={item.id} className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2 text-amber-100 text-[10px] leading-relaxed">
                      2025: {item.pest} crossed ETL in {item.etCrossedVillages} villages{item.reportingWindow ? " · " + item.reportingWindow : ""}.
                    </p>
                  ))}
                  <p className="mt-2 text-amber-100/70 text-[10px] leading-relaxed">{hortsapSource.notice}</p>
                </div>
              )}

              {gsdaGroundwaterSource?.registered && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(8,145,178,0.10)",
                    border: "1px solid rgba(34,211,238,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-cyan-200 text-xs font-bold">GSDA Maharashtra · groundwater source registry</p>
                    <span className="text-cyan-200 text-[10px]">Catalogued · not ingested</span>
                  </div>
                  <p className="mt-1 text-white/65 text-[10px]">{gsdaGroundwaterSource.manualMonthlyDataset.title} · {gsdaGroundwaterSource.manualMonthlyDataset.period}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a href={gsdaGroundwaterSource.manualMonthlyDataset.datasetUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-200 underline">NWDP dataset ↗</a>
                    <a href={gsdaGroundwaterSource.rechargePriorityMapsUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-200 underline">Recharge maps ↗</a>
                    <a href={gsdaGroundwaterSource.nationalHydrologyProjectUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-200 underline">GSDA NHP ↗</a>
                  </div>
                  <p className="mt-2 text-cyan-100/70 text-[10px] leading-relaxed">{gsdaGroundwaterSource.notice}</p>
                  <p className="mt-1 text-amber-100/70 text-[10px] leading-relaxed">{gsdaGroundwaterSource.telemetry.notice}</p>
                </div>
              )}

              {icarBhoomiSoilReference?.registered && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(139,92,246,0.10)",
                    border: "1px solid rgba(167,139,250,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-violet-200 text-xs font-bold">ICAR-NBSS&LUP · BHOOMI soil-map catalogue</p>
                    <span className="text-violet-200 text-[10px]">Mapped reference · not a farm test</span>
                  </div>
                  <p className="mt-1 text-white/65 text-[10px]">2025 thematic layers listed by the official portal:</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {icarBhoomiSoilReference.fertilityLayers.map((layer) => (
                      <span key={layer.id} className="rounded-md border border-violet-400/20 bg-black/20 px-2 py-1 text-[10px] text-violet-100">
                        {layer.label}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-white/60 text-[10px]">Soil resource scales: {icarBhoomiSoilReference.soilResourceScales.map((item) => item.scale).join(" · ")}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a href={icarBhoomiSoilReference.portalUrl} target="_blank" rel="noopener noreferrer" className="text-violet-200 underline">Open BHOOMI portal ↗</a>
                    <a href={icarBhoomiSoilReference.servicesCatalogueUrl} target="_blank" rel="noopener noreferrer" className="text-violet-200 underline">Layer catalogue ↗</a>
                    <a href={icarBhoomiSoilReference.researchMethodologyUrl} target="_blank" rel="noopener noreferrer" className="text-violet-200 underline">Research & services ↗</a>
                  </div>
                  <p className="mt-2 text-violet-100/70 text-[10px] leading-relaxed">{icarBhoomiSoilReference.notice}</p>
                </div>
              )}

              {mahavedhWeatherSource?.registered && (
                <div className="ml-9 rounded-2xl px-4 py-3" style={{ background: "rgba(14,116,144,0.12)", border: "1px solid rgba(56,189,248,0.22)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sky-200 text-xs font-bold">MAHAvedh · Maharashtra AWS network</p>
                    <span className="text-sky-200 text-[10px]">Registered · not ingested</span>
                  </div>
                  <p className="mt-1 text-white/65 text-[10px]">Government ToR documents 10-minute measurements for {mahavedhWeatherSource.documentedParameters.map((item) => item.label).join(", ")}.</p>
                  <p className="mt-1 text-white/65 text-[10px]">Separate sources list {mahavedhWeatherSource.stationCountEvidence.map((item) => item.count.toLocaleString("en-IN")).join(" and ")} stations; the discrepancy is unresolved.</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a href={mahavedhWeatherSource.portalUrl} target="_blank" rel="noopener noreferrer" className="text-sky-200 underline">MahaRain portal ↗</a>
                    <a href={mahavedhWeatherSource.skymetApiRequestUrl} target="_blank" rel="noopener noreferrer" className="text-sky-200 underline">Skymet API request ↗</a>
                    <a href={mahavedhWeatherSource.governmentAuditTermsUrl} target="_blank" rel="noopener noreferrer" className="text-sky-200 underline">Government AWS ToR ↗</a>
                  </div>
                  <p className="mt-2 text-sky-100/70 text-[10px] leading-relaxed">{mahavedhWeatherSource.publicRainfallSummary.notice}</p>
                  <p className="mt-1 text-amber-100/70 text-[10px] leading-relaxed">{mahavedhWeatherSource.qualityControls.notice}</p>
                  <p className="mt-1 text-white/60 text-[10px] leading-relaxed">{mahavedhWeatherSource.notice}</p>
                </div>
              )}

              {marketPriceSources?.registered && (
                <div className="ml-9 rounded-2xl px-4 py-3" style={{ background: "rgba(146,64,14,0.12)", border: "1px solid rgba(251,191,36,0.22)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-amber-200 text-xs font-bold">Maharashtra mandi prices · source registry</p>
                    <span className="text-amber-200 text-[10px]">Registered · not ingested</span>
                  </div>
                  <p className="mt-1 text-white/65 text-[10px]">MSAMB average price and AGMARKNET modal price are different measures. Daily prices remain specific to the APMC, variety/grade, date and unit.</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a href={marketPriceSources.msambDailyReportUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">MSAMB daily report ↗</a>
                    <a href={marketPriceSources.msambArrivalPriceInformationUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">MSAMB APMC prices ↗</a>
                    <a href={marketPriceSources.ogdMandiPriceCatalogueUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">AGMARKNET data ↗</a>
                    <a href={marketPriceSources.enamLivePriceDashboardUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 underline">e-NAM prices ↗</a>
                  </div>
                  <p className="mt-2 text-amber-100/70 text-[10px] leading-relaxed">{marketPriceSources.statisticSemantics.note}</p>
                  <p className="mt-1 text-amber-100/70 text-[10px] leading-relaxed">{marketPriceSources.qualityAndDecisionSafeguards.notice}</p>
                  <p className="mt-1 text-white/60 text-[10px] leading-relaxed">{marketPriceSources.notice}</p>
                </div>
              )}

              {cropsapSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(146,64,14,0.14)",
                    border: "1px solid rgba(251,191,36,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-amber-300 text-xs font-bold">CROPSAP public pest-surveillance reference</p>
                    <a href={cropsapSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-amber-200 text-xs underline">Official register ↗</a>
                  </div>
                  <p className="mt-1 text-white/45 text-[11px]">
                    {cropsapSource.district?.name}{cropsapSource.crop ? " · " + cropsapSource.crop.name : ""} · {cropsapSource.totalAdvisories} matching source records
                  </p>
                  <div className="mt-2 space-y-2">
                    {cropsapSource.advisories.slice(0, 4).map((item) => (
                      <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-white/85 text-xs font-semibold">{item.crop} · {item.pest}</p>
                          <span className="text-amber-200 text-[10px]">{item.incidenceStatus}</span>
                        </div>
                        <p className="text-white/45 text-[10px] mt-1">{item.advisoryDate} · {item.taluka} · {item.village}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-amber-100/70 text-[10px] leading-relaxed mt-2">{cropsapSource.notice}</p>
                </div>
              )}

              {ipmSource?.available && (
                <div
                  className="ml-9 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(6,78,59,0.16)",
                    border: "1px solid rgba(52,211,153,0.22)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-emerald-300 text-xs font-bold">ICAR-NRIIPM integrated pest management</p>
                    <div className="flex gap-3 text-xs">
                      <a href={ipmSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-200 underline">IPM modules ↗</a>
                      <a href={ipmSource.principlesSourceUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-200 underline">Principles ↗</a>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2">
                    {[...ipmSource.localModules, ...ipmSource.generalGuides].map((item) => (
                      <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                        <p className="text-white/85 text-xs font-semibold">{item.title}</p>
                        <p className="text-white/45 text-[10px] mt-1">{item.studyLocation} · {item.studyPeriod}</p>
                        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="block text-xs text-emerald-200 underline py-1">Open official source ↗</a>
                      </div>
                    ))}
                    {ipmSource.regionalReferences.map((item) => (
                      <div key={item.id} className="rounded-lg border border-amber-700/20 bg-amber-950/10 p-2">
                        <p className="text-white/85 text-xs font-semibold">{item.title} · <span className="text-amber-200 font-normal">Regional research only</span></p>
                        <p className="text-white/45 text-[10px] mt-1">{item.studyLocation} · {item.studyPeriod}</p>
                        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="block text-xs text-amber-200 underline py-1">Open official source ↗</a>
                      </div>
                    ))}
                  </div>
                  <p className="text-amber-100/70 text-[10px] leading-relaxed mt-2">{ipmSource.notice}</p>
                </div>
              )}

              {/* Typing dots */}
              {phase === "processing" && (
                <div className="flex justify-start">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-1 flex-shrink-0"
                    style={{
                      background: "linear-gradient(135deg,#15803d,#4ade80)",
                    }}
                  >
                    <span className="text-xs">🤖</span>
                  </div>
                  <div
                    className="rounded-2xl px-4 py-3"
                    style={{
                      background: "rgba(0,12,0,0.92)",
                      border: "1px solid rgba(74,222,128,0.16)",
                      borderBottomLeftRadius: 4,
                    }}
                  >
                    <div className="flex gap-1 items-center h-5">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="w-2 h-2 bg-green-400 rounded-full animate-bounce"
                          style={{ animationDelay: `${i * 0.18}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* ── Error strip ── */}
        {error && (
          <div
            className="mx-4 mb-1 px-3 py-2 rounded-xl flex items-start gap-2 flex-shrink-0"
            style={{
              background: "rgba(251,146,60,0.09)",
              border: "1px solid rgba(251,146,60,0.24)",
            }}
          >
            <span className="text-base flex-shrink-0">\u26A0\uFE0F</span>
            <p className="text-orange-300 text-xs leading-relaxed flex-1">
              {error}
            </p>
            <button
              onClick={() => setError("")}
              type="button"
              aria-label="Dismiss error"
              title="Dismiss error"
              className="sens-icon-button inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-orange-300/50 text-xs"
            >
              \u2715
            </button>
          </div>
        )}

        {/* ── Input bar ── */}
        <div
          className="sens-voice-input-bar flex-shrink-0 px-4 pt-3 pb-5"
          style={{
            borderTop: "1px solid rgba(74,222,128,0.1)",
            background: "rgba(0,4,0,0.94)",
          }}
        >
          <div className="flex gap-2 items-center">
            {/* Mic button */}
            <button
              onClick={startListening}
              disabled={phase === "processing" || isSending}
              aria-busy={phase === "processing" || isSending}
              className="sens-adaptive-touch-target sens-icon-button w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
              aria-label={lang === "mr" ? "आवाजाने प्रश्न विचारा" : lang === "hi" ? "आवाज़ से सवाल पूछें" : "Start voice input"}
              title={lang === "mr" ? "आवाजाने प्रश्न विचारा" : lang === "hi" ? "आवाज़ से सवाल पूछें" : "Start voice input"}
              style={{
                background: "rgba(74,222,128,0.1)",
                border: "1px solid rgba(74,222,128,0.28)",
              }}
            >
              <Mic size={18} color="#4ade80" />
            </button>

            {/* Text input */}
            <input
              ref={inputRef}
              type="text"
              aria-label={ui.typeHere}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={ui.typeHere}
              disabled={isbusy}
              className="flex-1 rounded-xl px-4 py-3 text-sm text-white outline-none"
              style={{
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(74,222,128,0.2)",
                caretColor: "#4ade80",
              }}
            />
            {/* Send button */}
            <button
              onClick={handleTextSend}
              disabled={!textInput.trim() || isbusy}
              aria-busy={isbusy}
              className="sens-adaptive-touch-target sens-icon-button w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200"
              aria-label={lang === "mr" ? "संदेश पाठवा" : lang === "hi" ? "संदेश भेजें" : "Send message"}
              title={lang === "mr" ? "संदेश पाठवा" : lang === "hi" ? "संदेश भेजें" : "Send message"}
              style={{
                background:
                  textInput.trim() && !isbusy
                    ? "linear-gradient(135deg,#15803d,#4ade80)"
                    : "rgba(255,255,255,0.05)",
                border: "1px solid rgba(74,222,128,0.2)",
                opacity: !textInput.trim() || isbusy ? 0.4 : 1,
              }}
            >
              {isbusy && !textInput.trim() ? (
                <div className="w-4 h-4 rounded-full border-2 border-green-400 border-t-transparent animate-spin" />
              ) : (
                <Send
                  size={17}
                  color={textInput.trim() && !isbusy ? "white" : "#4ade80"}
                />
              )}
            </button>
            {/* Compact Expert Call icon — kept beside the message composer */}
            <button
              type="button"
              aria-label="Call SENSOTECH expert"
              title="Expert Call"
              onClick={() => {
                setExpertMode(true);
                const msg =
                  lang === "hi"
                    ? "📞 Tring Tring... नमस्ते, मैं सेंसोटेक एआई बोल रही हूँ। आपका प्रश्न क्या है?"
                    : lang === "mr"
                      ? "📞 Tring Tring... नमस्कार, मी सेंसोटेक एआय बोलत आहे. तुमचा प्रश्न काय आहे?"
                      : "📞 Tring Tring... Hello, I am SENSOTECH AI. What is your question?";

                addMessage("ai", msg);
                setLastAIText(msg);
                speakText(msg);
              }}
              className="sens-adaptive-touch-target sens-icon-button w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300 hover:scale-105 active:scale-95"
              style={{
                background: "linear-gradient(135deg, rgba(21,128,61,0.28), rgba(74,222,128,0.16))",
                border: "1px solid rgba(74,222,128,0.42)",
                boxShadow: "0 0 14px rgba(74,222,128,0.12)",
                color: "#4ade80",
              }}
            >
              <Phone size={19} color="#4ade80" />
            </button>
          </div>
          <p className="text-white/18 text-xs text-center mt-2.5">
            {lang === "mr"
              ? "\u{1F5E3} \u092E\u0930\u093E\u0920\u0940"
              : lang === "hi"
                ? "\u{1F5E3} \u0939\u093F\u0902\u0926\u0940"
                : "\u{1F5E3} English"}
          </p>
        </div>
      </div>
    </div>
  );
}
