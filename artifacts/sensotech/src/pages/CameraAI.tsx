import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  ChevronDown,
  CheckCircle2,
  FlipHorizontal,
  History as HistoryIcon,
  Images,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api-url";
import type { Language } from "@/lib/translations";

interface CameraAIProps {
  farmId: string;
  farmName: string;
  lang: Language;
  onBack: () => void;
}

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface DiagnosisIssue {
  name: string;
  likelihood: "likely" | "possible" | "uncertain";
  confidence: "high" | "medium" | "low";
  visibleSigns: string;
  whatToCheck: string;
}

interface Diagnosis {
  summary: string;
  cropAssessment: string;
  possibleIssues: DiagnosisIssue[];
  severity: "low" | "moderate" | "high" | "urgent" | "uncertain";
  nextSteps: string[];
  treatmentGuidance: string[];
  prevention: string[];
  needMorePhotos: boolean;
  photoTips: string[];
}

interface CropIdentification {
  cropName: string;
  scientificName: string;
  confidence: "provided" | "high" | "medium" | "low";
  source: "farmer" | "image";
  visibleEvidence: string;
  alternatives: string[];
}

interface CropProtectionEvidence {
  checkedAt: string;
  crop: string;
  location: string | null;
  cropsap: {
    available: boolean;
    district: string | null;
    crop: string | null;
    sourceUrl: string;
    advisories: Array<{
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
  universityReferences: Array<{
    id: string;
    title: string;
    scope: string;
    cropMatch: string;
    sourceUrl: string;
  }>;
  ipmReferences: Array<{
    id: string;
    title: string;
    crop: string;
    studyLocation: string;
    studyPeriod: string;
    matchType: "local-validation" | "regional-reference" | "general-guide";
    applicability: string;
    sourceUrl: string;
    farmerGuidance: string;
  }>;
  notice: string;
}

interface SavedCameraScan {
  id: string;
  farmId: string;
  farmName: string;
  cropType: string;
  cropStage: string;
  generatedAt: string;
  imageCount: number;
  diagnosis: Diagnosis;
  cropIdentification?: CropIdentification;
  cropProtectionEvidence?: CropProtectionEvidence;
}

type ScreenMode = "camera" | "review" | "result" | "history";

const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const COPY: Record<Language, Record<string, string>> = {
  en: {
    title: "Camera AI",
    subtitle: "SENSOTECH Camera AI",
    cameraStarting: "Starting your camera…",
    cameraReady: "Camera ready",
    cameraDenied: "Camera permission was not granted. Allow camera access in your browser, or choose photos from your device.",
    cameraUnavailable: "Live camera is not available in this browser. You can still choose photos from your device.",
    openGallery: "Gallery",
    capture: "Capture",
    switchCamera: "Switch camera",
    pointCamera: "Photograph a crop, fertilizer, pesticide or farm tool",
    reviewTitle: "Review your photos",
    question: "Ask a question (optional)",
    example: "When should I use this for cotton?",
    auto: "Photos are sent for automatic identification.",
    retryPhoto: "Automatic identification failed. Tap Analyze to retry.",
    askAgain: "Get answer",
    reviewHint: "Add up to 5 views of one item. Include both sides of the label.",
    addPhotos: "Add photos",
    useCamera: "Open camera",
    remove: "Remove photo",
    cropOptional: "Crop name (optional — AI can detect from photos)",
    cropPlaceholder: "e.g. Cotton, soybean, lemon",
    stageOptional: "Growth stage (optional)",
    stageUnknown: "Not sure",
    stageSeedling: "Seedling",
    stageVegetative: "Vegetative",
    stageFlowering: "Flowering",
    stageFruiting: "Fruiting",
    stageHarvest: "Near harvest",
    analyze: "Analyze with SENSOTECH AI",
    analyzing: "Analyzing photos…",
    analyzingHint: "Checking your photos and question…",
    resultTitle: "Crop health report",
    possibleCauses: "Possible causes",
    cameraUnavailableLabel: "Camera unavailable",
    newScan: "New scan",
    nextSteps: "What to do next",
    fullReport: "Full report",
    moreSteps: "More steps",
    treatment: "Treatment guidance",
    prevention: "Prevention",
    photoTips: "Better photos to take",
    cropAssessment: "Crop assessment",
    visibleSigns: "Visible signs",
    checkFor: "What to check",
    likely: "Likely",
    possible: "Possible",
    uncertain: "Uncertain",
    confidence: "AI confidence",
    severity: "Attention level",
    low: "Low",
    moderate: "Moderate",
    high: "High",
    urgent: "Urgent",
    noClearIssue: "No clear problem could be identified from these photos.",
    disclaimer: "Photo check only. Ask your local KVK or agriculture officer before spraying.",
    officialEvidence: "Official crop-protection evidence",
    checkedAt: "Sources checked",
    noCurrentAdvisory: "No recent crop-and-district matched CROPSAP observation was available for this scan.",
    villageObservation: "Village surveillance observation — not proof of infestation on this farm.",
    universitySources: "Maharashtra university references",
    ipmReferences: "ICAR integrated pest-management references",
    localValidation: "Local validation",
    regionalReference: "Regional reference only",
    generalGuide: "General guide",
    openSource: "Open official source",
    selected: "photos selected",
    limit: "You can select up to 5 photos.",
    unsupported: "Please select JPG, PNG or WebP photos.",
    tooLarge: "A photo is too large. Please try another image.",
    analyzeError: "Could not analyze these photos. Please try again.",
    noPhotos: "Choose a photo first.",
    cameraPermission: "Camera access is needed for live capture.",
    privacy: "Photos are used only for this analysis and are not retained. The text report can be saved privately in your account history.",
    retry: "Try again",
    back: "Back",
    history: "History",
    historyTitle: "Farm scan history",
    historyHint: "Your saved AI crop-health reports for this farm.",
    historyEmpty: "No saved scans for this farm yet. Complete a Camera AI scan to see it here.",
    historyError: "Could not load scan history. Please retry.",
    backToCamera: "Back to camera",
    viewReport: "View report",
    savedToHistory: "Scan report saved privately for this farm.",
    historySaveFailed: "Report generated, but it could not be saved to history. You can still read it now.",
    unknownCrop: "Crop not specified",
    cropIdentification: "Crop identification",
    farmerProvided: "Provided by you",
    aiDetected: "AI image check",
    highConfidence: "High visual confidence (AI estimate)",
    tentative: "Tentative — please verify",
    notIdentified: "Could not reliably identify this crop",
    scientificName: "Scientific name",
    visibleEvidenceLabel: "Visible clues",
    alternatives: "Other possible crops",
  },
  hi: {
    title: "Camera AI",
    subtitle: "SENSOTECH Camera AI",
    cameraStarting: "कैमरा शुरू हो रहा है…",
    cameraReady: "कैमरा तैयार है",
    cameraDenied: "कैमरे की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें या अपने फोन से फोटो चुनें।",
    cameraUnavailable: "इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। आप फोन से फोटो चुन सकते हैं।",
    openGallery: "गैलरी",
    capture: "फोटो लें",
    switchCamera: "कैमरा बदलें",
    pointCamera: "फसल, खाद, कीटनाशक या कृषि उपकरण की फोटो लें",
    reviewTitle: "फोटो देखें",
    question: "अपना सवाल लिखें (वैकल्पिक)",
    example: "कपास के लिए इसे कब इस्तेमाल करूं?",
    auto: "पहचान के लिए फोटो अपने आप भेजी जाएगी।",
    retryPhoto: "पहचान नहीं हो सकी। दोबारा जांचें।",
    askAgain: "जवाब पाएं",
    reviewHint: "एक चीज की 5 तक फोटो जोड़ें। लेबल के दोनों तरफ की फोटो लें।",
    addPhotos: "और फोटो जोड़ें",
    useCamera: "कैमरा खोलें",
    remove: "फोटो हटाएं",
    cropOptional: "फसल का नाम (जरूरी नहीं; AI फोटो से पहचानने की कोशिश करेगा)",
    cropPlaceholder: "जैसे कपास, सोयाबीन, नींबू",
    stageOptional: "फसल की अवस्था (जरूरी नहीं)",
    stageUnknown: "पता नहीं",
    stageSeedling: "पौध अवस्था",
    stageVegetative: "विकास अवस्था",
    stageFlowering: "फूल अवस्था",
    stageFruiting: "फल अवस्था",
    stageHarvest: "कटाई के पास",
    analyze: "SENSOTECH AI से जांचें",
    analyzing: "फोटो की जांच हो रही है…",
    analyzingHint: "फोटो और सवाल की जांच हो रही है…",
    resultTitle: "फसल स्वास्थ्य रिपोर्ट",
    possibleCauses: "संभावित कारण",
    cameraUnavailableLabel: "कैमरा उपलब्ध नहीं",
    newScan: "नई जांच",
    nextSteps: "अब क्या करें",
    fullReport: "पूरी रिपोर्ट",
    moreSteps: "और कदम",
    treatment: "उपचार की जानकारी",
    prevention: "बचाव",
    photoTips: "बेहतर फोटो कैसे लें",
    cropAssessment: "फसल की स्थिति",
    visibleSigns: "दिखने वाले लक्षण",
    checkFor: "क्या जांचें",
    likely: "संभावित",
    possible: "हो सकता है",
    uncertain: "पक्का नहीं",
    confidence: "AI का भरोसा",
    severity: "ध्यान देने का स्तर",
    low: "कम",
    moderate: "मध्यम",
    high: "ज्यादा",
    urgent: "तुरंत जांच",
    noClearIssue: "इन फोटो से कोई स्पष्ट समस्या नहीं पहचानी जा सकी।",
    disclaimer: "यह फोटो पर आधारित शुरुआती जांच है। छिड़काव से पहले KVK या कृषि अधिकारी से पूछें।",
    officialEvidence: "सरकारी और कृषि विश्वविद्यालय के स्रोत",
    checkedAt: "स्रोत जांचे गए",
    noCurrentAdvisory: "इस फसल और जिले के लिए हाल की CROPSAP जानकारी नहीं मिली।",
    villageObservation: "गांव का सर्वे रिकॉर्ड — यह आपके खेत में कीट होने का प्रमाण नहीं है।",
    universitySources: "महाराष्ट्र कृषि विश्वविद्यालय के स्रोत",
    ipmReferences: "ICAR एकीकृत कीट प्रबंधन के स्रोत",
    localValidation: "स्थानीय क्षेत्र में परीक्षण",
    regionalReference: "दूसरे क्षेत्र का संदर्भ",
    generalGuide: "सामान्य मार्गदर्शिका",
    openSource: "आधिकारिक स्रोत खोलें",
    selected: "फोटो चुनी गईं",
    limit: "अधिकतम 5 फोटो चुन सकते हैं।",
    unsupported: "JPG, PNG या WebP फोटो चुनें।",
    tooLarge: "फोटो बहुत बड़ी है। दूसरी फोटो चुनें।",
    analyzeError: "फोटो की जांच नहीं हो सकी। दोबारा कोशिश करें।",
    noPhotos: "पहले फोटो चुनें।",
    cameraPermission: "लाइव फोटो के लिए कैमरे की अनुमति जरूरी है।",
    privacy: "फोटो सिर्फ इस जांच के लिए इस्तेमाल होती हैं और सेव नहीं रखी जातीं। रिपोर्ट आपके अकाउंट के निजी इतिहास में सेव हो सकती है।",
    retry: "फिर कोशिश करें",
    back: "वापस",
    history: "इतिहास",
    historyTitle: "खेत की जांच का इतिहास",
    historyHint: "इस खेत की सेव की गई AI फसल रिपोर्ट।",
    historyEmpty: "अभी इस खेत की कोई सेव रिपोर्ट नहीं है। Camera AI से जांच करने पर रिपोर्ट यहां दिखेगी।",
    historyError: "जांच का इतिहास नहीं खुल सका। दोबारा कोशिश करें।",
    backToCamera: "कैमरे पर वापस जाएं",
    viewReport: "रिपोर्ट देखें",
    savedToHistory: "रिपोर्ट इस खेत के निजी जांच इतिहास में सेव हो गई है।",
    historySaveFailed: "रिपोर्ट बन गई, लेकिन इतिहास में सेव नहीं हो सकी। आप अभी इसे पढ़ सकते हैं।",
    unknownCrop: "फसल का नाम नहीं दिया",
    cropIdentification: "फसल की पहचान",
    farmerProvided: "आपने नाम दिया",
    aiDetected: "AI ने फोटो जाँची",
    highConfidence: "फोटो से पहचान पर अच्छा भरोसा",
    tentative: "संभावित पहचान — पुष्टि करें",
    notIdentified: "फसल की पक्की पहचान नहीं हो सकी",
    scientificName: "वैज्ञानिक नाम",
    visibleEvidenceLabel: "फोटो में दिखे संकेत",
    alternatives: "दूसरी संभावित फसलें",
  },
  mr: {
    title: "Camera AI",
    subtitle: "SENSOTECH Camera AI",
    cameraStarting: "कॅमेरा सुरू होत आहे…",
    cameraReady: "कॅमेरा तयार",
    cameraDenied: "कॅमेऱ्याची परवानगी मिळाली नाही. ब्राउझरमध्ये परवानगी द्या किंवा फोनमधून फोटो निवडा.",
    cameraUnavailable: "या ब्राउझरमध्ये लाइव्ह कॅमेरा उपलब्ध नाही. फोनमधून फोटो निवडू शकता.",
    openGallery: "गॅलरी",
    capture: "फोटो काढा",
    switchCamera: "कॅमेरा बदला",
    pointCamera: "पीक, खत, कीटकनाशक किंवा शेतीच्या अवजाराचा फोटो घ्या",
    reviewTitle: "फोटो तपासा",
    question: "तुमचा प्रश्न लिहा (ऐच्छिक)",
    example: "कापसासाठी हे कधी वापरावे?",
    auto: "ओळखीसाठी फोटो आपोआप पाठवला जाईल.",
    retryPhoto: "ओळख पटली नाही. पुन्हा तपासा.",
    askAgain: "उत्तर मिळवा",
    reviewHint: "एकाच वस्तूचे ५ पर्यंत फोटो जोडा. लेबलच्या दोन्ही बाजू दाखवा.",
    addPhotos: "आणखी फोटो जोडा",
    useCamera: "कॅमेरा उघडा",
    remove: "फोटो काढा",
    cropOptional: "पिकाचे नाव (ऐच्छिक; AI फोटोवरून ओळखण्याचा प्रयत्न करेल)",
    cropPlaceholder: "उदा. कापूस, सोयाबीन, लिंबू",
    stageOptional: "पिकाची अवस्था (ऐच्छिक)",
    stageUnknown: "माहित नाही",
    stageSeedling: "रोप अवस्था",
    stageVegetative: "वाढीची अवस्था",
    stageFlowering: "फुलोरा",
    stageFruiting: "फळधारणा",
    stageHarvest: "कापणी जवळ",
    analyze: "SENSOTECH AI कडून तपासा",
    analyzing: "फोटो तपासत आहोत…",
    analyzingHint: "फोटो आणि प्रश्न तपासत आहोत…",
    resultTitle: "पीक आरोग्य अहवाल",
    possibleCauses: "संभाव्य कारणे",
    cameraUnavailableLabel: "कॅमेरा उपलब्ध नाही",
    newScan: "नवीन तपासणी",
    nextSteps: "आता काय करावे",
    fullReport: "संपूर्ण अहवाल",
    moreSteps: "आणखी उपाय",
    treatment: "उपचार मार्गदर्शन",
    prevention: "प्रतिबंध",
    photoTips: "चांगले फोटो कसे काढावेत",
    cropAssessment: "पिकाची स्थिती",
    visibleSigns: "दिसणारी लक्षणे",
    checkFor: "काय तपासावे",
    likely: "शक्यता जास्त",
    possible: "शक्यता",
    uncertain: "निश्चित नाही",
    confidence: "AI विश्वास",
    severity: "लक्ष देण्याची पातळी",
    low: "कमी",
    moderate: "मध्यम",
    high: "जास्त",
    urgent: "तातडीने तपासा",
    noClearIssue: "या फोटोंमधून स्पष्ट समस्या ओळखता आली नाही.",
    disclaimer: "ही फोटोवर आधारित प्राथमिक तपासणी आहे. फवारणीपूर्वी KVK किंवा कृषी अधिकाऱ्यांचा सल्ला घ्या.",
    officialEvidence: "अधिकृत पीक-संरक्षण पुरावे",
    checkedAt: "स्रोत तपासले",
    noCurrentAdvisory: "या पिकासाठी आणि जिल्ह्यासाठी अलीकडील CROPSAP नोंद उपलब्ध नाही.",
    villageObservation: "गावातील सर्वेक्षण नोंद — याचा अर्थ या शेतात कीड आहे असा नाही.",
    universitySources: "महाराष्ट्र कृषी विद्यापीठाचे संदर्भ",
    ipmReferences: "ICAR एकात्मिक कीड व्यवस्थापन संदर्भ",
    localValidation: "स्थानिक क्षेत्रातील चाचणी",
    regionalReference: "इतर प्रदेशातील संदर्भ",
    generalGuide: "सामान्य मार्गदर्शक",
    openSource: "अधिकृत स्रोत उघडा",
    selected: "फोटो निवडले",
    limit: "जास्तीत जास्त 5 फोटो निवडता येतात.",
    unsupported: "JPG, PNG किंवा WebP फोटो निवडा.",
    tooLarge: "फोटो खूप मोठा आहे. दुसरा फोटो वापरून पाहा.",
    analyzeError: "फोटो तपासता आले नाहीत. पुन्हा प्रयत्न करा.",
    noPhotos: "आधी फोटो निवडा.",
    cameraPermission: "लाइव्ह फोटोसाठी कॅमेऱ्याची परवानगी आवश्यक आहे.",
    privacy: "फोटो फक्त या तपासणीसाठी वापरले जातात आणि साठवले जात नाहीत. अहवाल तुमच्या खात्याच्या खाजगी इतिहासात सेव्ह होऊ शकतो.",
    retry: "पुन्हा प्रयत्न करा",
    back: "मागे",
    history: "इतिहास",
    historyTitle: "शेतातील तपासणी इतिहास",
    historyHint: "या शेतासाठी सेव्ह केलेले AI पीक आरोग्य अहवाल.",
    historyEmpty: "या शेतासाठी अजून कोणताही अहवाल सेव्ह नाही. Camera AI तपासणी केल्यावर तो येथे दिसेल.",
    historyError: "तपासणी इतिहास उघडता आला नाही. पुन्हा प्रयत्न करा.",
    backToCamera: "कॅमेऱ्याकडे परत जा",
    viewReport: "अहवाल पाहा",
    savedToHistory: "अहवाल या शेताच्या खाजगी तपासणी इतिहासात सेव्ह झाला आहे.",
    historySaveFailed: "अहवाल तयार झाला, पण इतिहासात सेव्ह करता आला नाही. तुम्ही तो आत्ता वाचू शकता.",
    unknownCrop: "पीक नमूद केलेले नाही",
    cropIdentification: "पिकाची ओळख",
    farmerProvided: "तुम्ही दिलेले नाव",
    aiDetected: "AI ने फोटो तपासला",
    highConfidence: "फोटोवरून ओळखीबाबत चांगला विश्वास",
    tentative: "संभाव्य ओळख — कृपया खात्री करा",
    notIdentified: "पीक निश्चितपणे ओळखता आले नाही",
    scientificName: "शास्त्रीय नाव",
    visibleEvidenceLabel: "फोटोत दिसणारे संकेत",
    alternatives: "इतर संभाव्य पिके",
  },
};

async function compressPhoto(file: File): Promise<PhotoItem> {
  if (file.size > 25 * 1024 * 1024) throw new Error("tooLarge");
  if (!file.type.startsWith("image/")) throw new Error("unsupported");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("unsupported");
  }
  try {
    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("unsupported");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob || blob.size > MAX_PHOTO_BYTES) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.66));
    }
    if (!blob || blob.size > MAX_PHOTO_BYTES) throw new Error("tooLarge");
    const prepared = new File([blob], (file.name.replace(/\.[^.]+$/, "") || "crop-photo") + ".jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
    return { id: crypto.randomUUID(), file: prepared, previewUrl: URL.createObjectURL(blob) };
  } finally {
    bitmap.close();
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read a selected photo."));
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      const comma = value.indexOf(",");
      if (comma < 0) reject(new Error("Could not prepare a selected photo."));
      else resolve(value.slice(comma + 1));
    };
    reader.readAsDataURL(file);
  });
}

type FarmSubject = { kind: string; title: string; answer: string; steps: string[] };

async function encodePhotos(photos: PhotoItem[]) {
  return Promise.all(photos.map(async ({ file }) => ({
    name: file.name,
    mimeType: file.type,
    data: await fileToBase64(file),
  })));
}

export default function CameraAI({ farmId, farmName, lang, onBack }: CameraAIProps) {
  const copy = COPY[lang] ?? COPY.en;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<PhotoItem[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [mode, setMode] = useState<ScreenMode>("camera");
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraLoading, setCameraLoading] = useState(true);
  const [cameraError, setCameraError] = useState("");
  const [error, setError] = useState("");
  const [cropType, setCropType] = useState("");
  const [cropStage, setCropStage] = useState("");
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState<FarmSubject | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [cropIdentification, setCropIdentification] = useState<CropIdentification | null>(null);
  const [cropProtectionEvidence, setCropProtectionEvidence] = useState<CropProtectionEvidence | null>(null);
  const [history, setHistory] = useState<SavedCameraScan[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySaved, setHistorySaved] = useState<boolean | null>(null);

  useEffect(() => {
    setSubject(null);
    setPreviewFailed(false);
    setDetecting(false);
    if (mode !== "review" || !photos.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    setDetecting(true);
    const timer = window.setTimeout(async () => {
      try {
        const images = await encodePhotos(photos);
        if (signal.aborted) return;
        const response = await apiFetch("/api/camera-ai/diagnose", {
          method: "POST", signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ farmId, language: lang, preview: true, images }),
        });
        const payload = await response.json();
        if (!response.ok || !payload.subject) throw new Error("Preview failed");
        if (!signal.aborted) setSubject(payload.subject);
      } catch {
        if (!signal.aborted) setPreviewFailed(true);
      } finally {
        if (!signal.aborted) setDetecting(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [photos, mode, farmId, lang]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => () => {
    photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
  }, []);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    setCameraLoading(mode === "camera");
    setCameraError("");
    if (mode !== "camera") {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      return;
    }

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(copy.cameraUnavailable);
        setCameraLoading(false);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraError("");
      } catch {
        if (!cancelled) setCameraError(copy.cameraDenied);
      } finally {
        if (!cancelled) setCameraLoading(false);
      }
    };

    void startCamera();
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((track) => track.stop());
      if (streamRef.current === stream) streamRef.current = null;
    };
  }, [facingMode, mode, copy.cameraUnavailable, copy.cameraDenied]);

  const addFiles = async (files: FileList | File[]) => {
    setError("");
    setDiagnosis(null);
    const incoming = Array.from(files);
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setError(copy.limit);
      return;
    }
    if (incoming.length > remaining) setError(copy.limit);
    const accepted = incoming.slice(0, remaining);
    const next: PhotoItem[] = [];
    for (const file of accepted) {
      try {
        next.push(await compressPhoto(file));
      } catch (cause) {
        setError(cause instanceof Error && cause.message === "tooLarge" ? copy.tooLarge : copy.unsupported);
      }
    }
    if (next.length) {
      setPhotos((previous) => [...previous, ...next].slice(0, MAX_PHOTOS));
      setMode("review");
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files?.length) void addFiles(files);
    event.target.value = "";
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth < 1 || video.videoHeight < 1) {
      setError(copy.cameraPermission);
      return;
    }
    if (photos.length >= MAX_PHOTOS) {
      setError(copy.limit);
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError(copy.analyzeError);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) {
      setError(copy.analyzeError);
      return;
    }
    const file = new File([blob], "camera-" + Date.now() + ".jpg", { type: "image/jpeg" });
    await addFiles([file]);
  };

  const clearPhotos = () => {
    photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    photosRef.current = [];
    setQuestion("");
    setPhotos([]);
  };

  const removePhoto = (id: string) => {
    const target = photos.find((photo) => photo.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    setPhotos((previous) => previous.filter((photo) => photo.id !== id));
    setDiagnosis(null);
    setError("");
  };

  const runAnalysis = async () => {
    if (!photos.length || analyzing) {
      if (!photos.length) setError(copy.noPhotos);
      return;
    }
    setAnalyzing(true);
    setError("");
    setDiagnosis(null);
    setCropIdentification(null);
    setCropProtectionEvidence(null);
    try {
      const images = await encodePhotos(photos);
      const response = await apiFetch("/api/camera-ai/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmId,
          farmName,
          language: lang,
          question: question.trim(),
          cropType: cropType.trim(),
          cropStage,
          images,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.subject) {
        setPreviewFailed(false);
        setSubject(payload.subject);
        return;
      }
      if (!response.ok || !payload.diagnosis) {
        throw new Error(typeof payload.error === "string" ? payload.error : copy.analyzeError);
      }
      setDiagnosis(payload.diagnosis as Diagnosis);
      const detectedCrop = payload.cropIdentification && typeof payload.cropIdentification === "object"
        ? payload.cropIdentification as CropIdentification
        : null;
      setCropIdentification(detectedCrop);
      if (detectedCrop?.source === "image" && detectedCrop.confidence === "high" && detectedCrop.cropName) {
        setCropType(detectedCrop.cropName);
      }
      setCropProtectionEvidence(payload.cropProtectionEvidence && typeof payload.cropProtectionEvidence === "object"
        ? payload.cropProtectionEvidence as CropProtectionEvidence
        : null);
      setHistorySaved(payload.savedToHistory === true);
      if (payload.scan && typeof payload.scan.id === "string") {
        setHistory((previous) => [payload.scan as SavedCameraScan, ...previous.filter((item) => item.id !== payload.scan.id)].slice(0, 5));
      }
      setMode("result");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.analyzeError);
    } finally {
      setAnalyzing(false);
    }
  };

  const openHistory = async () => {
    setHistoryError("");
    setMode("history");
    setHistoryLoading(true);
    try {
      const response = await apiFetch("/api/camera-ai/history?farmId=" + encodeURIComponent(farmId));
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(payload.items)) {
        throw new Error(typeof payload.error === "string" ? payload.error : copy.historyError);
      }
      setHistory(payload.items as SavedCameraScan[]);
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : copy.historyError);
    } finally {
      setHistoryLoading(false);
    }
  };

  const openSavedReport = (scan: SavedCameraScan) => {
    setDiagnosis(scan.diagnosis);
    setCropIdentification(scan.cropIdentification ?? null);
    setCropProtectionEvidence(scan.cropProtectionEvidence ?? null);
    setCropType(scan.cropType);
    setCropStage(scan.cropStage);
    setHistorySaved(true);
    setHistoryError("");
    setMode("result");
  };

  const severityLabel = diagnosis ? copy[diagnosis.severity] ?? copy.uncertain : "";
  const latestPhoto = photos.length ? photos[photos.length - 1] : null;

  return (
    <div className="min-h-screen bg-[#06121b] text-white flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <header className="relative z-10 flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <button onClick={onBack} className="rounded-full border border-white/15 p-2 text-white/80 hover:bg-white/10" aria-label={copy.back}>
          <ArrowLeft size={19} />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-300">
          <Camera size={21} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">SENSOTECH</p>
          <h1 className="truncate text-lg font-black">{copy.title}</h1>
        </div>
        <span className="hidden rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-semibold text-emerald-200 sm:inline-flex">
          {copy.subtitle}
        </span>
        {mode !== "history" && (
          <button
            onClick={() => void openHistory()}
            className="sens-secondary-button sens-secondary-button--compact sens-icon-button inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-white/80 transition hover:bg-white/10"
            aria-label={copy.history}
            title={copy.history}
          >
            <HistoryIcon size={16} />
            <span className="hidden sm:inline">{copy.history}</span>
          </button>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-6 pt-4 sm:px-5">
        {mode === "camera" && <p className="px-4 pt-2 text-xs text-white/70">{copy.auto}</p>}
        {mode === "camera" && (
          <>
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-sm font-semibold text-white">{farmName}</p>
                <p className="text-xs text-white/45">{copy.pointCamera}</p>
              </div>
              <span className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" />
                {cameraLoading ? copy.cameraStarting : cameraError ? copy.cameraUnavailableLabel : copy.cameraReady}
              </span>
            </div>

            <div className="relative min-h-[58vh] flex-1 overflow-hidden rounded-[30px] border border-white/10 bg-[#02080d] shadow-2xl">
              {cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
                  <CameraOff size={42} className="mb-4 text-white/35" />
                  <p className="max-w-sm text-sm leading-6 text-white/70">{cameraError}</p>
                  <button onClick={() => fileInputRef.current?.click()} className="sens-secondary-button inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold">
                    <Images size={18} /> {copy.openGallery}
                  </button>
                </div>
              ) : (
                <video ref={videoRef} autoPlay muted playsInline className="absolute inset-0 h-full w-full object-cover" />
              )}
              {!cameraError && (
                <>
                  <div className="pointer-events-none absolute inset-4 rounded-[22px] border border-white/15">
                    <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-xl border-l-2 border-t-2 border-emerald-300" />
                    <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-xl border-r-2 border-t-2 border-emerald-300" />
                    <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-emerald-300" />
                    <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-xl border-b-2 border-r-2 border-emerald-300" />
                  </div>
                  <div className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full border border-white/15 bg-black/35 px-4 py-2 text-[11px] text-white/85 backdrop-blur-md">
                    {copy.pointCamera}
                  </div>
                </>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-5 pb-6 pt-16">
                <div className="flex items-end justify-between">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="sens-icon-button relative flex h-[66px] w-[66px] items-center justify-center overflow-hidden rounded-full border-2 border-white/75 bg-white/10 shadow-lg backdrop-blur"
                    aria-label={copy.openGallery}
                  >
                    {latestPhoto ? (
                      <img src={latestPhoto.previewUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Images size={25} className="text-white" />
                    )}
                    {photos.length > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-400 px-1 text-[10px] font-black text-slate-950">
                        {photos.length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => void capturePhoto()}
                    disabled={cameraLoading || Boolean(cameraError) || photos.length >= MAX_PHOTOS}
                    aria-busy={cameraLoading}
                    className="sens-icon-button flex h-[78px] w-[78px] items-center justify-center rounded-full border-[5px] border-white/90 bg-white/15 shadow-[0_0_35px_rgba(52,211,153,.25)] transition active:scale-95 disabled:opacity-40"
                    aria-label={copy.capture}
                  >
                    <span className="h-[58px] w-[58px] rounded-full bg-white shadow-inner" />
                  </button>

                  <button
                    onClick={() => setFacingMode((current) => current === "environment" ? "user" : "environment")}
                    disabled={Boolean(cameraError)}
                    className="sens-icon-button flex h-[54px] w-[54px] items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur disabled:opacity-30"
                    aria-label={copy.switchCamera}
                  >
                    <FlipHorizontal size={22} />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-white/65">
                  <span>{copy.openGallery}</span>
                  <span>{copy.capture}</span>
                  <span>{copy.switchCamera}</span>
                </div>
              </div>
            </div>

            {photos.length > 0 && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-300/15 bg-emerald-300/5 px-4 py-3">
                <p className="text-sm text-emerald-100">{photos.length} {copy.selected}</p>
                <button onClick={() => setMode("review")} className="sens-secondary-button sens-secondary-button--compact rounded-full px-4 py-2 text-xs font-bold">
                  {copy.reviewTitle}
                </button>
              </div>
            )}
          </>
        )}

        {mode === "history" && (
          <section className="flex flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">{farmName}</p>
                <h2 className="text-xl font-black">{copy.historyTitle}</h2>
                <p className="mt-1 text-sm text-white/50">{copy.historyHint}</p>
              </div>
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-100">{history.length}</span>
            </div>
            <button
              onClick={() => setMode("camera")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white/85"
            >
              <Camera size={17} /> {copy.backToCamera}
            </button>
            {historyLoading ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-white/55">
                <Loader2 size={26} className="animate-spin text-emerald-300" />
                {copy.analyzing}
              </div>
            ) : historyError ? (
              <div className="rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-100">{historyError}</div>
            ) : history.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.025] px-6 py-12 text-center">
                <HistoryIcon size={34} className="mb-3 text-white/35" />
                <p className="max-w-sm text-sm leading-6 text-white/60">{copy.historyEmpty}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((scan) => (
                  <button
                    key={scan.id}
                    onClick={() => openSavedReport(scan)}
                    className="w-full rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition hover:border-emerald-300/30 hover:bg-emerald-300/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{scan.cropType || copy.unknownCrop}</p>
                        <p className="mt-1 text-[11px] text-white/40">
                          {new Date(scan.generatedAt).toLocaleString(lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN")}
                          {" · "}{scan.imageCount} {copy.selected}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold text-emerald-100">
                        {copy[scan.diagnosis.severity] ?? copy.uncertain}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-emerald-200/75">{scan.cropType || scan.cropIdentification?.cropName || copy.unknownCrop}</p>
                    <p className="mt-3 line-clamp-2 text-sm leading-5 text-white/70">{scan.diagnosis.summary}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-200">
                      {copy.viewReport} <span aria-hidden="true">→</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {mode === "review" && (
          <section className="flex flex-1 flex-col gap-4">
            <div>
              <h2 className="text-xl font-black">{copy.reviewTitle}</h2>
              <p className="mt-1 text-sm text-white/50">{copy.reviewHint}</p>
            </div>

            <div className="sens-camera-photo-grid grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                  <img src={photo.previewUrl} alt={"Selected photo " + (index + 1)} className="h-full w-full object-cover" />
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 text-[10px] text-white">{index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    className="sens-adaptive-touch-target sens-destructive-icon absolute right-2 top-2 h-8 w-8"
                    aria-label={copy.remove}
                    title={copy.remove}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <button onClick={() => fileInputRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-300/35 bg-emerald-300/5 text-emerald-200">
                  <Plus size={27} />
                  <span className="text-xs font-semibold">{copy.addPhotos}</span>
                </button>
              )}
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <label className="grid gap-2 text-sm font-semibold">
                {copy.question}
                <textarea rows={2} maxLength={500} value={question} placeholder={copy.example}
                  onChange={(event) => setQuestion(event.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0a1c28] p-3 text-base font-normal text-white focus:border-emerald-300" />
              </label>
              <div aria-live="polite">
                {detecting && <p className="text-sm text-emerald-200">{copy.analyzing}</p>}
                {previewFailed && <p className="text-sm text-amber-200">{copy.retryPhoto}</p>}
                {subject && (
                  <article className="space-y-2 rounded-xl bg-emerald-300/10 p-3">
                    <h3 className="font-bold text-emerald-200">{subject.title}</h3>
                    <p className="text-sm leading-6">{subject.answer}</p>
                    {subject.kind !== "crop" && subject.steps.length > 0 && (
                      <InfoList title={copy.nextSteps} items={subject.steps.slice(0, 3)} />
                    )}
                  </article>
                )}
              </div>
              <label className="grid gap-2 text-xs font-semibold text-white/65">
                {copy.cropOptional}
                <input value={cropType} onChange={(event) => setCropType(event.target.value)} maxLength={100} placeholder={copy.cropPlaceholder} className="h-11 rounded-xl border border-white/10 bg-[#0a1c28] px-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-emerald-300/50" />
              </label>
              <label className="grid gap-2 text-xs font-semibold text-white/65">
                {copy.stageOptional}
                <select value={cropStage} onChange={(event) => setCropStage(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-[#0a1c28] px-3 text-sm text-white outline-none focus:border-emerald-300/50">
                  <option value="">{copy.stageUnknown}</option>
                  <option value="seedling">{copy.stageSeedling}</option>
                  <option value="vegetative">{copy.stageVegetative}</option>
                  <option value="flowering">{copy.stageFlowering}</option>
                  <option value="fruiting">{copy.stageFruiting}</option>
                  <option value="near-harvest">{copy.stageHarvest}</option>
                </select>
              </label>
            </div>

            <div className="mt-auto grid gap-3 sm:grid-cols-2">
              <button onClick={() => setMode("camera")} className="sens-secondary-button flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold">
                <Camera size={18} /> {copy.useCamera}
              </button>
              <button onClick={() => void runAnalysis()} disabled={!photos.length || analyzing || detecting} className="sens-primary-button flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-lime-300 px-4 text-sm font-black text-slate-950 shadow-lg shadow-emerald-900/30 disabled:opacity-50">
                {analyzing ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {analyzing || detecting ? copy.analyzing : question.trim() ? copy.askAgain : copy.analyze}
              </button>
            </div>
          </section>
        )}

        {mode === "result" && diagnosis && (
          <section className="flex flex-1 flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">SENSOTECH AI</p>
                <h2 className="text-xl font-black">{copy.resultTitle}</h2>
              </div>
              <button onClick={() => { setDiagnosis(null); setMode("review"); }} className="sens-secondary-button sens-secondary-button--compact rounded-full px-3 py-2 text-xs font-semibold">
                {copy.newScan}
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.07] p-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">{copy.severity}</span>
                <span className="rounded-full border border-emerald-200/25 bg-black/20 px-3 py-1 text-xs font-bold text-emerald-100">{severityLabel}</span>
              </div>
              <p className="text-sm leading-6 text-white/90">{diagnosis.summary || copy.noClearIssue}</p>
            </div>

            {diagnosis.nextSteps.length > 0 && <InfoList title={copy.nextSteps} items={diagnosis.nextSteps.slice(0, 3)} />}

            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-200" />
                <p className="text-xs leading-5 text-amber-100/85">{copy.disclaimer}</p>
              </div>
            </div>
            <details className="group rounded-2xl border border-white/10 bg-white/[0.035]">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
                {copy.fullReport}
                <ChevronDown size={18} aria-hidden="true" className="shrink-0 group-open:rotate-180" />
              </summary>
              <div className="space-y-4 px-4 pb-4">
                {diagnosis.cropAssessment && <p className="text-sm leading-6 text-white/75">{diagnosis.cropAssessment}</p>}
                {cropIdentification && <CropIdentificationPanel identification={cropIdentification} copy={copy} />}

                {diagnosis.possibleIssues.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-black">{copy.possibleCauses}</h3>
                    {diagnosis.possibleIssues.map((issue, index) => (
                      <article key={issue.name + index} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-bold text-white">{issue.name}</h4>
                          <span className="rounded-full bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold text-amber-200">{copy[issue.likelihood]}</span>
                        </div>
                        <p className="mt-2 text-xs text-white/45">{copy.confidence}: {copy[issue.confidence]}</p>
                        {issue.visibleSigns && <p className="mt-3 text-sm leading-5 text-white/75"><strong className="text-white">{copy.visibleSigns}: </strong>{issue.visibleSigns}</p>}
                        {issue.whatToCheck && <p className="mt-2 text-sm leading-5 text-white/75"><strong className="text-white">{copy.checkFor}: </strong>{issue.whatToCheck}</p>}
                      </article>
                    ))}
                  </div>
                )}

                {cropProtectionEvidence && <CropProtectionPanel evidence={cropProtectionEvidence} copy={copy} />}
                {diagnosis.nextSteps.length > 3 && <InfoList title={copy.moreSteps} items={diagnosis.nextSteps.slice(3)} />}
                {diagnosis.treatmentGuidance.length > 0 && <InfoList title={copy.treatment} items={diagnosis.treatmentGuidance} />}
                {diagnosis.prevention.length > 0 && <InfoList title={copy.prevention} items={diagnosis.prevention} />}
                {diagnosis.needMorePhotos && diagnosis.photoTips.length > 0 && <InfoList title={copy.photoTips} items={diagnosis.photoTips} />}
              </div>
            </details>

            {historySaved !== null && (
              <div className={historySaved
                ? "rounded-xl border border-emerald-300/20 bg-emerald-300/[0.06] px-4 py-3 text-xs leading-5 text-emerald-100"
                : "rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-xs leading-5 text-amber-100"
              }>
                {historySaved ? copy.savedToHistory : copy.historySaveFailed}
              </div>
            )}

            <button onClick={() => { setDiagnosis(null); clearPhotos(); setCropType(""); setCropStage(""); setError(""); setMode("camera"); }} className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-4 text-sm font-black text-slate-950">
              <RefreshCw size={17} /> {copy.newScan}
            </button>
          </section>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-100">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {analyzing && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02080d]/85 px-7 backdrop-blur-md">
            <div className="flex w-full max-w-xs flex-col items-center rounded-3xl border border-emerald-300/20 bg-[#0a1c28] p-7 text-center shadow-2xl">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-300/10 text-emerald-300">
                <Loader2 size={34} className="animate-spin" />
              </div>
              <h3 className="font-black">{copy.analyzing}</h3>
              <p className="mt-2 text-sm leading-5 text-white/55">{copy.analyzingHint}</p>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-2 px-2 text-center text-[10px] leading-4 text-white/35">
          <ShieldCheck size={14} className="shrink-0" />
          <span>{copy.privacy}</span>
        </div>
      </main>
    </div>
  );
}

function CropIdentificationPanel({ identification, copy }: { identification: CropIdentification; copy: Record<string, string> }) {
  const confirmed = identification.source === "farmer" ||
    (identification.source === "image" && identification.confidence === "high");
  const label = identification.source === "farmer"
    ? copy.farmerProvided
    : identification.confidence === "high"
      ? copy.highConfidence
      : identification.confidence === "medium"
        ? copy.tentative
        : copy.notIdentified;

  return (
    <section className={"rounded-2xl border p-4 " + (confirmed
      ? "border-emerald-300/20 bg-emerald-300/[0.055]"
      : "border-amber-300/20 bg-amber-300/[0.045]")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-white">{copy.cropIdentification}</h3>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/75">
          {identification.source === "farmer" ? copy.farmerProvided : copy.aiDetected}
        </span>
      </div>
      <p className="mt-2 text-base font-bold text-white">{identification.cropName || copy.notIdentified}</p>
      <p className={"mt-1 text-xs " + (confirmed ? "text-emerald-200" : "text-amber-200")}>{label}</p>
      {identification.scientificName && (
        <p className="mt-2 text-xs text-white/55">{copy.scientificName}: <i>{identification.scientificName}</i></p>
      )}
      {identification.visibleEvidence && (
        <p className="mt-2 text-xs leading-5 text-white/70">{copy.visibleEvidenceLabel}: {identification.visibleEvidence}</p>
      )}
      {identification.alternatives.length > 0 && (
        <p className="mt-2 text-xs leading-5 text-white/60">{copy.alternatives}: {identification.alternatives.join(", ")}</p>
      )}
    </section>
  );
}

function CropProtectionPanel({ evidence, copy }: { evidence: CropProtectionEvidence; copy: Record<string, string> }) {
  const ipmLabel = (matchType: CropProtectionEvidence["ipmReferences"][number]["matchType"]) =>
    matchType === "local-validation"
      ? copy.localValidation
      : matchType === "regional-reference"
        ? copy.regionalReference
        : copy.generalGuide;

  return (
    <section className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.045] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-black">{copy.officialEvidence}</h3>
        <span className="text-[10px] text-white/45">{copy.checkedAt}: {new Date(evidence.checkedAt).toLocaleString()}</span>
      </div>

      <div className="mt-3 rounded-xl border border-white/10 bg-black/15 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-white">CROPSAP · {evidence.cropsap.district ?? "District not matched"}</p>
          <a href={evidence.cropsap.sourceUrl} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-cyan-200 underline underline-offset-2">{copy.openSource}</a>
        </div>
        {evidence.cropsap.advisories.length > 0 ? (
          <div className="mt-2 space-y-2">
            {evidence.cropsap.advisories.map((item, index) => (
              <div key={item.advisoryDate + item.village + item.pest + index} className="rounded-lg bg-white/[0.045] p-2.5">
                <p className="text-sm font-semibold text-white">{item.pest} · {item.incidenceStatus}</p>
                <p className="mt-1 text-xs text-white/65">{item.crop} · {item.advisoryDate} · {item.village}, {item.taluka}</p>
                <p className="mt-1 text-[11px] leading-4 text-amber-100/80">{copy.villageObservation}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs leading-5 text-white/60">{copy.noCurrentAdvisory} {evidence.cropsap.notice}</p>
        )}
      </div>

      {evidence.universityReferences.length > 0 && (
        <div className="mt-3">
          <h4 className="mb-2 text-sm font-bold text-white">{copy.universitySources}</h4>
          <div className="space-y-2">
            {evidence.universityReferences.map((item) => (
              <article key={item.id} className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
                <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-cyan-200 underline underline-offset-2">{item.title}</a>
                <p className="mt-1 text-xs leading-5 text-white/65">{item.scope}</p>
                <p className="mt-1 text-xs leading-5 text-white/75">{item.cropMatch}</p>
              </article>
            ))}
          </div>
        </div>
      )}

      {evidence.ipmReferences.length > 0 && (
        <div className="mt-3">
          <h4 className="mb-2 text-sm font-bold text-white">{copy.ipmReferences}</h4>
          <div className="space-y-2">
            {evidence.ipmReferences.map((item) => (
              <article key={item.id} className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-cyan-200 underline underline-offset-2">{item.title}</a>
                  <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-white/65">{ipmLabel(item.matchType)}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-white/60">{item.studyLocation} · {item.studyPeriod}</p>
                <p className="mt-1 text-xs leading-5 text-white/70">{item.applicability}</p>
              </article>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-5 text-white/50">{evidence.notice}</p>
    </section>
  );
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <h3 className="mb-3 text-base font-black">{title}</h3>
      <ul className="space-y-2.5">
        {items.map((item, index) => (
          <li key={index} className="flex gap-2 text-sm leading-5 text-white/75">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
