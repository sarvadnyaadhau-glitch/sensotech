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



function AuthExperience({
  children,
  mode,
}: {
  children: ReactNode;
  mode: "sign-in" | "sign-up";
}) {
  const isSignUp = mode === "sign-up";

  return (
    <main className="sens-auth-page">
      <div className="sens-auth-grid" aria-hidden="true" />
      <div className="sens-auth-glow sens-auth-glow--blue" aria-hidden="true" />
      <div className="sens-auth-glow sens-auth-glow--green" aria-hidden="true" />

      <div className="sens-auth-layout">
        <section className="sens-auth-story">
          <a className="sens-auth-brand" href={basePath || "/"} aria-label="SENSOTECH home">
            <img src={`${basePath}/logo.svg`} alt="" />
            <span>
              <strong>SENSO<span>TECH</span></strong>
              <small>Smart Soil Intelligence</small>
            </span>
          </a>

          <div className="sens-auth-copy">
            <div className="sens-auth-kicker">
              <span className="sens-auth-live-dot" />
              AI-POWERED AGRICULTURE PLATFORM
            </div>
            <h1>
              Smarter Farming
              <br />
              with <span>AI Power.</span>
            </h1>
            <p className="sens-auth-lead">
              Analyze. Recommend. Grow.
              <br />
              Turn soil data into better decisions for every field.
            </p>

            <div className="sens-auth-features">
              <div><span className="sens-auth-feature-icon">◉</span><span>Soil Intelligence</span></div>
              <div><span className="sens-auth-feature-icon">⌁</span><span>Live Sensor Insights</span></div>
              <div><span className="sens-auth-feature-icon">✧</span><span>AI Recommendations</span></div>
            </div>
          </div>

          <div className="sens-auth-visual" aria-hidden="true">
            <div className="sens-auth-globe">
              <div className="sens-auth-globe-grid" />
              <span className="sens-auth-globe-shine" />
            </div>
            <div className="sens-auth-orbit sens-auth-orbit--one" />
            <div className="sens-auth-orbit sens-auth-orbit--two" />
            <div className="sens-auth-orbit sens-auth-orbit--three" />
            <div className="sens-auth-satellite">
              <span className="sens-auth-solar sens-auth-solar--left" />
              <span className="sens-auth-satellite-core" />
              <span className="sens-auth-solar sens-auth-solar--right" />
              <i />
            </div>
            <div className="sens-auth-soil-core">
              <span className="sens-auth-core-ring" />
              <svg viewBox="0 0 220 190" role="presentation">
                <defs>
                  <linearGradient id="sens-leaf-gradient" x1="0" x2="1" y1="1" y2="0">
                    <stop offset="0" stopColor="#16b96b" />
                    <stop offset="1" stopColor="#b6ff83" />
                  </linearGradient>
                  <radialGradient id="sens-soil-gradient">
                    <stop offset="0" stopColor="#9a8051" />
                    <stop offset="1" stopColor="#27394a" />
                  </radialGradient>
                </defs>
                <ellipse cx="110" cy="145" rx="82" ry="19" fill="url(#sens-soil-gradient)" stroke="#6ce9c1" strokeOpacity=".55" />
                <path d="M110 139 C108 108 108 72 110 36" fill="none" stroke="#8af2bd" strokeWidth="5" strokeLinecap="round" />
                <path d="M108 86 C73 85 55 64 58 37 C91 39 109 56 108 86Z" fill="url(#sens-leaf-gradient)" />
                <path d="M112 67 C116 35 140 18 168 22 C163 54 143 72 112 67Z" fill="url(#sens-leaf-gradient)" />
                <path d="M108 86 C89 65 78 51 66 42 M113 65 C129 49 144 36 158 28" stroke="#d5ffe0" strokeOpacity=".65" strokeWidth="2" fill="none" />
                <path d="M110 140 C96 151 91 159 88 169 M110 140 C124 151 130 159 134 169" stroke="#f4d6a1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            <div className="sens-auth-data-tag sens-auth-data-tag--left">
              <span>NPK</span><strong>SOIL DATA</strong>
            </div>
            <div className="sens-auth-data-tag sens-auth-data-tag--right">
              <span>✧</span><strong>AI INSIGHTS</strong>
            </div>
            <div className="sens-auth-data-tag sens-auth-data-tag--bottom">
              <span className="sens-auth-pulse" /> CONNECTED INTELLIGENCE
            </div>
          </div>

          <div className="sens-auth-story-footer">
            <span className="sens-auth-shield">✓</span>
            <span>Built for Indian agriculture</span>
            <i />
            <span>Smart Soil. Smarter Decisions.</span>
          </div>
        </section>

        <section className="sens-auth-panel-wrap">
          <div className="sens-auth-panel">
            <div className="sens-auth-panel-brand">
              <img src={`${basePath}/logo.svg`} alt="" />
              <span>SENSO<span>TECH</span></span>
            </div>
            <div className="sens-auth-panel-intro">
              <div className="sens-auth-panel-mark">✦</div>
              <p className="sens-auth-welcome">{isSignUp ? "Join the future of farming" : "Welcome Back!"}</p>
              <p className="sens-auth-panel-subtitle">
                {isSignUp ? "Create your account and grow smarter." : "Sign in to continue your farming journey."}
              </p>
            </div>
            <div className="sens-auth-clerk-form">{children}</div>
            <div className="sens-auth-panel-footer">
              <span className="sens-auth-lock">⌑</span>
              <span>Secure authentication</span>
              <i />
              <span>Powered by Clerk</span>
            </div>
          </div>
        </section>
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
    <AuthExperience mode="sign-in">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={clerkAppearance}
      />
    </AuthExperience>
  );
}

function SignUpPage() {
  return (
    <AuthExperience mode="sign-up">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={clerkAppearance}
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
        onBack={() => {
          setActiveSidebarDestination("home");
          setStep("home");
        }}
      />
    );
  }

  if (step === "dashboard") {
    return withSidebar(
      <FarmDashboard
        farmId={activeFarm || defaultFarmId}
        profile={profile}
        onBack={() => {
          setActiveSidebarDestination("home");
          setStep("home");
        }}
        onAIAdvisor={() => {
          setActiveSidebarDestination("ai");
          setStep("ai");
        }}
        onVoiceAI={() => {
          setActiveSidebarDestination("voice");
          setStep("voiceai");
        }}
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
        onBack={() => {
          setActiveSidebarDestination("home");
          setStep("home");
        }}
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
        onBack={() => {
          setActiveSidebarDestination("home");
          setStep("home");
        }}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "ai") {
    return withSidebar(
      <AIAdvisor
        farmId={activeFarm || defaultFarmId}
        onBack={() => {
          setActiveSidebarDestination("farms");
          setStep("dashboard");
        }}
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
      onBack={() => {
        setActiveSidebarDestination("farms");
        setStep("dashboard");
      }}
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