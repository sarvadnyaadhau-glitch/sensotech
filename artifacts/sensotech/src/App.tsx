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
import { type SidebarDestination } from "@/components/AppSidebar";
import { type Language } from "@/lib/translations";
import { setApiAuthTokenGetter } from "@/lib/api-url";
import { setAuthTokenGetter } from "@workspace/api-client-react";

type Step = "language" | "profile" | "home" | "dashboard" | "ai" | "voiceai" | "satellite" | "camera" | "marketPrices";
type NavTab = "home" | "chat" | "news";

interface Profile {
  name: string;
  mobile: string;
  address: string;
}

interface StoredProfile {
  name: string;
  mobile: string;
  address: string;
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
    colorPrimary: "#4cc38a",
    colorForeground: "#ededed",
    colorMutedForeground: "#a1a1a6",
    colorDanger: "#e5484d",
    colorBackground: "#19191b",
    colorInput: "#141415",
    colorInputForeground: "#ededed",
    colorNeutral: "#a1a1a6",
    fontFamily: "Inter, 'Noto Sans Devanagari', sans-serif",
    borderRadius: "0.625rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "!w-full !max-w-[420px] !bg-transparent !border-0 !shadow-none !rounded-none",
    card: "!bg-transparent !border-0 !shadow-none !p-0",
    footer: "!bg-transparent !border-0 !shadow-none",
    header: "hidden",
    logoBox: "hidden",
    socialButtons: "gap-3",
    socialButtonsBlockButton: "!min-h-11 !rounded-[10px] !border !border-[rgba(237,237,237,0.08)] !bg-[#232325] hover:!bg-[#2a2a2d] !text-[#ededed] !shadow-none",
    socialButtonsBlockButtonText: "!text-[#ededed] !font-medium",
    dividerLine: "!bg-[rgba(237,237,237,0.08)]",
    dividerText: "!text-[#85858b]",
    formFieldLabel: "!text-[#ededed] !text-sm !font-medium",
    formFieldInput: "!min-h-11 !rounded-[10px] !bg-[#141415] !border !border-[rgba(237,237,237,0.08)] !text-[#ededed] placeholder:!text-[#85858b] focus:!border-[#4cc38a] focus:!ring-0",
    formFieldInputShowPasswordButton: "!text-[#a1a1a6] hover:!text-[#ededed]",
    formButtonPrimary: "!min-h-11 !rounded-[10px] !bg-[#4cc38a] !text-[#0f0f10] !font-medium !shadow-none hover:!bg-[#5ccf98]",
    footerAction: "!mt-5",
    footerActionText: "!text-[#a1a1a6]",
    footerActionLink: "!text-[#4cc38a] hover:!text-[#5ccf98] !font-medium",
    identityPreviewText: "!text-[#ededed]",
    identityPreviewEditButton: "!text-[#4cc38a]",
    formFieldSuccessText: "!text-[#4cc38a]",
    alertText: "!text-[#e5484d]",
    otpCodeFieldInput: "!bg-[#141415] !border-[rgba(237,237,237,0.08)] !text-[#ededed]",
    backLink: "!text-[#4cc38a] hover:!text-[#5ccf98]",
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
      <div className="sens-auth-layout">
        <section className="sens-auth-story">
          <a className="sens-auth-brand" href={basePath || "/"} aria-label="SENSOTECH home">
            <img src={`${basePath}/logo.svg`} alt="" />
            <strong>SENSOTECH</strong>
          </a>

          <div className="sens-auth-copy">
            <h1>Soil readings, weather and advice for every field you farm</h1>
            <p className="sens-auth-lead">
              Connect soil sensors to monitor moisture, temperature and nutrients. Get crop guidance in your preferred language.
            </p>
          </div>
        </section>

        <section className="sens-auth-panel-wrap">
          <div className="sens-auth-panel">
            <div className="sens-auth-panel-brand">
              <img src={`${basePath}/logo.svg`} alt="" />
              <span>SENSOTECH</span>
            </div>
            <div className="sens-auth-panel-intro">
              <h2 className="sens-auth-welcome">{isSignUp ? "Create your account" : "Sign in"}</h2>
              <p className="sens-auth-panel-subtitle">
                {isSignUp ? "Set up SENSOTECH for your farm" : "Continue to your farms"}
              </p>
            </div>
            <div className="sens-auth-clerk-form">{children}</div>
            <div className="sens-auth-panel-footer">
              <span>Secured by Clerk</span>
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
  };
  const [step, setStep] = useState<Step>(storedProfile ? "home" : "language");
  const [lang, setLang] = useState<Language>("en");
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const isAdmin =
    user?.emailAddresses.some((address) => {
      const email = address.emailAddress.trim().toLowerCase();
      return OWNER_EMAILS.has(email) && address.verification?.status === "verified";
    }) ?? false;
  const defaultFarmId = isAdmin ? "mauli" : "mauli-training";
  const [activeFarm, setActiveFarm] = useState<string>("");
  const [activeNav, setActiveNav] = useState<NavTab>("home");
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

  const handleMenuNavigate = (destination: SidebarDestination) => {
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
    return (
      <HomeScreen
        profile={profile}
        onFarmClick={(farmId) => {
          setActiveFarm(farmId);
          setStep("dashboard");
        }}
        onNav={(tab) => setActiveNav(tab)}
        activeNav={activeNav}
        lang={lang}
        onLogout={handleLogout}
        isAdmin={isAdmin}
        currentFarmName={currentFarmName}
        profileModalRequest={profileModalRequest}
        onProfileModalHandled={() => setProfileModalRequest(false)}
        onMenuNavigate={handleMenuNavigate}
        onOpenCamera={() => setStep("camera")}
      />
    );
  }

  if (step === "camera") {
    return (
      <CameraAI
        farmId={activeFarm || defaultFarmId}
        farmName={currentFarmName}
        lang={lang}
        onBack={() => setStep("home")}
      />
    );
  }

  if (step === "dashboard") {
    return (
      <FarmDashboard
        farmId={activeFarm || defaultFarmId}
        profile={profile}
        onBack={() => setStep("home")}
        onAIAdvisor={() => setStep("ai")}
        onVoiceAI={() => setStep("voiceai")}
        lang={lang}
        currentFarmName={currentFarmName}
        allowLegacyMauliFeed={isAdmin}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "satellite") {
    return (
      <SatelliteView
        currentFarmName={currentFarmName}
        farmId={activeFarm || defaultFarmId}
        lang={lang}
        onBack={() => setStep("home")}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "marketPrices") {
    return (
      <MarketPrices
        lang={lang}
        currentFarmName={currentFarmName}
        onBack={() => setStep("home")}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  if (step === "ai") {
    return (
      <AIAdvisor
        farmId={activeFarm || defaultFarmId}
        onBack={() => setStep("dashboard")}
        lang={lang}
        currentFarmName={currentFarmName}
        allowLegacyMauliFeed={isAdmin}
        farmLocation={AKOLA_WEATHER_LOCATION}
        onMenuNavigate={handleMenuNavigate}
      />
    );
  }

  return (
    <VoiceAI
      farmId={activeFarm || defaultFarmId}
      onBack={() => setStep("dashboard")}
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