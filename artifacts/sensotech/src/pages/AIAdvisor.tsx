import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Leaf, Send } from "lucide-react";
import { apiFetch } from "@/lib/api-url";
import { t, type Language } from "@/lib/translations";
import { useSensorData } from "@/lib/useSensorData";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";

interface AIAdvisorProps {
  farmId: string;
  onBack: () => void;
  lang: Language;
  currentFarmName: string;
  farmLocation: string;
  allowLegacyMauliFeed: boolean;
  farmerCrop: string;
  onCropSelected: (crop: string) => Promise<void>;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

const QUICK_QUESTIONS: Record<Language, string[]> = {
  en: ["Should I water now?", "Explain my soil readings", "What should I check in my crop?"],
  hi: ["क्या अभी पानी देना चाहिए?", "मेरी मिट्टी की रीडिंग समझाओ", "फसल में क्या जांचना चाहिए?"],
  mr: ["आता पाणी द्यावे का?", "मातीचे रीडिंग समजावून सांगा", "पिकात काय तपासावे?"],
};

type PdkvAdvisorySource = {
  id: string;
  title: string;
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  approvalStatus: string;
  publicationYear: number | null;
};

type PdkvAgresco2026Source = {
  id: string;
  title: string;
  kind: "variety" | "crop-practice" | "nutrient-management" | "cropping-system" | "post-harvest" | "livestock" | "value-addition" | "farm-machinery" | "agri-enterprise" | "research-evidence";
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  approvalYear: 2026;
  researchSeason: "2025-26";
  sourcePage: string;
  sourceRecommendationNumber?: number;
  verificationStatus: string;
};

type Mpkv2026Source = {
  id: string;
  title: string;
  kind: "crop-practice" | "nutrient-management" | "cropping-system" | "crop-protection" | "horticulture" | "post-harvest" | "water-management" | "digital-agriculture" | "farm-machinery" | "livestock" | "market-intelligence" | "value-addition" | "agri-enterprise" | "research-evidence" | "extension";
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  releaseYear: 2026;
  sourceRecommendationNumber: number;
  sourcePage: string;
  verificationStatus: string;
};

type Vnmkv2026Source = {
  id: string;
  title: string;
  crop: string;
  kind: "variety-release-reference";
  approvalMeeting: "54th Joint AGRESCO 2026";
  approvalYear: 2026;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type Dbskkv2023Source = {
  id: string;
  title: string;
  crop: "Rice";
  district: string;
  kind: "historical-kharif-rice-sowing-reference";
  sourceYear: 2023;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  sowingWindows: Array<{
    meteorologicalWeek: string;
    calendarWindow: string;
    earlyVarieties: string[];
    midLateVarieties: string[];
    lateVarieties: string[];
  }>;
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type PocraDistrictOption = { dtncode: number; dtname: string; is_pocra: number };
type PocraTalukaOption = { thncode: number; thname: string; dtncode: number };
type PocraVillageOption = { vincode: number; vlname: string; thncode: number; dtncode: number };
type PocraSoilSource = {
  available: boolean;
  district?: { code: number; name: string };
  taluka?: { code: number; name: string };
  village?: { code: number; name: string };
  parameters: Array<{ id: number; parameter: string; min: number; max: number; unit: string }>;
  sourceUrl: string;
  dataDate: null;
  notice: string;
};

type CropsapPublicAdvisory = {
  id: string;
  advisoryDate: string;
  crop: string;
  pest: string;
  incidenceStatus: string;
  district: string;
  taluka: string;
  village: string;
};
type CropsapSource = {
  available: boolean;
  sourceUrl: string;
  retrievedAt: string;
  district?: { id: string; name: string };
  crop?: { id: string; name: string };
  totalAdvisories: number;
  advisories: CropsapPublicAdvisory[];
  promptContext: string;
  notice: string;
  staleRecordsExcluded: number;
};

type IpmSourceReference = {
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
type IpmSource = {
  available: boolean;
  sourceUrl: string;
  principlesSourceUrl: string;
  retrievedAt: string;
  localModules: IpmSourceReference[];
  regionalReferences: IpmSourceReference[];
  generalGuides: IpmSourceReference[];
  promptContext: string;
  notice: string;
};

type GkmsSource = {
  available: boolean;
  district: string | null;
  sourceUrl: string;
  retrievedAt: string;
  documentType: "application/pdf" | null;
  sizeBytes: number | null;
  notice: string;
};

type AkolaDsaSource = {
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

type MahabeejSource = {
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

type HortsapSource = {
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

type GsdaGroundwaterSource = {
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

type IcarBhoomiSoilReference = {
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

type RecommendationCard = {
  status: "ready" | "check" | "hold";
  title: string;
  recommendation: string;
  reason: string;
  nextStep: string;
};

type TenDayPestWatchResponse = {
  summary: string;
  assessment: {
    forecastDaysAvailable: number;
    modelStatus: string;
    forecastStatus: string;
    missingEvidence: string[];
    recentCropsapRecords: number;
    savedSatelliteContextAvailable: boolean;
    farmerScoutingNotesProvided: boolean;
  };
  researchCandidates?: Array<{ id: string; title: string; sourceUrl: string; status: string; reportedLeadTime: string; note: string }>;
  forecast: {
    provider: string | null;
    fetchedAt: string | null;
    requestedDays: number;
    availableDays: number;
    missingDates?: string[];
    days: Array<{
      date: string;
      temperatureMaxC: number | null;
      temperatureMinC: number | null;
      precipitationMm: number | null;
      precipitationProbabilityMax: number | null;
      relativeHumidityMaxPercent: number | null;
      relativeHumidityMinPercent: number | null;
      windSpeedMaxKmh: number | null;
    }>;
    notice: string;
  };
  surveillance: {
    available: boolean;
    sourceUrl: string;
    district?: { id: string; name: string };
    cropFilter?: { id: string; name: string };
    records: Array<{
      id: string;
      advisoryDate: string;
      crop: string;
      pest: string;
      incidenceStatus: string;
      district: string;
      taluka: string;
      village: string;
    }>;
    notice: string;
  };
  satellite: {
    savedAnalysisAvailable: boolean;
    imageAnalysisAvailable?: boolean;
    imageAnalysis?: string | null;
    imageWindow?: { from: string; to: string } | null;
    images?: Array<{
      id: string;
      label: string;
      source: string;
      resolution: string;
      observation: string;
      mimeType: string;
      data: string;
      bounds: [number, number, number, number] | null;
    }>;
    unavailableLayers?: string[];
    completePestWatchPairs?: string[];
    use: string;
  };
  scouting: { farmerNotesProvided: boolean; note: string };
};

function display(value: number | null, suffix = ""): string {
  return value === null ? "—" : `${value}${suffix}`;
}

export default function AIAdvisor({
  farmId,
  onBack,
  lang,
  currentFarmName,
  farmLocation,
  allowLegacyMauliFeed,
  farmerCrop,
  onCropSelected,
  onMenuNavigate,
}: AIAdvisorProps) {
  const sensor = useSensorData(farmId, allowLegacyMauliFeed);
  const [cropTypeInput, setCropTypeInput] = useState(farmerCrop);
  const [cropStage, setCropStage] = useState("not-sure");
  const [soilType, setSoilType] = useState("");
  const [irrigationMethod, setIrrigationMethod] = useState("not-sure");
  const [cropSequence, setCropSequence] = useState("");
  const [cropSeason, setCropSeason] = useState("not-specified");
  const [productionSystem, setProductionSystem] = useState("not-specified");
  const [cropPurpose, setCropPurpose] = useState("");
  const [pocraDistricts, setPocraDistricts] = useState<PocraDistrictOption[]>([]);
  const [pocraTalukas, setPocraTalukas] = useState<PocraTalukaOption[]>([]);
  const [pocraVillages, setPocraVillages] = useState<PocraVillageOption[]>([]);
  const [pocraDistrictCode, setPocraDistrictCode] = useState("");
  const [pocraTalukaCode, setPocraTalukaCode] = useState("");
  const [pocraVillageCode, setPocraVillageCode] = useState("");
  const [pocraLoading, setPocraLoading] = useState(false);
  const [pocraOptionsError, setPocraOptionsError] = useState("");
  const [actionPlan, setActionPlan] = useState<{
    summary: string;
    recommendations: {
      crop: RecommendationCard;
      fertilizer: RecommendationCard;
      watering: RecommendationCard;
    };
    actions: Array<{ status: "do" | "check" | "hold"; title: string; timing: string; action: string; reason: string }>;
    important: string;
  } | null>(null);
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState("");
  const [pestWatch, setPestWatch] = useState<TenDayPestWatchResponse | null>(null);
  const [pestWatchLoading, setPestWatchLoading] = useState(false);
  const [pestWatchError, setPestWatchError] = useState("");
  const [scoutingNotes, setScoutingNotes] = useState("");
  const [planSources, setPlanSources] = useState<{ sensorFresh: boolean; weatherAvailable: boolean; satelliteAvailable: boolean; pdkvAdvisories?: PdkvAdvisorySource[]; pdkv2026Recommendations?: PdkvAgresco2026Source[]; mpkv2026Recommendations?: Mpkv2026Source[]; vnmkv2026VarietyReferences?: Vnmkv2026Source[]; dbskkvAgronomy2023Recommendations?: Dbskkv2023Source[]; pocraSoilContext?: PocraSoilSource; cropsapContext?: CropsapSource; ipmContext?: IpmSource; gkmsContext?: GkmsSource; akolaDsaContext?: AkolaDsaSource; mahabeejContext?: MahabeejSource; hortsapContext?: HortsapSource } | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerPocraSource, setAnswerPocraSource] = useState<PocraSoilSource | null>(null);
  const [answerCropsapSource, setAnswerCropsapSource] = useState<CropsapSource | null>(null);
  const [answerIpmSource, setAnswerIpmSource] = useState<IpmSource | null>(null);
  const [answerDbskkvReferences, setAnswerDbskkvReferences] = useState<Dbskkv2023Source[]>([]);
  const [answerGkmsSource, setAnswerGkmsSource] = useState<GkmsSource | null>(null);
  const [answerAkolaDsaSource, setAnswerAkolaDsaSource] = useState<AkolaDsaSource | null>(null);
  const [answerMahabeejSource, setAnswerMahabeejSource] = useState<MahabeejSource | null>(null);
  const [answerHortsapSource, setAnswerHortsapSource] = useState<HortsapSource | null>(null);
  const [answerGsdaGroundwaterSource, setAnswerGsdaGroundwaterSource] = useState<GsdaGroundwaterSource | null>(null);
  const [answerIcarBhoomiSoilReference, setAnswerIcarBhoomiSoilReference] = useState<IcarBhoomiSoilReference | null>(null);
  const [answerMahavedhWeatherSource, setAnswerMahavedhWeatherSource] = useState<MahavedhWeatherSource | null>(null);
  const [answerMarketPriceSources, setAnswerMarketPriceSources] = useState<MarketPriceSources | null>(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const autoPlanKey = useRef("");

  const statusText = {
    live: lang === "hi" ? "ताज़ा सेंसर डेटा" : lang === "mr" ? "नवीन सेन्सर डेटा" : "Recent sensor data",
    demo: lang === "hi" ? "डेमो वैल्यू — असली रीडिंग नहीं" : lang === "mr" ? "डेमो मूल्य — खरी रीडिंग नाही" : "Demo values — not real readings",
    stale: lang === "hi" ? "पुराना डेटा — सलाह के लिए उपयोग नहीं होगा" : lang === "mr" ? "जुना डेटा — सल्ल्यासाठी वापरणार नाही" : "Stale data — not used as current evidence",
    "timestamp-unknown": lang === "hi" ? "समय की जानकारी नहीं" : lang === "mr" ? "वेळेची माहिती नाही" : "Update time unknown",
    "no-data": lang === "hi" ? "सेंसर डेटा नहीं मिला" : lang === "mr" ? "सेन्सर डेटा मिळाला नाही" : "No sensor readings found",
    unassigned: lang === "hi" ? "इस खेत में सेंसर नहीं जुड़ा है" : lang === "mr" ? "या शेताला सेन्सर जोडलेला नाही" : "No sensor assigned to this demo farm",
    "farm-mismatch": lang === "hi" ? "सेंसर दूसरे खेत का है" : lang === "mr" ? "सेन्सर दुसऱ्या शेताचा आहे" : "Sensor belongs to another farm",
    error: lang === "hi" ? "सेंसर कनेक्शन में समस्या" : lang === "mr" ? "सेन्सर कनेक्शनमध्ये अडचण" : "Sensor connection problem",
    loading: lang === "hi" ? "सेंसर जांच रहे हैं…" : lang === "mr" ? "सेन्सर तपासत आहोत…" : "Checking sensor…",
  }[sensor.status];

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await apiFetch("/api/farm-ai/pocra/districts");
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "PoCRA district list unavailable");
        if (active) setPocraDistricts(Array.isArray(payload.districts) ? payload.districts : []);
      } catch {
        if (active) setPocraOptionsError("PoCRA village selector is temporarily unavailable.");
      }
    })();
    return () => { active = false; };
  }, []);

  const askAdvisor = async (value = question) => {
    const cleanQuestion = value.trim();
    if (!cleanQuestion || asking) return;

    setAsking(true);
    setError("");
    setAnswer("");
    setAnswerPocraSource(null);
    setAnswerCropsapSource(null);
    setAnswerIpmSource(null);
    setAnswerDbskkvReferences([]);
    setAnswerGkmsSource(null);
    setAnswerAkolaDsaSource(null);
    setAnswerMahabeejSource(null);
    setAnswerHortsapSource(null);
    setAnswerGsdaGroundwaterSource(null);
    setAnswerIcarBhoomiSoilReference(null);
    setQuestion(cleanQuestion);

    try {
      const response = await apiFetch("/api/farm-ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: cleanQuestion,
          language: lang,
          farmId,
          farmName: currentFarmName,
          cropType: cropTypeInput.trim() || (sensor.isDemoFallback ? null : sensor.data.crop),
          cropStage,
          soilType,
          irrigationMethod,
          cropSequence,
          cropSeason,
          productionSystem,
          cropPurpose,
          farmLocation,
          pocraLocation: pocraDistrictCode && pocraTalukaCode && pocraVillageCode
            ? { districtCode: pocraDistrictCode, talukaCode: pocraTalukaCode, villageCode: pocraVillageCode }
            : null,
          sensorData: sensor.data,
          sensorStatus: {
            status: sensor.status,
            isFresh: sensor.isFresh,
            isDemoFallback: sensor.isDemoFallback,
            lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
          },
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
        dataSources?: { pocraSoilContext?: PocraSoilSource; cropsapContext?: CropsapSource; ipmContext?: IpmSource; dbskkvAgronomy2023Recommendations?: Dbskkv2023Source[]; gkmsContext?: GkmsSource; akolaDsaContext?: AkolaDsaSource; mahabeejContext?: MahabeejSource; hortsapContext?: HortsapSource; gsdaGroundwaterSource?: GsdaGroundwaterSource; icarBhoomiSoilReference?: IcarBhoomiSoilReference; mahavedhWeatherSource?: MahavedhWeatherSource; marketPriceSources?: MarketPriceSources };
      };

      if (!response.ok || !payload.answer) {
        throw new Error(payload.error || "SENSOTECH AI could not answer right now.");
      }
      const cropToSave = cropTypeInput.trim() || (!sensor.isDemoFallback ? sensor.data.crop?.trim() || "" : "");
      if (cropToSave && cropToSave !== farmerCrop.trim()) {
        try { await onCropSelected(cropToSave); } catch { /* Keep the AI answer usable if profile sync is unavailable. */ }
      }
      setAnswer(payload.answer);
      setAnswerPocraSource(payload.dataSources?.pocraSoilContext?.available ? payload.dataSources.pocraSoilContext : null);
      setAnswerCropsapSource(payload.dataSources?.cropsapContext?.available ? payload.dataSources.cropsapContext : null);
      setAnswerIpmSource(payload.dataSources?.ipmContext?.available ? payload.dataSources.ipmContext : null);
      setAnswerDbskkvReferences(Array.isArray(payload.dataSources?.dbskkvAgronomy2023Recommendations) ? payload.dataSources.dbskkvAgronomy2023Recommendations : []);
      setAnswerGkmsSource(payload.dataSources?.gkmsContext?.available ? payload.dataSources.gkmsContext : null);
      setAnswerAkolaDsaSource(payload.dataSources?.akolaDsaContext?.available ? payload.dataSources.akolaDsaContext : null);
      setAnswerMahabeejSource(payload.dataSources?.mahabeejContext?.available ? payload.dataSources.mahabeejContext : null);
      setAnswerHortsapSource(payload.dataSources?.hortsapContext?.available ? payload.dataSources.hortsapContext : null);
      setAnswerGsdaGroundwaterSource(payload.dataSources?.gsdaGroundwaterSource?.registered ? payload.dataSources.gsdaGroundwaterSource : null);
      setAnswerIcarBhoomiSoilReference(payload.dataSources?.icarBhoomiSoilReference?.registered ? payload.dataSources.icarBhoomiSoilReference : null);
      setAnswerMahavedhWeatherSource(payload.dataSources?.mahavedhWeatherSource?.registered ? payload.dataSources.mahavedhWeatherSource : null);
      setAnswerMarketPriceSources(payload.dataSources?.marketPriceSources?.registered ? payload.dataSources.marketPriceSources : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "AI service is temporarily unavailable.");
    } finally {
      setAsking(false);
    }
  };

  const createActionPlan = useCallback(async () => {
    if (planning) return;
    setPlanning(true);
    setPlanError("");
    setActionPlan(null);
    setPlanSources(null);
    try {
      const response = await apiFetch("/api/farm-ai/action-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmId,
          farmName: currentFarmName,
          language: lang,
          cropType: cropTypeInput.trim() || (sensor.isDemoFallback ? null : sensor.data.crop),
          cropStage,
          soilType,
          irrigationMethod,
          cropSequence,
          cropSeason,
          productionSystem,
          cropPurpose,
          farmLocation,
          pocraLocation: pocraDistrictCode && pocraTalukaCode && pocraVillageCode
            ? { districtCode: pocraDistrictCode, talukaCode: pocraTalukaCode, villageCode: pocraVillageCode }
            : null,
          sensorData: sensor.data,
          sensorStatus: {
            status: sensor.status,
            isFresh: sensor.isFresh,
            isDemoFallback: sensor.isDemoFallback,
            lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
          },
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.plan) {
        throw new Error(payload.error || "Could not create the farm action plan.");
      }
      const cropToSave = cropTypeInput.trim() || (!sensor.isDemoFallback ? sensor.data.crop?.trim() || "" : "");
      if (cropToSave && cropToSave !== farmerCrop.trim()) {
        try { await onCropSelected(cropToSave); } catch { /* Keep the plan usable if profile sync is unavailable. */ }
      }
      setActionPlan(payload.plan);
      setPlanSources(payload.sources ?? null);
    } catch (cause) {
      setPlanError(cause instanceof Error ? cause.message : "Farm action plan is temporarily unavailable.");
    } finally {
      setPlanning(false);
    }
  }, [planning, farmId, currentFarmName, lang, cropTypeInput, cropStage, soilType, irrigationMethod, cropSequence, cropSeason, productionSystem, cropPurpose, farmLocation, farmerCrop, onCropSelected, pocraDistrictCode, pocraTalukaCode, pocraVillageCode, sensor.data, sensor.status, sensor.isFresh, sensor.isDemoFallback, sensor.lastUpdatedAt]);

  const createTenDayPestWatch = useCallback(async () => {
    if (pestWatchLoading) return;
    setPestWatchLoading(true);
    setPestWatchError("");
    setPestWatch(null);
    try {
      // First run a fresh satellite image comparison: earlier baseline vs recent period.
      const satelliteTo = new Date().toISOString().slice(0, 10);
      const satelliteFrom = new Date(Date.parse(satelliteTo + "T00:00:00Z") - 29 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      let satellitePayload: {
        answer?: string;
        error?: string;
        from?: string;
        to?: string;
        generatedAt?: string;
        images?: TenDayPestWatchResponse["satellite"]["images"];
        unavailableLayers?: string[];
        completePestWatchPairs?: string[];
      } | null = null;
      try {
        const satelliteResponse = await apiFetch("/api/satellite/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            farmId,
            farmName: currentFarmName,
            language: lang,
            intent: "pest-watch",
            satelliteMode: "sentinel-2",
            layer: "ndvi",
            from: satelliteFrom,
            to: satelliteTo,
            question: [
              "Crop: " + (cropTypeInput.trim() || (!sensor.isDemoFallback ? sensor.data.crop : null) || "not confirmed"),
              "Growth stage: " + cropStage,
              "Farmer scouting notes: " + (scoutingNotes || "none supplied"),
              "Compare the earlier baseline and recent field image composites. Flag only possible canopy or vegetation-structure changes for early pest scouting. Do not diagnose or name a pest.",
            ].join("\n"),
          }),
        });
        const satelliteResult = await satelliteResponse.json().catch(() => ({}));
        if (!satelliteResponse.ok || !satelliteResult.answer || !Array.isArray(satelliteResult.images) || !satelliteResult.images.length) {
          throw new Error(satelliteResult.error || "No usable recent satellite image pair was available.");
        }
        satellitePayload = satelliteResult;
      } catch {
        // Keep weather and CROPSAP analysis usable, but mark satellite imagery unavailable.
        satellitePayload = null;
      }

      const response = await apiFetch("/api/farm-ai/pest-watch/10-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmId,
          farmName: currentFarmName,
          language: lang,
          cropType: cropTypeInput.trim() || (sensor.isDemoFallback ? null : sensor.data.crop),
          cropStage,
          farmLocation,
          scoutingNotes,
          satelliteImageAnalysis: satellitePayload?.answer ?? "",
          satelliteImageFrom: satellitePayload?.from ?? "",
          satelliteImageTo: satellitePayload?.to ?? "",
          sensorData: sensor.data,
          sensorStatus: {
            status: sensor.status,
            isFresh: sensor.isFresh,
            isDemoFallback: sensor.isDemoFallback,
            lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
          },
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.assessment || !payload.forecast) {
        throw new Error(payload.error || "The 10-day pest watch is temporarily unavailable.");
      }
      const baseWatch = payload as TenDayPestWatchResponse;
      setPestWatch({
        ...baseWatch,
        satellite: {
          ...baseWatch.satellite,
          imageAnalysisAvailable: Boolean(satellitePayload?.images?.length),
          imageAnalysis: satellitePayload?.answer ?? null,
          imageWindow: satellitePayload?.from && satellitePayload?.to
            ? { from: satellitePayload.from, to: satellitePayload.to }
            : null,
          images: satellitePayload?.images ?? [],
          unavailableLayers: satellitePayload?.unavailableLayers ?? [],
          completePestWatchPairs: satellitePayload?.completePestWatchPairs ?? [],
          use: satellitePayload
            ? "Available matched baseline/recent layers were compared for possible vegetation anomalies. Missing layers are not evidence. These signals guide field scouting; they do not identify a pest species. " + baseWatch.satellite.use
            : "Fresh satellite image comparison was unavailable for this request. No image-based stress hotspot analysis was completed. " + baseWatch.satellite.use,
        },
      });
      const cropToSave = cropTypeInput.trim() || (!sensor.isDemoFallback ? sensor.data.crop?.trim() || "" : "");
      if (cropToSave && cropToSave !== farmerCrop.trim()) {
        try { await onCropSelected(cropToSave); } catch { /* Keep the watch result usable if profile sync is unavailable. */ }
      }
    } catch (cause) {
      setPestWatchError(cause instanceof Error ? cause.message : "The 10-day pest watch is temporarily unavailable.");
    } finally {
      setPestWatchLoading(false);
    }
  }, [pestWatchLoading, farmId, currentFarmName, lang, cropTypeInput, cropStage, farmLocation, scoutingNotes, sensor.data, sensor.status, sensor.isFresh, sensor.isDemoFallback, sensor.lastUpdatedAt, farmerCrop, onCropSelected]);

  useEffect(() => {
    if (sensor.loading) return;
    const key = `${farmId}:${lang}:${sensor.isDemoFallback ? "demo" : sensor.status}:${sensor.lastUpdatedAt?.getTime() ?? "no-time"}`;
    if (autoPlanKey.current === key) return;
    autoPlanKey.current = key;
    void createActionPlan();
  }, [farmId, lang, sensor.loading, sensor.isDemoFallback, sensor.status, sensor.lastUpdatedAt, createActionPlan]);

  const fallbackRecommendations: {
    crop: RecommendationCard;
    fertilizer: RecommendationCard;
    watering: RecommendationCard;
  } = lang === "hi"
    ? {
        crop: {
          status: "check",
          title: "फसल की जानकारी चाहिए",
          recommendation: "कौन-सी फसल लगी है और अभी किस अवस्था में है, बताएं।",
          reason: "फसल की जानकारी के बिना सही सलाह देना संभव नहीं है।",
          nextStep: "नीचे फसल का नाम और अवस्था भरें।",
        },
        fertilizer: {
          status: "hold",
          title: "अभी खाद न चुनें",
          recommendation: "सिर्फ सेंसर के नंबर देखकर खाद न डालें।",
          reason: "मिट्टी की जांच और फसल की पक्की जानकारी जरूरी है।",
          nextStep: "मिट्टी की जांच रिपोर्ट से खाद तय करें।",
        },
        watering: {
          status: "check",
          title: "जड़ों के पास मिट्टी जांचें",
          recommendation: "पानी देने से पहले जड़ों के पास मिट्टी की नमी जांचें।",
          reason: "सेंसर का अपडेट समय अभी पता नहीं है।",
          nextStep: "खेत की मिट्टी देखकर ही पानी देने का फैसला करें।",
        },
      }
    : lang === "mr"
      ? {
          crop: {
            status: "check",
            title: "पिकाची माहिती हवी",
            recommendation: "कोणते पीक लावले आहे आणि ते कोणत्या अवस्थेत आहे ते सांगा.",
            reason: "पिकाची माहिती नसताना योग्य सल्ला देता येत नाही.",
            nextStep: "खाली पिकाचे नाव आणि अवस्था भरा.",
          },
          fertilizer: {
            status: "hold",
            title: "आत्ता खत निवडू नका",
            recommendation: "फक्त सेन्सरच्या आकड्यांवरून खत टाकू नका.",
            reason: "मातीची तपासणी आणि पिकाची खात्रीशीर माहिती आवश्यक आहे.",
            nextStep: "माती परीक्षण अहवालावरून खत ठरवा.",
          },
          watering: {
            status: "check",
            title: "मुळांजवळील माती तपासा",
            recommendation: "पाणी देण्यापूर्वी मुळांजवळील मातीतील ओलावा तपासा.",
            reason: "सेन्सर अपडेटची वेळ सध्या उपलब्ध नाही.",
            nextStep: "शेतातील माती तपासूनच पाणी देण्याचा निर्णय घ्या.",
          },
        }
      : {
          crop: {
            status: "check",
            title: "Crop details needed",
            recommendation: "Tell us which crop is planted and its current stage.",
            reason: "A crop-specific suggestion needs confirmed crop details.",
            nextStep: "Enter the crop name and stage below.",
          },
          fertilizer: {
            status: "hold",
            title: "Wait before choosing fertilizer",
            recommendation: "Do not apply fertilizer based only on sensor numbers.",
            reason: "A soil test and confirmed crop details are needed.",
            nextStep: "Use a soil-test report before choosing fertilizer.",
          },
          watering: {
            status: "check",
            title: "Check soil near the roots",
            recommendation: "Check soil moisture near the roots before watering.",
            reason: "The sensor update time is currently unknown.",
            nextStep: "Check the field soil before deciding to irrigate.",
          },
        };
  const visibleRecommendations = actionPlan?.recommendations ?? fallbackRecommendations;
  const recommendationSummary = actionPlan?.summary ?? (
    lang === "hi"
      ? "अभी केवल शुरुआती जांच दिख रही है। AI सुझाव मिलने पर ये कार्ड अपडेट होंगे।"
      : lang === "mr"
        ? "सध्या फक्त प्राथमिक तपासण्या दाखवल्या आहेत. AI सूचना मिळाल्यावर हे कार्ड अपडेट होतील."
        : "Showing basic checks for now. These cards update when the AI plan is available."
  );
  const recommendationCards = [
    { id: "crop", icon: "🌱", color: "#4ade80", label: lang === "hi" ? "फसल की सिफारिश" : lang === "mr" ? "पीक शिफारस" : "Crop recommendation", card: visibleRecommendations.crop },
    { id: "fertilizer", icon: "🧪", color: "#fde047", label: lang === "hi" ? "कौन-सी खाद डालें?" : lang === "mr" ? "कोणते खत वापरावे?" : "Which fertilizer should I use?", card: visibleRecommendations.fertilizer },
    { id: "watering", icon: "💧", color: "#60a5fa", label: lang === "hi" ? "पानी कब देना चाहिए?" : lang === "mr" ? "पाणी कधी द्यावे?" : "Watering guidance", card: visibleRecommendations.watering },
  ];

  const metrics = [
    { label: lang === "hi" ? "नमी" : lang === "mr" ? "ओलावा" : "Moisture", value: display(sensor.data.moisture, "%") },
    { label: "pH", value: display(sensor.data.ph) },
    { label: "Nitrogen", value: display(sensor.data.nitrogen) },
    { label: "Phosphorus", value: display(sensor.data.phosphorus) },
    { label: "Potassium", value: display(sensor.data.potassium) },
    { label: "EC", value: display(sensor.data.ec) },
    { label: lang === "hi" ? "लवणता" : lang === "mr" ? "क्षारता" : "Salinity", value: display(sensor.data.salinity) },
    { label: lang === "hi" ? "तापमान" : lang === "mr" ? "तापमान" : "Temperature", value: display(sensor.data.temperature, "°C") },
  ];

  return (
    <div className="sens-app-screen sens-app-ai relative min-h-screen flex flex-col bg-[#061008] text-white">
      <div className="sens-app-header flex items-center gap-3 border-b border-green-900/50 px-4 py-4">
        <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
        <button onClick={onBack} className="rounded-full border border-green-700/60 p-2" aria-label="Go back">
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-green-300/70">
            <Leaf size={14} /> SENSOTECH
          </div>
          <h1 className="truncate text-xl font-black">{t(lang, "aiAdvisor")}</h1>
          <p className="truncate text-xs text-white/50">{currentFarmName}</p>
        </div>
      </div>

      <main className="sens-app-content sens-ai-content mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-5 pb-10">
        <section className="rounded-2xl border border-green-800/50 bg-green-950/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{lang === "hi" ? "खेत का सेंसर डेटा" : lang === "mr" ? "शेतातील सेन्सर डेटा" : "Farm sensor data"}</h2>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${sensor.isFresh ? "border-green-500/40 bg-green-500/10 text-green-300" : "border-amber-500/40 bg-amber-500/10 text-amber-200"}`}>
              {statusText}
            </span>
          </div>
          <p className="mt-2 text-sm text-white/60">{sensor.message}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="text-xs text-white/50">{metric.label}</p>
                <p className="mt-1 text-lg font-bold">{metric.value}</p>
              </div>
            ))}
          </div>
          {sensor.lastUpdatedAt && (
            <p className="mt-3 text-xs text-white/40">
              {lang === "hi" ? "आखिरी अपडेट:" : lang === "mr" ? "शेवटचे अपडेट:" : "Last update:"}{" "}
              {sensor.lastUpdatedAt.toLocaleString(lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN")}
            </p>
          )}
          {sensor.isDemoFallback && (
            <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">
              {lang === "hi"
                ? "ये केवल स्क्रीन के लिए अस्थायी डेमो नंबर हैं। AI इन्हें असली मिट्टी की जांच नहीं मानेगा। असली सेंसर डेटा आते ही ये अपने-आप हट जाएंगे।"
                : lang === "mr"
                  ? "हे फक्त स्क्रीनवरील तात्पुरते डेमो आकडे आहेत. AI त्यांना खरी माती तपासणी मानणार नाही. खरा सेन्सर डेटा आला की हे आपोआप हटतील."
                  : "These are temporary display-only demo numbers. AI will not treat them as real soil readings. They disappear automatically when the first real sensor values arrive."}
            </p>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 className="text-lg font-black">{lang === "hi" ? "आपके खेत के लिए AI सुझाव" : lang === "mr" ? "तुमच्या शेतासाठी AI सूचना" : "AI recommendations for your farm"}</h2>
              <p className="mt-1 text-xs text-white/50">{recommendationSummary}</p>
            </div>
            <span className="shrink-0 rounded-full border border-green-700/40 bg-green-900/20 px-2.5 py-1 text-[10px] text-green-200">{actionPlan ? "SENSOTECH AI" : planning ? (lang === "hi" ? "तैयार हो रहा है" : lang === "mr" ? "तयार होत आहे" : "Preparing") : (lang === "hi" ? "प्राथमिक जांच" : lang === "mr" ? "प्राथमिक तपासणी" : "Basic checks")}</span>
          </div>
          <div className="grid gap-3">
            {recommendationCards.map(({ id, icon, color, label, card }) => (
              <article key={id} className="rounded-2xl border border-white/10 bg-[#09170c] p-4" style={{ borderLeft: `3px solid ${color}` }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl">{icon}</span>
                    <div className="min-w-0">
                      <p className="text-xs text-white/45">{label}</p>
                      <h3 className="font-bold text-white">{card.title}</h3>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${card.status === "ready" ? "bg-green-500/15 text-green-200" : card.status === "hold" ? "bg-amber-500/15 text-amber-200" : "bg-sky-500/15 text-sky-200"}`}>
                    {card.status === "ready" ? (lang === "hi" ? "तैयार" : lang === "mr" ? "तयार" : "Ready") : card.status === "hold" ? (lang === "hi" ? "रुकें" : lang === "mr" ? "थांबा" : "Wait") : (lang === "hi" ? "जांचें" : lang === "mr" ? "तपासा" : "Check")}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold leading-6 text-green-100">{card.recommendation}</p>
                <div className="mt-3 rounded-xl border border-white/5 bg-black/20 p-3">
                  <p className="text-xs leading-5 text-white/65">{card.reason}</p>
                  <p className="mt-2 text-xs font-medium leading-5" style={{ color }}>{card.nextStep}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-green-800/50 bg-[#09170c] p-4">
          <h2 className="text-lg font-bold">{lang === "hi" ? "अपने खेत के बारे में पूछें" : lang === "mr" ? "तुमच्या शेताबद्दल विचारा" : "Ask about your farm"}</h2>
          <p className="mt-1 text-sm text-white/55">
            {lang === "hi"
              ? "AI उपलब्ध जानकारी के आधार पर जवाब देगा। पुराना या गायब डेटा होने पर वह साफ बताएगा।"
              : lang === "mr"
                ? "उपलब्ध माहितीवरून AI उत्तर देईल. जुना किंवा नसलेला डेटा असल्यास ते स्पष्ट सांगेल."
                : "Answers use the available farm information. Missing or old readings will be clearly identified."}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_QUESTIONS[lang].map((item) => (
              <button
                key={item}
                type="button"
                disabled={asking}
                onClick={() => void askAdvisor(item)}
                className="sens-adaptive-touch-target sens-secondary-button sens-secondary-button--pill rounded-full border px-3 py-2 text-left text-xs transition disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>

          <form
            className="mt-4 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void askAdvisor();
            }}
          >
            <input
              aria-label={lang === "hi" ? "SENSOTECH AI से अपना सवाल पूछें" : lang === "mr" ? "SENSOTECH AI ला तुमचा प्रश्न विचारा" : "Ask SENSOTECH AI a question"}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={lang === "hi" ? "अपना सवाल लिखें…" : lang === "mr" ? "तुमचा प्रश्न लिहा…" : "Type your question…"}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-green-500"
              maxLength={1000}
              disabled={asking}
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              aria-busy={asking}
              className="sens-icon-button flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white disabled:opacity-40"
              aria-label="Ask SENSOTECH AI"
            >
              <Send size={17} />
            </button>
          </form>

          {asking && <p className="mt-4 text-sm text-green-200/70">{lang === "hi" ? "AI जवाब तैयार कर रहा है…" : lang === "mr" ? "AI उत्तर तयार करत आहे…" : "SENSOTECH AI is preparing an answer…"}</p>}
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-200">{error}</p>}
          {answer && <div className="mt-4 rounded-xl border border-green-700/40 bg-green-900/20 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-green-300">SENSOTECH AI</p><p className="whitespace-pre-wrap text-sm leading-7 text-white/90">{answer}</p></div>}
          {answerPocraSource && (
            <div className="mt-2 rounded-xl border border-cyan-700/30 bg-cyan-950/15 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-100">PoCRA / NBSS village reference used</p>
              <p className="mt-1 text-xs text-white/65">{answerPocraSource.village?.name}, {answerPocraSource.taluka?.name}, {answerPocraSource.district?.name}</p>
              <a href={answerPocraSource.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-cyan-200 underline">Open official source</a>
              <p className="mt-1 text-[10px] text-amber-100/75">{answerPocraSource.notice}</p>
            </div>
          )}
          {answerCropsapSource && (
            <div className="mt-2 rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-100">CROPSAP surveillance used</p>
                <a href={answerCropsapSource.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-amber-200 underline">Official register</a>
              </div>
              <p className="mt-1 text-[11px] text-white/55">{answerCropsapSource.district?.name}{answerCropsapSource.crop ? " · " + answerCropsapSource.crop.name : ""} · {answerCropsapSource.totalAdvisories} matching records in source register</p>
              <div className="mt-2 space-y-2">
                {answerCropsapSource.advisories.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white">{item.crop} · {item.pest}</p>
                      <span className="text-[10px] text-amber-100">{item.incidenceStatus}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-white/55">{item.advisoryDate} · {item.taluka} · {item.village}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{answerCropsapSource.notice}</p>
            </div>
          )}
          {answerIpmSource?.available && (
            <div className="mt-2 rounded-xl border border-emerald-700/30 bg-emerald-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-100">ICAR-NRIIPM IPM references</p>
                <div className="flex gap-3 text-[10px]">
                  <a href={answerIpmSource.sourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">Official modules</a>
                  <a href={answerIpmSource.principlesSourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">IPM principles</a>
                </div>
              </div>
              <div className="mt-2 space-y-2">
                {[...answerIpmSource.localModules, ...answerIpmSource.generalGuides].map((item) => (
                  <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="mt-1 text-[10px] text-white/55">{item.studyLocation} · {item.studyPeriod}</p>
                    <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-emerald-200 underline">Open source</a>
                  </div>
                ))}
                {answerIpmSource.regionalReferences.map((item) => (
                  <div key={item.id} className="rounded-lg border border-amber-700/20 bg-amber-950/10 p-2">
                    <p className="text-xs font-semibold text-white">{item.title} <span className="font-normal text-amber-200">· Regional research only</span></p>
                    <p className="mt-1 text-[10px] text-white/55">{item.studyLocation} · {item.studyPeriod}</p>
                    <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-amber-200 underline">Open source</a>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{answerIpmSource.notice}</p>
            </div>
          )}

          {answerGkmsSource?.available && (
            <div className="mt-2 rounded-xl border border-sky-700/30 bg-sky-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-sky-100">IMD GKMS official district bulletin</p>
                <a href={answerGkmsSource.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-sky-200 underline">Open IMD bulletin PDF</a>
              </div>
              <p className="mt-1 text-[10px] text-white/60">{answerGkmsSource.district} district · Retrieved {new Date(answerGkmsSource.retrievedAt).toLocaleString()}</p>
              <p className="mt-2 text-[10px] leading-4 text-sky-100/75">{answerGkmsSource.notice}</p>
            </div>
          )}

          {answerAkolaDsaSource?.available && (
            <div className="mt-2 rounded-xl border border-lime-700/30 bg-lime-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-lime-100">Maharashtra DES · Akola district baseline · {answerAkolaDsaSource.referenceYear}</p>
                <a href={answerAkolaDsaSource.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-lime-200 underline">Open official report</a>
              </div>
              <p className="mt-1 text-[10px] text-white/60">Published {answerAkolaDsaSource.issueDate} · {answerAkolaDsaSource.provisional ? "Area figures marked provisional" : "Annual statistics"}</p>
              {answerAkolaDsaSource.landUse && (
                <p className="mt-2 text-[10px] leading-4 text-lime-100/85">
                  Cultivable area: {answerAkolaDsaSource.landUse.cultivableAreaHa.toLocaleString("en-IN")} ha · Area sown more than once: {answerAkolaDsaSource.landUse.areaSownMoreThanOnceHa.toLocaleString("en-IN")} ha
                </p>
              )}
              <p className="mt-1 text-[10px] leading-4 text-white/70">
                Reported crop areas: {answerAkolaDsaSource.cropAreas.map((item) => item.category + " " + item.areaHa.toLocaleString("en-IN") + " ha").join(" · ")}
              </p>
              {answerAkolaDsaSource.rainfall.find((item) => item.taluka === "District average") && (
                <p className="mt-1 text-[10px] leading-4 text-white/70">
                  2025-26 district rainfall: {answerAkolaDsaSource.rainfall.find((item) => item.taluka === "District average")!.referenceYearRainfallMm} mm; report average {answerAkolaDsaSource.rainfall.find((item) => item.taluka === "District average")!.averageRainfallMm} mm.
                </p>
              )}
              <p className="mt-2 text-[10px] leading-4 text-lime-100/70">{answerAkolaDsaSource.notice}</p>
              <p className="mt-1 text-[10px] leading-4 text-white/40">
                Extracted tables: {answerAkolaDsaSource.sourceTables.map((item) => item.table).join(", ")}. Not ingested: {answerAkolaDsaSource.notIngestedTables.map((item) => item.table).join(", ")}.
              </p>
            </div>
          )}

          {answerMahabeejSource?.available && (
            <div className="mt-2 rounded-xl border border-emerald-700/30 bg-emerald-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-100">MAHABEEJ / MSSCL R&amp;D portfolio reference</p>
                <div className="flex gap-3 text-[10px]">
                  <a href={answerMahabeejSource.sourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">MSSCL FAQ</a>
                  <a href={answerMahabeejSource.researchSourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">R&amp;D portfolio</a>
                </div>
              </div>
              <p className="mt-1 text-[10px] text-white/55">Catalogue website update: {answerMahabeejSource.catalogueUpdatedAt}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {answerMahabeejSource.references.map((item) => (
                  <a key={item.id} href={item.sourceUrl} target="_blank" rel="noreferrer" title={item.applicabilityNote + " " + item.verificationStatus} className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 text-[10px] text-emerald-100 underline">
                    {item.crop} · {item.variety}
                  </a>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-emerald-100/70">{answerMahabeejSource.notice}</p>
            </div>
          )}

          {answerHortsapSource?.available && (
            <div className="mt-2 rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-100">HORTSAP · ICAR-NRIIPM historical surveillance · {answerHortsapSource.reportYear}</p>
                <div className="flex gap-3 text-[10px]">
                  <a href={answerHortsapSource.annualReportUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">Annual report</a>
                  <a href={answerHortsapSource.currentPortalUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">Current portal</a>
                </div>
              </div>
              <p className="mt-1 text-[10px] text-white/60">{answerHortsapSource.crop}{answerHortsapSource.district ? " · " + answerHortsapSource.district : " · Maharashtra coverage"}</p>
              {answerHortsapSource.cropCoverage && (
                <p className="mt-1 text-[10px] leading-4 text-white/70">
                  2025 programme coverage: {answerHortsapSource.cropCoverage.areaHa.toLocaleString("en-IN")} ha · {answerHortsapSource.cropCoverage.districts} districts · {answerHortsapSource.cropCoverage.villages} villages · {answerHortsapSource.cropCoverage.pestScoutEntries.toLocaleString("en-IN")} scout entries.
                </p>
              )}
              {answerHortsapSource.matchedObservations.map((item) => (
                <p key={item.id} className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2 text-[10px] leading-4 text-amber-100">
                  2025: {item.pest} crossed ETL in {item.etCrossedVillages} villages{item.reportingWindow ? " · " + item.reportingWindow : ""}.
                </p>
              ))}
              <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{answerHortsapSource.notice}</p>
            </div>
          )}

          {answerGsdaGroundwaterSource?.registered && (
            <div className="mt-2 rounded-xl border border-cyan-700/30 bg-cyan-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-100">GSDA Maharashtra · groundwater source registry</p>
                <span className="text-[10px] text-cyan-200">Catalogued · not ingested</span>
              </div>
              <p className="mt-1 text-[10px] text-white/70">{answerGsdaGroundwaterSource.manualMonthlyDataset.title} · {answerGsdaGroundwaterSource.manualMonthlyDataset.period}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
                <a href={answerGsdaGroundwaterSource.manualMonthlyDataset.datasetUrl} target="_blank" rel="noreferrer" className="text-cyan-200 underline">NWDP dataset</a>
                <a href={answerGsdaGroundwaterSource.rechargePriorityMapsUrl} target="_blank" rel="noreferrer" className="text-cyan-200 underline">Recharge maps</a>
                <a href={answerGsdaGroundwaterSource.nationalHydrologyProjectUrl} target="_blank" rel="noreferrer" className="text-cyan-200 underline">GSDA NHP</a>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-cyan-100/75">{answerGsdaGroundwaterSource.notice}</p>
              <p className="mt-1 text-[10px] leading-4 text-amber-100/75">{answerGsdaGroundwaterSource.telemetry.notice}</p>
            </div>
          )}

          {answerIcarBhoomiSoilReference?.registered && (
            <div className="mt-2 rounded-xl border border-violet-700/30 bg-violet-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-violet-100">ICAR-NBSS&LUP · BHOOMI soil-map catalogue</p>
                <span className="text-[10px] text-violet-200">Mapped reference · not a farm test</span>
              </div>
              <p className="mt-1 text-[10px] text-white/70">2025 thematic layers listed by the official portal:</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {answerIcarBhoomiSoilReference.fertilityLayers.map((layer) => (
                  <span key={layer.id} className="rounded-md border border-violet-400/20 bg-black/20 px-2 py-1 text-[10px] text-violet-100">
                    {layer.label}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-white/65">Soil resource scales: {answerIcarBhoomiSoilReference.soilResourceScales.map((item) => item.scale).join(" · ")}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
                <a href={answerIcarBhoomiSoilReference.portalUrl} target="_blank" rel="noreferrer" className="text-violet-200 underline">Open BHOOMI portal</a>
                <a href={answerIcarBhoomiSoilReference.servicesCatalogueUrl} target="_blank" rel="noreferrer" className="text-violet-200 underline">Layer catalogue</a>
                <a href={answerIcarBhoomiSoilReference.researchMethodologyUrl} target="_blank" rel="noreferrer" className="text-violet-200 underline">Research & services</a>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-violet-100/75">{answerIcarBhoomiSoilReference.notice}</p>
            </div>
          )}

          {answerMahavedhWeatherSource?.registered && (
            <div className="mt-2 rounded-xl border border-sky-700/30 bg-sky-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-sky-100">MAHAvedh · Maharashtra AWS network</p>
                <span className="text-[10px] text-sky-200">Source registered · not ingested</span>
              </div>
              <p className="mt-1 text-[10px] text-white/70">Documented observations: {answerMahavedhWeatherSource.documentedParameters.map((item) => item.label).join(" · ")} · {answerMahavedhWeatherSource.documentedSamplingIntervalMinutes}-minute interval in the Government ToR.</p>
              <p className="mt-1 text-[10px] text-white/65">Station counts reported by separate pages: {answerMahavedhWeatherSource.stationCountEvidence.map((item) => `${item.count.toLocaleString("en-IN")} (${item.sourceLabel})`).join(" · ")}</p>
              <p className="mt-1 text-[10px] leading-4 text-amber-100/75">{answerMahavedhWeatherSource.stationCountDiscrepancy.notice}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
                <a href={answerMahavedhWeatherSource.portalUrl} target="_blank" rel="noreferrer" className="text-sky-200 underline">MahaRain portal</a>
                <a href={answerMahavedhWeatherSource.publicRainfallPageUrl} target="_blank" rel="noreferrer" className="text-sky-200 underline">Public rainfall summary</a>
                <a href={answerMahavedhWeatherSource.skymetApiRequestUrl} target="_blank" rel="noreferrer" className="text-sky-200 underline">Skymet API request</a>
                <a href={answerMahavedhWeatherSource.governmentAuditTermsUrl} target="_blank" rel="noreferrer" className="text-sky-200 underline">Government AWS ToR</a>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-sky-100/75">{answerMahavedhWeatherSource.publicRainfallSummary.notice}</p>
              <p className="mt-1 text-[10px] leading-4 text-amber-100/75">{answerMahavedhWeatherSource.qualityControls.notice}</p>
              <p className="mt-1 text-[10px] leading-4 text-white/65">{answerMahavedhWeatherSource.notice}</p>
            </div>
          )}

          {answerMarketPriceSources?.registered && (
            <div className="mt-2 rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-100">Maharashtra mandi prices · source registry</p>
                <span className="text-[10px] text-amber-200">Registered · price rows not ingested</span>
              </div>
              <p className="mt-1 text-[10px] text-white/70">MSAMB reports daily APMC arrivals and average prices. AGMARKNET/OGD reports daily minimum, maximum and modal prices. These statistics are not interchangeable.</p>
              <p className="mt-1 text-[10px] text-amber-100/75">{answerMarketPriceSources.statisticSemantics.note}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
                <a href={answerMarketPriceSources.msambDailyReportUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">MSAMB daily report</a>
                <a href={answerMarketPriceSources.msambArrivalPriceInformationUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">MSAMB APMC price search</a>
                <a href={answerMarketPriceSources.agmarknetUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">AGMARKNET</a>
                <a href={answerMarketPriceSources.ogdMandiPriceCatalogueUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">Open Government Data</a>
                <a href={answerMarketPriceSources.enamLivePriceDashboardUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">e-NAM live price</a>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{answerMarketPriceSources.qualityAndDecisionSafeguards.notice}</p>
              <p className="mt-1 text-[10px] leading-4 text-white/65">{answerMarketPriceSources.notice}</p>
            </div>
          )}

          {answerDbskkvReferences.length > 0 && (
            <div className="mt-2 rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-100">DBSKKV historical agronomy references · 2023</p>
                <span className="text-[10px] text-amber-200">Konkan Kharif rice only</span>
              </div>
              {answerDbskkvReferences.map((source) => (
                <div key={source.id} className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2">
                  <p className="text-xs font-semibold text-white">{source.district} · {source.title}</p>
                  {source.sowingWindows.map((window) => (
                    <p key={window.meteorologicalWeek} className="mt-1 text-[10px] leading-4 text-white/70">
                      {window.meteorologicalWeek} ({window.calendarWindow}) · Early: {window.earlyVarieties.join(", ") || "—"} · Mid-late: {window.midLateVarieties.join(", ") || "—"} · Late: {window.lateVarieties.join(", ") || "—"}
                    </p>
                  ))}
                  <p className="mt-1 text-[10px] leading-4 text-amber-100/70">{source.verificationStatus}</p>
                  <a href={source.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-amber-200 underline">Open DBSKKV source</a>
                </div>
              ))}
            </div>
          )}

        </section>

        <section className="rounded-2xl border border-green-800/50 bg-[#09170c] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{lang === "hi" ? "फसल, खाद और पानी की सलाह" : lang === "mr" ? "पीक, खत आणि पाण्याचा सल्ला" : "Crop, fertilizer & watering advice"}</h2>
              <p className="mt-1 text-sm text-white/55">{lang === "hi" ? "फसल और उसकी अवस्था बताएं। AI सेंसर, मौसम और उपलब्ध सैटेलाइट रिपोर्ट देखेगा।" : lang === "mr" ? "पीक आणि त्याची अवस्था सांगा. AI सेन्सर, हवामान आणि उपलब्ध सॅटेलाइट अहवाल पाहील." : "Add crop and field details. AI creates separate crop, fertilizer and watering cards using the available evidence."}</p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-white/45">{currentFarmName}</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-white/65">
              {lang === "hi" ? "फसल" : lang === "mr" ? "पीक" : "Crop"}
              <input value={cropTypeInput} onChange={(event) => setCropTypeInput(event.target.value)} placeholder={lang === "hi" ? "जैसे कपास" : lang === "mr" ? "उदा. कापूस" : "e.g. Cotton (leave blank to ask AI)"} maxLength={80} className="mt-1 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500" />
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "फसल की अवस्था" : lang === "mr" ? "पिकाची अवस्था" : "Crop stage"}
              <select value={cropStage} onChange={(event) => setCropStage(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-green-500">
                <option value="not-sure">Not sure</option>
                <option value="sowing">Sowing / रोपणी</option>
                <option value="seedling">Seedling / छोटी पौध</option>
                <option value="vegetative">Vegetative / बढ़वार</option>
                <option value="flowering">Flowering / फूल</option>
                <option value="fruiting">Fruiting / फल बनना</option>
                <option value="maturity">Maturity / पकना</option>
              </select>
            </label>
            <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:col-span-2">
              <p className="text-xs text-white/45">{lang === "hi" ? "मौसम का स्थान" : lang === "mr" ? "हवामानाचे ठिकाण" : "Weather location"}</p>
              <p className="mt-1 text-sm font-semibold text-white">📍 Akola, Maharashtra</p>
            </div>
            <div className="rounded-xl border border-cyan-700/30 bg-cyan-950/15 p-3 sm:col-span-2">
              <p className="text-xs font-semibold text-cyan-100">PoCRA / NBSS village soil reference (optional)</p>
              <p className="mt-1 text-[11px] leading-5 text-white/50">Choose the exact village to load its published soil-property ranges. These are village-wide references, not your farm's test report.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <label className="text-xs text-white/65">
                  District
                  <select value={pocraDistrictCode} onChange={async (event) => {
                    const code = event.target.value;
                    setPocraDistrictCode(code);
                    setPocraTalukaCode("");
                    setPocraVillageCode("");
                    setPocraTalukas([]);
                    setPocraVillages([]);
                    setPocraOptionsError("");
                    if (!code) return;
                    setPocraLoading(true);
                    try {
                      const response = await apiFetch(`/api/farm-ai/pocra/districts/${code}/talukas`);
                      const payload = await response.json().catch(() => ({}));
                      if (!response.ok) throw new Error(payload.error || "Taluka list unavailable");
                      setPocraTalukas(Array.isArray(payload.talukas) ? payload.talukas : []);
                    } catch {
                      setPocraOptionsError("Could not load talukas. Please retry.");
                    } finally {
                      setPocraLoading(false);
                    }
                  }} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500">
                    <option value="">Select district</option>
                    {pocraDistricts.map((item) => <option key={item.dtncode} value={item.dtncode}>{item.dtname}{item.is_pocra ? " · PoCRA" : ""}</option>)}
                  </select>
                </label>
                <label className="text-xs text-white/65">
                  Taluka
                  <select value={pocraTalukaCode} disabled={!pocraDistrictCode || pocraLoading} onChange={async (event) => {
                    const code = event.target.value;
                    setPocraTalukaCode(code);
                    setPocraVillageCode("");
                    setPocraVillages([]);
                    setPocraOptionsError("");
                    if (!code) return;
                    setPocraLoading(true);
                    try {
                      const response = await apiFetch(`/api/farm-ai/pocra/talukas/${code}/villages`);
                      const payload = await response.json().catch(() => ({}));
                      if (!response.ok) throw new Error(payload.error || "Village list unavailable");
                      setPocraVillages(Array.isArray(payload.villages) ? payload.villages : []);
                    } catch {
                      setPocraOptionsError("Could not load villages. Please retry.");
                    } finally {
                      setPocraLoading(false);
                    }
                  }} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500 disabled:opacity-40">
                    <option value="">Select taluka</option>
                    {pocraTalukas.map((item) => <option key={item.thncode} value={item.thncode}>{item.thname}</option>)}
                  </select>
                </label>
                <label className="text-xs text-white/65">
                  Village
                  <select value={pocraVillageCode} disabled={!pocraTalukaCode || pocraLoading} onChange={(event) => setPocraVillageCode(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-500 disabled:opacity-40">
                    <option value="">Select village</option>
                    {pocraVillages.map((item) => <option key={item.vincode} value={item.vincode}>{item.vlname}</option>)}
                  </select>
                </label>
              </div>
              {pocraLoading && <p className="mt-2 text-[11px] text-cyan-100/70">Loading PoCRA locations…</p>}
              {pocraOptionsError && <p role="status" className="mt-2 text-[11px] text-amber-200">{pocraOptionsError}</p>}
            </div>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "मिट्टी का प्रकार (पता हो तो)" : lang === "mr" ? "मातीचा प्रकार (माहित असल्यास)" : "Soil type (optional)"}
              <input value={soilType} onChange={(event) => setSoilType(event.target.value)} placeholder="e.g. Black cotton soil" maxLength={80} className="mt-1 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500" />
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "सिंचाई का तरीका" : lang === "mr" ? "सिंचन पद्धत" : "Irrigation method"}
              <select value={irrigationMethod} onChange={(event) => setIrrigationMethod(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-green-500">
                <option value="not-sure">Not sure</option>
                <option value="drip">Drip</option>
                <option value="sprinkler">Sprinkler</option>
                <option value="flood">Flood / furrow</option>
                <option value="rainfed">Rain-fed</option>
              </select>
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "फसल का मौसम" : lang === "mr" ? "पिकाचा हंगाम" : "Cropping season"}
              <select value={cropSeason} onChange={(event) => setCropSeason(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-green-500">
                <option value="not-specified">Not specified</option>
                <option value="kharif">Kharif / खरीप</option>
                <option value="rabi">Rabi / रब्बी</option>
                <option value="summer">Summer / उन्हाळी</option>
                <option value="perennial">Perennial / बहुवर्षीय</option>
              </select>
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "खेती की पद्धति" : lang === "mr" ? "शेती पद्धत" : "Production system"}
              <select value={productionSystem} onChange={(event) => setProductionSystem(event.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-[#102014] px-3 py-2.5 text-sm text-white outline-none focus:border-green-500">
                <option value="not-specified">Not specified</option>
                <option value="conventional">Conventional</option>
                <option value="organic">Organic / सेंद्रिय</option>
              </select>
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "उत्पादन का उद्देश्य (वैकल्पिक)" : lang === "mr" ? "उत्पादनाचा उद्देश (पर्यायी)" : "Crop purpose (optional)"}
              <input value={cropPurpose} onChange={(event) => setCropPurpose(event.target.value)} placeholder="e.g. Seed production" maxLength={80} className="mt-1 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500" />
            </label>
            <label className="text-xs text-white/65">
              {lang === "hi" ? "फसल चक्र (यदि पता हो)" : lang === "mr" ? "पीक फेरपालट (माहित असल्यास)" : "Crop sequence (optional)"}
              <input value={cropSequence} onChange={(event) => setCropSequence(event.target.value)} placeholder="e.g. Soybean-Wheat" maxLength={160} className="mt-1 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500" />
            </label>
          </div>

          <div className="mt-5 rounded-2xl border border-amber-700/35 bg-amber-950/15 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-amber-100">
                  {lang === "hi" ? "अगले 10 दिनों का कीट-वॉच" : lang === "mr" ? "पुढील १० दिवसांची कीड-वॉच" : "Next 10-day pest watch"}
                </h3>
                <p className="mt-1 text-xs leading-5 text-white/55">
                  {lang === "hi"
                    ? "अगले 10 दिनों का मौसम, CROPSAP निगरानी और उपग्रह की पुरानी बनाम हाल की तस्वीरों की तुलना करें। प्रमाणित मॉडल के बिना कीट की संभावना नहीं दिखाई जाएगी।"
                    : lang === "mr"
                      ? "पुढील १० दिवसांचे हवामान, CROPSAP निरीक्षण आणि उपग्रह प्रतिमांची जुनी-विरुद्ध-नवीन तुलना एकत्र पाहा. प्रमाणित मॉडेलशिवाय कीड-जोखीम दाखवली जाणार नाही."
                      : "Compare fresh baseline-vs-recent satellite images with the 10-day weather outlook and crop-matched CROPSAP surveillance. No pest probability is shown until a local model is validated."}
                </p>
              </div>
              <span className="rounded-full border border-amber-500/30 px-2.5 py-1 text-[10px] font-semibold text-amber-200">Early warning · evidence-gated</span>
            </div>
            <label className="mt-3 block text-xs text-white/65">
              {lang === "hi" ? "हाल की खेत-जांच / ट्रैप नोट्स (वैकल्पिक)" : lang === "mr" ? "अलीकडील शेत तपासणी / ट्रॅप नोंदी (पर्यायी)" : "Recent field scouting / trap notes (optional)"}
              <textarea
                value={scoutingNotes}
                onChange={(event) => setScoutingNotes(event.target.value)}
                maxLength={1200}
                rows={2}
                placeholder={lang === "hi" ? "जैसे: 19 दिसंबर को 2 फेरोमोन ट्रैप में 4 पतंगे मिले।" : lang === "mr" ? "उदा. १९ डिसेंबर रोजी २ फेरोमोन ट्रॅपमध्ये ४ पतंग आढळले." : "e.g. 4 moths in 2 pheromone traps during scouting on 19 Dec."}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
              />
            </label>
            <button
              type="button"
              onClick={() => void createTenDayPestWatch()}
              disabled={pestWatchLoading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-100 disabled:opacity-50"
            >
              {pestWatchLoading
                ? (lang === "hi" ? "उपग्रह तस्वीरें और 10-दिन का डेटा देख रहे हैं…" : lang === "mr" ? "उपग्रह प्रतिमा आणि १० दिवसांचा डेटा तपासत आहोत…" : "Comparing satellite images + 10-day evidence…")
                : (lang === "hi" ? "10-दिन का कीट-वॉच बनाएं" : lang === "mr" ? "१० दिवसांची कीड-वॉच तयार करा" : "Generate 10-day pest watch")}
            </button>
            {pestWatchError && <p role="alert" className="mt-3 rounded-lg border border-red-500/30 bg-red-950/30 p-2.5 text-xs text-red-200">{pestWatchError}</p>}
            {pestWatch && (
              <div className="mt-3 space-y-3">
                <div className="rounded-xl border border-amber-500/25 bg-black/25 p-3">
                  <p className="text-sm font-semibold leading-6 text-amber-100">{pestWatch.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-white/60">
                    <span className="rounded-full border border-white/10 px-2 py-1">Weather: {pestWatch.forecast.provider ?? "unavailable"}</span>
                    <span className="rounded-full border border-white/10 px-2 py-1">Forecast days: {pestWatch.forecast.availableDays}/10</span>
                    <span className="rounded-full border border-white/10 px-2 py-1">CROPSAP records: {pestWatch.surveillance.records.length}</span>
                    <span className="rounded-full border border-white/10 px-2 py-1">Pest forecast: not issued</span>
                  </div>
                </div>
                {pestWatch.forecast.days.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-white/75">Weather inputs used for the watch</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {pestWatch.forecast.days.map((day) => (
                        <div key={day.date} className="rounded-lg border border-white/10 bg-black/20 p-2">
                          <p className="text-[10px] font-semibold text-white/75">{day.date}</p>
                          <p className="mt-1 text-xs text-white">{day.temperatureMaxC == null ? "—" : String(day.temperatureMaxC) + "°"} / {day.temperatureMinC == null ? "—" : String(day.temperatureMinC) + "°"}</p>
                          <p className="mt-1 text-[10px] text-sky-200">Rain {day.precipitationMm == null ? "—" : String(day.precipitationMm) + " mm"}</p>
                          <p className="text-[10px] text-white/50">RH {day.relativeHumidityMaxPercent == null ? "—" : String(day.relativeHumidityMaxPercent) + "%"}</p>
                          <p className="text-[10px] text-white/50">Wind {day.windSpeedMaxKmh == null ? "—" : String(day.windSpeedMaxKmh) + " km/h"}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] leading-4 text-white/45">{pestWatch.forecast.notice}</p>
                    {!!pestWatch.forecast.missingDates?.length && <p className="mt-1 text-xs text-amber-100">Missing forecast dates: {pestWatch.forecast.missingDates.join(", ")}</p>}
                  </div>
                )}
                {pestWatch.surveillance.records.length > 0 && (
                  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-amber-100">Recent CROPSAP village surveillance</p>
                      <a href={pestWatch.surveillance.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-amber-200 underline">Official source</a>
                    </div>
                    <div className="mt-2 space-y-2">
                      {pestWatch.surveillance.records.slice(0, 5).map((record) => (
                        <div key={record.id} className="rounded-lg border border-white/10 p-2">
                          <p className="text-xs font-semibold text-white">{record.crop} · {record.pest}</p>
                          <p className="mt-1 text-[10px] text-white/55">{record.advisoryDate} · {record.village}, {record.taluka} · {record.incidenceStatus}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] leading-4 text-amber-100/70">{pestWatch.surveillance.notice}</p>
                  </div>
                )}
                {pestWatch.satellite.images && pestWatch.satellite.images.length > 0 && (
                  <div className="rounded-xl border border-emerald-700/30 bg-emerald-950/15 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-emerald-100">Satellite image comparison · {pestWatch.satellite.images.length} images</p>
                      {pestWatch.satellite.imageWindow && <span className="text-[10px] text-white/50">{pestWatch.satellite.imageWindow.from} – {pestWatch.satellite.imageWindow.to}</span>}
                    </div>
                    <p className="mt-1 text-[10px] leading-4 text-white/50">Only matching earlier and recent layers support change comparison. Colours are index visualisations, not measured pest counts.</p>
                    <p className="mt-1 text-xs text-white/70">Complete layer pairs: {pestWatch.satellite.completePestWatchPairs?.length ?? "—"}/5</p>
                    {!!pestWatch.satellite.unavailableLayers?.length && <p role="status" className="mt-2 text-xs text-amber-100">Missing images (not analysed): {pestWatch.satellite.unavailableLayers.join(", ")}</p>}
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {pestWatch.satellite.images.map((image) => (
                        <figure key={image.id} className="overflow-hidden rounded-lg border border-white/10 bg-black/25">
                          <img
                            src={"data:" + image.mimeType + ";base64," + image.data}
                            alt={image.label}
                            loading="lazy"
                            className="block aspect-[4/3] w-full bg-black object-contain"
                          />
                          <figcaption className="p-2">
                            <p className="text-[11px] font-semibold text-white">{image.label}</p>
                            <p className="mt-1 text-[10px] text-white/45">{image.source} · {image.resolution}</p>
                            <p className="mt-1 text-[10px] leading-4 text-white/55">{image.observation}</p>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                    {pestWatch.satellite.imageAnalysis && (
                      <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100/80">AI image comparison</p>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/75">{pestWatch.satellite.imageAnalysis}</p>
                      </div>
                    )}
                  </div>
                )}
                {!pestWatch.satellite.imageAnalysisAvailable && (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-950/15 p-2 text-[10px] leading-4 text-amber-100/80">
                    A usable multi-layer satellite comparison was unavailable for this run. The watch uses weather and surveillance only; it does not claim image-based hotspot detection.
                  </p>
                )}
                {!!pestWatch.researchCandidates?.length && (
                  <details className="rounded-xl border border-white/10 p-3 text-xs text-white/70">
                    <summary className="cursor-pointer font-semibold">{lang === "mr" ? "संशोधन मॉडेल (अंदाज नाही)" : lang === "hi" ? "शोध मॉडल (पूर्वानुमान नहीं)" : "Research models — not your farm forecast"}</summary>
                    {pestWatch.researchCandidates.map((model) => (
                      <div key={model.id} className="mt-3 border-t border-white/10 pt-2">
                        <a href={model.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-emerald-200 underline">{model.title}</a>
                        <p className="mt-1">{model.reportedLeadTime}</p>
                        <p className="mt-1 text-white/50">{model.note}</p>
                      </div>
                    ))}
                  </details>
                )}
                <p className="text-[10px] leading-4 text-white/50">{pestWatch.satellite.use} {pestWatch.scouting.note}</p>
              </div>
            )}
          </div>

          <button type="button" onClick={() => void createActionPlan()} disabled={planning} className="sens-primary-button mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            {planning ? (lang === "hi" ? "प्लान बन रहा है…" : lang === "mr" ? "आराखडा तयार होत आहे…" : "Creating action plan…") : (lang === "hi" ? "सुझाव अपडेट करें" : lang === "mr" ? "सूचना अपडेट करा" : "Refresh recommendations")}
          </button>
          {planError && <p role="alert" className="mt-3 rounded-xl border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-200">{planError}</p>}
          {actionPlan && (
            <div className="mt-4 space-y-3">
              <p className="text-sm font-semibold leading-6 text-green-100">{actionPlan.summary}</p>
              {planSources && <div className="flex flex-wrap gap-2 text-[10px] text-white/55">
                <span className="rounded-full border border-white/10 px-2.5 py-1">Sensor: {planSources.sensorFresh ? "recent" : "not verified"}</span>
                <span className="rounded-full border border-white/10 px-2.5 py-1">Weather: {planSources.weatherAvailable ? "available" : "unavailable"}</span>
                <span className="rounded-full border border-white/10 px-2.5 py-1">Satellite: {planSources.satelliteAvailable ? "saved analysis used" : "not available"}</span>
              </div>}
              {planSources?.cropsapContext?.available && (
                <div className="rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-amber-100">CROPSAP pest surveillance</p>
                    <a href={planSources.cropsapContext.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-amber-200 underline">Official register</a>
                  </div>
                  <p className="mt-1 text-[11px] text-white/55">{planSources.cropsapContext.district?.name}{planSources.cropsapContext.crop ? " · " + planSources.cropsapContext.crop.name : ""} · {planSources.cropsapContext.totalAdvisories} matching records</p>
                  <div className="mt-2 space-y-2">
                    {planSources.cropsapContext.advisories.slice(0, 4).map((item) => (
                      <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-white">{item.crop} · {item.pest}</p>
                          <span className="text-[10px] text-amber-100">{item.incidenceStatus}</span>
                        </div>
                        <p className="mt-1 text-[10px] text-white/55">{item.advisoryDate} · {item.taluka} · {item.village}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{planSources.cropsapContext.notice}</p>
                </div>
              )}
              {planSources?.ipmContext?.available && (
                <div className="rounded-xl border border-emerald-700/30 bg-emerald-950/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-emerald-100">ICAR-NRIIPM integrated pest management</p>
                    <div className="flex gap-3 text-[10px]">
                      <a href={planSources.ipmContext.sourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">IPM modules</a>
                      <a href={planSources.ipmContext.principlesSourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">IPM principles</a>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2">
                    {[...planSources.ipmContext.localModules, ...planSources.ipmContext.generalGuides].map((item) => (
                      <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-white">{item.title}</p>
                          <span className="text-[10px] text-emerald-200">{item.matchType === "local-validation" ? "Local field validation" : "General crop guide"}</span>
                        </div>
                        <p className="mt-1 text-[10px] text-white/55">{item.studyLocation} · {item.studyPeriod}</p>
                        <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-emerald-200 underline">Open source</a>
                      </div>
                    ))}
                    {planSources.ipmContext.regionalReferences.map((item) => (
                      <div key={item.id} className="rounded-lg border border-amber-700/20 bg-amber-950/10 p-2">
                        <p className="text-xs font-semibold text-white">{item.title} <span className="font-normal text-amber-200">· Regional research only</span></p>
                        <p className="mt-1 text-[10px] text-white/55">{item.studyLocation} · {item.studyPeriod}</p>
                        <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-[10px] text-amber-200 underline">Open source</a>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{planSources.ipmContext.notice}</p>
                </div>
              )}
              {planSources?.pocraSoilContext?.available && (
                <div className="rounded-xl border border-cyan-700/30 bg-cyan-950/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-cyan-100">PoCRA / NBSS village soil reference</p>
                    <a href={planSources.pocraSoilContext.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-cyan-200 underline">Official source</a>
                  </div>
                  <p className="mt-1 text-[11px] text-white/55">{planSources.pocraSoilContext.village?.name}, {planSources.pocraSoilContext.taluka?.name}, {planSources.pocraSoilContext.district?.name}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {planSources.pocraSoilContext.parameters.map((item) => (
                      <div key={item.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
                        <p className="text-[10px] text-white/55">{item.parameter}</p>
                        <p className="mt-1 text-xs font-semibold text-white">{item.min}–{item.max} <span className="font-normal text-white/50">{item.unit}</span></p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-amber-100/80">{planSources.pocraSoilContext.notice}</p>
                </div>
              )}
              {planSources?.pdkvAdvisories?.map((source) => (
                <a
                  key={source.id}
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={source.applicability}
                  className="inline-flex rounded-full border border-green-700/40 bg-green-900/20 px-2.5 py-1 text-[10px] text-green-200 hover:bg-green-800/40"
                >
                  PDKV Soil Science · {source.title}
                </a>
              ))}
              {planSources?.pdkv2026Recommendations?.map((source) => (
                <a
                  key={source.id}
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={source.applicability + " | " + source.matchReason + " | " + source.sourcePage}
                  className="inline-flex rounded-full border border-cyan-700/40 bg-cyan-900/20 px-2.5 py-1 text-[10px] text-cyan-100 hover:bg-cyan-800/40"
                >
                  PDKV AGRESCO 2026 · {source.sourceRecommendationNumber ? `#${source.sourceRecommendationNumber} · ` : ""}{source.title}
                </a>
              ))}
              {planSources?.mpkv2026Recommendations?.map((source) => (
                <a
                  key={source.id}
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={source.applicability + " | " + source.matchReason + " | " + source.sourcePage + " | " + source.verificationStatus}
                  className="inline-flex rounded-full border border-violet-700/40 bg-violet-900/20 px-2.5 py-1 text-[10px] text-violet-100 hover:bg-violet-800/40"
                >
                  MPKV Rahuri 2026 · #{source.sourceRecommendationNumber} · {source.title}
                </a>
              ))}
              {planSources?.dbskkvAgronomy2023Recommendations?.map((source) => (
                <a
                  key={source.id}
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={source.verificationStatus}
                  className="inline-flex rounded-full border border-orange-700/40 bg-orange-900/20 px-2.5 py-1 text-[10px] text-orange-100 hover:bg-orange-800/40"
                >
                  DBSKKV Agronomy 2023 · Historical · {source.district}
                </a>
              ))}

              {planSources?.gkmsContext?.available && (
                <a
                  href={planSources.gkmsContext.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={planSources.gkmsContext.notice}
                  className="inline-flex rounded-full border border-sky-700/40 bg-sky-900/20 px-2.5 py-1 text-[10px] text-sky-100 hover:bg-sky-800/40"
                >
                  IMD GKMS · {planSources.gkmsContext.district} district bulletin
                </a>
              )}
              {planSources?.akolaDsaContext?.available && (
                <a
                  href={planSources.akolaDsaContext.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={planSources.akolaDsaContext.notice}
                  className="inline-flex rounded-full border border-lime-700/40 bg-lime-900/20 px-2.5 py-1 text-[10px] text-lime-100 hover:bg-lime-800/40"
                >
                  Maharashtra DES Akola · {planSources.akolaDsaContext.referenceYear} baseline
                </a>
              )}
              {planSources?.mahabeejContext?.available && (
                <div className="rounded-xl border border-emerald-700/30 bg-emerald-950/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-emerald-100">MAHABEEJ / MSSCL R&amp;D portfolio reference</p>
                    <div className="flex gap-3 text-[10px]">
                      <a href={planSources.mahabeejContext.sourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">MSSCL FAQ</a>
                      <a href={planSources.mahabeejContext.researchSourceUrl} target="_blank" rel="noreferrer" className="text-emerald-200 underline">R&amp;D portfolio</a>
                    </div>
                  </div>
                  <p className="mt-1 text-[10px] text-white/55">Catalogue website update: {planSources.mahabeejContext.catalogueUpdatedAt}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {planSources.mahabeejContext.references.map((item) => (
                      <span key={item.id} title={item.applicabilityNote + " " + item.verificationStatus} className="rounded-lg border border-white/10 bg-black/20 px-2 py-1 text-[10px] text-emerald-100">
                        {item.crop} · {item.variety}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-4 text-emerald-100/70">{planSources.mahabeejContext.notice}</p>
                </div>
              )}
              {planSources?.hortsapContext?.available && (
                <div className="rounded-xl border border-amber-700/30 bg-amber-950/15 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-amber-100">HORTSAP · ICAR-NRIIPM historical surveillance · {planSources.hortsapContext.reportYear}</p>
                    <div className="flex gap-3 text-[10px]">
                      <a href={planSources.hortsapContext.annualReportUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">Annual report</a>
                      <a href={planSources.hortsapContext.currentPortalUrl} target="_blank" rel="noreferrer" className="text-amber-200 underline">Current portal</a>
                    </div>
                  </div>
                  <p className="mt-1 text-[10px] text-white/55">{planSources.hortsapContext.crop}{planSources.hortsapContext.district ? " · " + planSources.hortsapContext.district : " · Maharashtra coverage"}</p>
                  {planSources.hortsapContext.cropCoverage && (
                    <p className="mt-1 text-[10px] leading-4 text-white/70">
                      2025 programme coverage: {planSources.hortsapContext.cropCoverage.areaHa.toLocaleString("en-IN")} ha · {planSources.hortsapContext.cropCoverage.districts} districts · {planSources.hortsapContext.cropCoverage.villages} villages · {planSources.hortsapContext.cropCoverage.pestScoutEntries.toLocaleString("en-IN")} scout entries.
                    </p>
                  )}
                  {planSources.hortsapContext.matchedObservations.map((item) => (
                    <p key={item.id} className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2 text-[10px] leading-4 text-amber-100">
                      2025: {item.pest} crossed ETL in {item.etCrossedVillages} villages{item.reportingWindow ? " · " + item.reportingWindow : ""}.
                    </p>
                  ))}
                  <p className="mt-2 text-[10px] leading-4 text-amber-100/75">{planSources.hortsapContext.notice}</p>
                </div>
              )}
              {planSources?.vnmkv2026VarietyReferences?.map((source) => (
                <a
                  key={source.id}
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={source.applicability + " | " + source.verificationStatus}
                  className="inline-flex rounded-full border border-amber-700/40 bg-amber-900/20 px-2.5 py-1 text-[10px] text-amber-100 hover:bg-amber-800/40"
                >
                  VNMKV Parbhani 2026 · {source.title}
                </a>
              ))}
              {actionPlan.actions.map((item, index) => (
                <div key={index} className="rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-white">{index + 1}. {item.title}</p>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase ${item.status === "do" ? "bg-green-500/15 text-green-200" : item.status === "hold" ? "bg-amber-500/15 text-amber-200" : "bg-sky-500/15 text-sky-200"}`}>{item.status === "do" ? (lang === "hi" ? "करें" : lang === "mr" ? "करा" : "Do") : item.status === "hold" ? (lang === "hi" ? "रुकें" : lang === "mr" ? "थांबा" : "Wait") : (lang === "hi" ? "जांचें" : lang === "mr" ? "तपासा" : "Check")}</span>
                  </div>
                  <p className="mt-1 text-xs text-green-200/70">{item.timing}</p>
                  <p className="mt-2 text-sm leading-6 text-white/85">{item.action}</p>
                  <p className="mt-1 text-xs leading-5 text-white/45">{item.reason}</p>
                </div>
              ))}
              <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100/80">{actionPlan.important}</p>
              <p className="text-[10px] text-white/35">AI advice is based only on the available inputs. Device readings are not a lab test; verify important actions locally.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
