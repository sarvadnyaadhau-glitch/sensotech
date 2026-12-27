import { useEffect, useState, type ReactNode } from "react";
import {
  ClerkProvider,
  SignIn,
  SignUp,
  useAuth,
  useClerk,
  useUser,
} from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import {
  Redirect,
  Route,
  Router as WouterRouter,
  Switch,
} from "wouter";
import LanguageSelect from "@/pages/LanguageSelect";
import ProfileSetup from "@/pages/ProfileSetup";
import HomeScreen from "@/pages/HomeScreen";
import FarmDashboard from "@/pages/FarmDashboard";
import AIAdvisor from "@/pages/AIAdvisor";
import VoiceAI from "@/pages/VoiceAI";
import SatelliteView from "@/pages/SatelliteView";
import CameraAI from "@/pages/CameraAI";
import MarketPrices from "@/pages/MarketPrices";
import { SidebarDestinationProvider, type SidebarDestination } from "@/components/AppSidebar";
import { type Language } from "@/lib/translations";
import { setApiAuthTokenGetter } from "@/lib/api-url";
import { setAuthTokenGetter } from "@workspace/api-client-react";

type Step = "language" | "profile" | "home" | "dashboard" | "ai" | "voiceai" | "satellite" | "camera" | "marketPrices";
type NavTab = "home" | "chat" | "news";

interface Profile {
  name: string;
  mobile: string;
  address: string;
  marketLocation?: string;
  crop?: string;
}

interface StoredProfile {
  name: string;
  mobile: string;
  address: string;
  marketLocation?: string;
  crop?: string;
}

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
// Verified project-owner emails. Keep all owner aliases here so a non-primary
// but verified owner address does not accidentally hide the private farm cards.
const OWNER_EMAILS = new Set([
  "sarvadnyaadhau@gmail.com",
  "vanshalmadhau@gmail.com",
]);
const AKOLA_WEATHER_LOCATION = "Akola, Maharashtra, India";
const WEATHER_LOCATION_STORAGE_KEY = "sensotech-weather-location-v1";
const APP_LANGUAGE_STORAGE_KEY = "sensotech-app-language-v1";

function getSavedAppLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
    return saved === "hi" || saved === "mr" || saved === "en" ? saved : "en";
  } catch {
    return "en";
  }
}

function getSavedWeatherLocation(): string {
  try {
    return window.localStorage.getItem(WEATHER_LOCATION_STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY.");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#49e77b",
    colorForeground: "#effff8",
    colorMutedForeground: "#9bb7c6",
    colorDanger: "#fca5a5",
    colorBackground: "#061521",
    colorInput: "#081d2b",
    colorInputForeground: "#effff8",
    colorNeutral: "#0c3448",
    fontFamily: "Inter, sans-serif",
    borderRadius: "1rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "!w-full !max-w-[420px] !bg-transparent !border-0 !shadow-none !rounded-none",
    card: "!bg-transparent !border-0 !shadow-none !p-0",
    footer: "!bg-transparent !border-0 !shadow-none",
    header: "text-left",
    headerTitle: "!text-white !text-2xl !font-bold !tracking-tight",
    headerSubtitle: "!text-slate-400 !text-sm",
    logoBox: "hidden",
    socialButtons: "gap-3",
    socialButtonsBlockButton: "!min-h-12 !rounded-xl !border !border-white/15 !bg-white/[0.06] hover:!bg-white/[0.11] !text-white !shadow-none",
    socialButtonsBlockButtonText: "!text-white !font-semibold",
    dividerLine: "!bg-white/10",
    dividerText: "!text-slate-500",
    formFieldLabel: "!text-slate-200 !text-sm !font-medium",
    formFieldInput: "!min-h-12 !rounded-xl !bg-[#081d2b] !border !border-cyan-900/70 !text-white placeholder:!text-slate-500 focus:!border-emerald-400/70 focus:!ring-2 focus:!ring-emerald-400/15",
    formFieldInputShowPasswordButton: "!text-slate-400 hover:!text-white",
    formButtonPrimary: "!min-h-12 !rounded-xl !bg-gradient-to-r !from-emerald-400 !to-lime-300 !text-slate-950 !font-bold !shadow-[0_8px_28px_rgba(52,211,153,0.22)] hover:!brightness-110",
    footerAction: "!mt-5",
    footerActionText: "!text-slate-400",
    footerActionLink: "!text-emerald-300 hover:!text-emerald-200 !font-semibold",
    identityPreviewText: "!text-white",
    identityPreviewEditButton: "!text-emerald-300",
    formFieldSuccessText: "!text-emerald-300",
    alertText: "!text-rose-200",
    otpCodeFieldInput: "!bg-[#081d2b] !border-cyan-900/70 !text-white",
    backLink: "!text-emerald-300 hover:!text-emerald-200",
  },
};



const fieldAppearance = {
  ...clerkAppearance,
  variables: {
    colorPrimary: "#116043",
    colorForeground: "#172f25",
    colorMutedForeground: "#52655c",
    colorDanger: "#ad2727",
    colorBackground: "#ffffff",
    colorInput: "#ffffff",
    colorInputForeground: "#172f25",
    colorNeutral: "#243d32",
    fontFamily: "Inter, system-ui, sans-serif",
    borderRadius: "0.55rem",
  },
  elements: {
    rootBox: "w-full min-w-0",
    cardBox: "!w-full !max-w-none !bg-transparent !border-0 !shadow-none",
    card: "!bg-transparent !border-0 !shadow-none !p-0",
    footer: "!bg-transparent !border-0 !shadow-none",
    logoBox: "!hidden",
    header: "!items-start !text-left",
    headerTitle: "!text-[#173b2c] !text-2xl !font-semibold !tracking-tight",
    headerSubtitle: "!text-[#52655c] !text-sm",
    socialButtonsBlockButton: "!min-h-12 !bg-white !border !border-[#bdccc3] !shadow-none hover:!bg-[#f3f7f4]",
    socialButtonsBlockButtonText: "!text-[#172f25] !font-semibold",
    dividerLine: "!bg-[#d9e2dc]",
    dividerText: "!text-[#52655c]",
    formFieldLabel: "!text-[#243d32] !text-sm !font-medium",
    formFieldInput: "!min-h-12 !bg-white !border !border-[#a4b7ac] !text-base !text-[#172f25] placeholder:!text-[#65776e] focus:!border-[#116043] focus:!ring-2 focus:!ring-[#116043]/25",
    formFieldInputShowPasswordButton: "!text-[#52655c]",
    formButtonPrimary: "!min-h-12 !bg-none !bg-[#116043] !text-white !font-semibold !shadow-none hover:!bg-[#09462f]",
    footerActionText: "!text-[#52655c]",
    footerActionLink: "!text-[#116043] !font-semibold hover:underline",
    identityPreviewText: "!text-[#172f25]",
    identityPreviewEditButton: "!text-[#116043]",
    formFieldSuccessText: "!text-[#116043]",
    alertText: "!text-[#ad2727]",
    otpCodeFieldInput: "!bg-white !border-[#a4b7ac] !text-[#172f25]",
    backLink: "!text-[#116043]",
  },
};

function AuthExperience({ children }: { children: ReactNode }) {
  return (
    <main className="sens-auth-page">
      <div className="sens-auth-sheet">
        <div className="sens-auth-masthead">
          <a href={basePath || "/"} aria-label="SENSOTECH home">
            <img src={`${basePath}/logo.svg`} width="34" height="34" alt="" />
            SENSOTECH
          </a>
          <svg viewBox="0 0 480 126" aria-hidden="true" focusable="false">
            <circle cx="383" cy="61" r="32" fill="#f4b555" />
            <path fill="none" stroke="#425f50" strokeWidth="1.6" strokeLinecap="round"
              d="M291 39q6-2 10 4 3-7 9-7m6-11q5-1 8 3 2-5 7-5" />
            <path fill="#b6cbb4" d="M0 80Q63 54 112 75T236 74Q286 53 350 69T480 48V126H0Z" />
            <path fill="#779d78" d="M0 66Q68 80 132 83T303 78T480 69V126H0Z" />
            <path fill="#dfc477" d="M0 82Q233 78 480 103V126H0Z" />
            <path fill="#466f4e" d="M480 77Q321 81 166 126H480Z" />
            <path fill="#aac06b" d="M480 82Q348 90 220 126H253Q362 92 480 82M480 90Q392 98 302 126H340Q409 99 480 90M480 103Q440 108 399 126H442Z" />
            <path fill="#204f3d" d="M0 89Q169 89 317 126H0Z" />
            <path fill="#719255" d="M0 97Q142 99 241 126H199Q124 102 0 97M0 106Q73 109 145 126H98Z" />
            <g fill="#214c39">
              <path d="M369 85l2-22 3 22zm-15 1 1-16 3 16z" />
              <path d="M357 70c-9-1-6-13 1-14 2-12 21-14 24-3 15 4 9 20-4 18-6 4-14 3-21-1Z" />
              <ellipse cx="355" cy="71" rx="9" ry="7" />
            </g>
          </svg>
        </div>
        <div className="sens-auth-form">{children}</div>
      </div>
    </main>
  );
}

function DeviceProfileSync() {
  useEffect(() => {
    const root = document.documentElement;
    const pointerQuery = window.matchMedia("(pointer: coarse)");
    const updateProfile = () => {
      const width = window.innerWidth;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const hasTouch = pointerQuery.matches || (navigator.maxTouchPoints ?? 0) > 0;
      const device = width < 768
        ? "mobile"
        : hasTouch && width <= 1366
          ? "tablet"
          : "desktop";

      root.dataset.device = device;
      root.dataset.input = hasTouch ? "touch" : "pointer";
      const orientation = window.screen.orientation?.type;
      const isLandscape = orientation
        ? orientation.startsWith("landscape")
        : window.innerWidth >= window.innerHeight;
      root.dataset.orientation = isLandscape ? "landscape" : "portrait";
      root.style.setProperty("--sens-viewport-height", `${Math.round(viewportHeight)}px`);
    };

    updateProfile();
    window.addEventListener("resize", updateProfile, { passive: true });
    window.addEventListener("orientationchange", updateProfile, { passive: true });
    window.visualViewport?.addEventListener("resize", updateProfile, { passive: true });
    pointerQuery.addEventListener("change", updateProfile);

    return () => {
      window.removeEventListener("resize", updateProfile);
      window.removeEventListener("orientationchange", updateProfile);
      window.visualViewport?.removeEventListener("resize", updateProfile);
      pointerQuery.removeEventListener("change", updateProfile);
      delete root.dataset.device;
      delete root.dataset.input;
      delete root.dataset.orientation;
      root.style.removeProperty("--sens-viewport-height");
    };
  }, []);

  return null;
}

function ClerkApiAuthBridge() {
  const { getToken } = useAuth();

  useEffect(() => {
    const tokenGetter = () => getToken();
    setApiAuthTokenGetter(tokenGetter);
    setAuthTokenGetter(tokenGetter);

    return () => {
      setApiAuthTokenGetter(null);
      setAuthTokenGetter(null);
    };
  }, [getToken]);

  return null;
}

function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#051405] text-green-200">
      <div className="h-8 w-8 rounded-full border-2 border-green-900 border-t-green-400 animate-spin" />
    </div>
  );
}

function SignInPage() {
  return (
    <AuthExperience>
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={fieldAppearance}
      />
    </AuthExperience>
  );
}

function SignUpPage() {
  return (
    <AuthExperience>
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={fieldAppearance}
      />
    </AuthExperience>
  );
}

function AuthenticatedApp() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const storedProfile = getStoredProfile(user?.unsafeMetadata.sensotechProfile);
  const initialProfile: Profile = {
    name:
      storedProfile?.name ??
      user?.fullName ??
      user?.firstName ??
      user?.primaryEmailAddress?.emailAddress ??
      "",
    mobile: storedProfile?.mobile ?? user?.primaryPhoneNumber?.phoneNumber ?? "",
    address: storedProfile?.address ?? "",
    marketLocation: storedProfile?.marketLocation ?? "",
    crop: storedProfile?.crop ?? "",
  };
  const [step, setStep] = useState<Step>(storedProfile ? "home" : "language");
  const [lang, setLang] = useState<Language>(getSavedAppLanguage);
  const [profile, setProfile] = useState<Profile>(initialProfile);

  useEffect(() => {
    try {
      window.localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // The selected language still applies for the current session.
    }
  }, [lang]);
  const isAdmin =
    user?.emailAddresses.some((address) => {
      const email = address.emailAddress.trim().toLowerCase();
      return OWNER_EMAILS.has(email) && address.verification?.status === "verified";
    }) ?? false;
  const defaultFarmId = isAdmin ? "mauli" : "mauli-training";
  const [activeFarm, setActiveFarm] = useState<string>("");
  const [activeNav, setActiveNav] = useState<NavTab>("home");
  const [activeSidebarDestination, setActiveSidebarDestination] = useState<SidebarDestination>("home");
  const [profileModalRequest, setProfileModalRequest] = useState(false);
  const selectedFarmId = activeFarm || defaultFarmId;
  const currentFarmName =
    selectedFarmId === "sarvadnya"
      ? "Sarvadnya Farm"
      : selectedFarmId === "kranti"
        ? "Kranti Farm"
        : selectedFarmId === "mauli-training"
          ? "Mauli Training Farm"
          : "Mauli Farm";
  const isNight = useNightMode();

  useEffect(() => {
    if (isNight) {
      document.documentElement.classList.add("dark");
      document.body.classList.add("night-mode");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("night-mode");
    }
  }, [isNight]);

  const handleLogout = () => {
    void signOut({ redirectUrl: basePath || "/" });
  };

  const updateFarmerContext = async (
    updates: Partial<Pick<Profile, "marketLocation" | "crop">>,
  ) => {
    if (!user) throw new Error("Your account is still loading. Please try again.");
    const rawProfile = user.unsafeMetadata.sensotechProfile;
    const existingProfile =
      rawProfile && typeof rawProfile === "object" && !Array.isArray(rawProfile)
        ? rawProfile as Record<string, unknown>
        : {};

    await user.updateMetadata({
      unsafeMetadata: {
        sensotechProfile: {
          ...existingProfile,
          ...updates,
        },
      },
    });
    if (typeof updates.marketLocation === "string") {
      try {
        // Market Prices location is the app's active farm location, not a separate market-only default.
        window.localStorage.setItem(WEATHER_LOCATION_STORAGE_KEY, updates.marketLocation.trim());
      } catch {
        // The saved farmer profile remains the fallback when local storage is unavailable.
      }
    }
    setProfile((current) => ({ ...current, ...updates }));
  };

  const handleMenuNavigate = (destination: SidebarDestination) => {
    setActiveSidebarDestination(destination);
    switch (destination) {
      case "home":
      case "farms":
        setActiveNav("home");
        setStep("home");
        break;
      case "satellite":
        setStep("satellite");
        break;
      case "soil":
      case "weather":
        if (!activeFarm) setActiveFarm(defaultFarmId);
        setStep("dashboard");
        break;
      case "ai":
        if (!activeFarm) setActiveFarm(defaultFarmId);
        setStep("ai");
        break;
      case "voice":
        if (!activeFarm) setActiveFarm(defaultFarmId);
        setStep("voiceai");
        break;
      case "market-prices":
        setStep("marketPrices");
        break;
      case "news":
        setActiveNav("news");
        setStep("home");
        break;
      case "profile":
        setActiveNav("home");
        setStep("home");
        setProfileModalRequest(true);
        break;
    }
  };

  const withSidebar = (content: ReactNode) => (
    <SidebarDestinationProvider value={activeSidebarDestination}>
      {content}
    </SidebarDestinationProvider>
  );

  if (step === "language") {
    return (
      <LanguageSelect
        onSelect={(selectedLanguage) => {
          setLang(selectedLanguage);
          setStep("profile");
        }}
      />
    );
  }

  if (step === "profile") {
    return (
      <ProfileSetup
        initialProfile={profile}
        onComplete={(nextProfile) => {
          setProfile(nextProfile);
          setStep("home");
        }}
        lang={lang}
      />
    );
  }

  if (step === "home") {
    return withSidebar(
      <HomeScreen
        profile={profile}
        onFarmClick={(farmId) => {
          setActiveFarm(farmId);
          setActiveSidebarDestination("farms");
          setStep("dashboard");
        }}
        onNav={(tab) => {
          setActiveNav(tab);
          setActiveSidebarDestination(tab === "news" ? "news" : "home");
        }}
        activeNav={activeNav}
        lang={lang}
        onLogout={handleLogout}
        isAdmin={isAdmin}
        currentFarmName={currentFarmName}
        profileModalRequest={profileModalRequest}
        onProfileModalHandled={() => setProfileModalRequest(false)}
        onMenuNavigate={handleMenuNavigate}
        onOpenCamera={() => {
          setActiveSidebarDestination("home");
          setStep("camera");
        }}
      />
    );
  }

  if (step === "camera") {
    return (
      <CameraAI
        farmId={activeFarm || defaultFarmId}
        farmName={currentFarmName}
        lang={lang}
        onBack={() => handleMenuNavigate("home")}
      />
    );
  }

  if (step === "dashboard") {
    return withSidebar(
      <FarmDashboard
        farmId={activeFarm || defaultFarmId}
        profile={profile}
        onBack={() => handleMenuNavigate("home")}
        onAIAdvisor={() => handleMenuNavigate("ai")}
        onVoiceAI={() => handleMenuNavigate("voice")}
        lang={lang}
        currentFarmName={currentFarmName}
        allowLegacyMauliFeed={isAdmin}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "satellite") {
    return withSidebar(
      <SatelliteView
        currentFarmName={currentFarmName}
        farmId={activeFarm || defaultFarmId}
        lang={lang}
        onBack={() => handleMenuNavigate("home")}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "marketPrices") {
    return withSidebar(
      <MarketPrices
        lang={lang}
        currentFarmName={currentFarmName}
        farmId={activeFarm || defaultFarmId}
        allowLegacyMauliFeed={isAdmin}
        farmerLocation={getSavedWeatherLocation() || AKOLA_WEATHER_LOCATION}
        farmerCrop={profile.crop ?? ""}
        onFarmerContextChange={updateFarmerContext}
        onBack={() => handleMenuNavigate("home")}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "ai") {
    return withSidebar(
      <AIAdvisor
        farmId={activeFarm || defaultFarmId}
        onBack={() => handleMenuNavigate("farms")}
        lang={lang}
        currentFarmName={currentFarmName}
        allowLegacyMauliFeed={isAdmin}
        farmLocation={AKOLA_WEATHER_LOCATION}
        farmerCrop={profile.crop ?? ""}
        onCropSelected={(crop) => updateFarmerContext({ crop })}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  return withSidebar(
    <VoiceAI
      farmId={activeFarm || defaultFarmId}
      onBack={() => handleMenuNavigate("farms")}
      currentFarmName={currentFarmName}
      farmLocation={AKOLA_WEATHER_LOCATION}
      allowLegacyMauliFeed={isAdmin}
      onMenuNavigate={handleMenuNavigate}
    />
  );
}

function getStoredProfile(value: unknown): StoredProfile | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;

  if (
    typeof record.name !== "string" ||
    typeof record.mobile !== "string" ||
    typeof record.address !== "string" ||
    record.profileCompleted !== true
  ) {
    return null;
  }

  return {
    name: record.name,
    mobile: record.mobile,
    address: record.address,
    marketLocation: typeof record.marketLocation === "string" ? record.marketLocation : "",
    crop: typeof record.crop === "string" ? record.crop : "",
  };
}

function HomeRoute() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return <AuthLoading />;
  return isSignedIn ? <AuthenticatedApp /> : <Redirect to="/sign-in" />;
}

function ClerkRoutes() {
  return (
    <Switch>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/" component={HomeRoute} />
      <Route>
        <Redirect to="/" />
      </Route>
    </Switch>
  );
}

function useNightMode() {
  const [isNight, setIsNight] = useState(() => {
    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
  });

  useEffect(() => {
    const checkTime = () => {
      const hour = new Date().getHours();
      setIsNight(hour >= 18 || hour < 6);
    };
    const interval = setInterval(checkTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return isNight;
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProvider
        publishableKey={clerkPubKey}
        proxyUrl={clerkProxyUrl}
        appearance={clerkAppearance}
        signInUrl={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        routerPush={(to) => {
          window.history.pushState({}, "", to);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }}
        routerReplace={(to) => {
          window.history.replaceState({}, "", to);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }}
      >
        <DeviceProfileSync />
        <ClerkApiAuthBridge />
        <ClerkRoutes />
      </ClerkProvider>
    </WouterRouter>
  );
}