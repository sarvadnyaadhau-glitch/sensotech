import { useEffect, useState } from "react";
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
  useLocation,
} from "wouter";
import Login from "@/pages/Login";
import LanguageSelect from "@/pages/LanguageSelect";
import ProfileSetup from "@/pages/ProfileSetup";
import HomeScreen from "@/pages/HomeScreen";
import FarmDashboard from "@/pages/FarmDashboard";
import AIAdvisor from "@/pages/AIAdvisor";
import VoiceAI from "@/pages/VoiceAI";
import SatelliteView from "@/pages/SatelliteView";
import { type SidebarDestination } from "@/components/AppSidebar";
import { type Language } from "@/lib/translations";
import { setApiAuthTokenGetter } from "@/lib/api-url";
import { setAuthTokenGetter } from "@workspace/api-client-react";

type Step = "language" | "profile" | "home" | "dashboard" | "ai" | "voiceai" | "satellite";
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
    colorPrimary: "#16a34a",
    colorForeground: "#f0fdf4",
    colorMutedForeground: "#bbf7d0",
    colorDanger: "#fca5a5",
    colorBackground: "#051405",
    colorInput: "#0a200d",
    colorInputForeground: "#f0fdf4",
    colorNeutral: "#166534",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    cardBox:
      "bg-[#051405] border border-green-900/60 rounded-2xl w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent",
    footer: "!shadow-none !border-0 !bg-transparent",
    headerTitle: "text-green-50",
    headerSubtitle: "text-green-200/70",
    socialButtonsBlockButtonText: "text-green-50",
    formFieldLabel: "text-green-100",
    footerActionLink: "text-green-300 hover:text-green-200",
    footerActionText: "text-green-200/70",
    dividerText: "text-green-200/60",
    formButtonPrimary: "bg-green-700 hover:bg-green-600",
    formFieldInput: "bg-green-950/60 border-green-800 text-green-50",
    socialButtonsBlockButton: "border-green-800 bg-green-950/40 hover:bg-green-900/50",
    formFieldSuccessText: "text-green-300",
    alertText: "text-red-200",
  },
};

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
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
    <div className="min-h-screen flex items-center justify-center bg-[#020a02] px-4 py-8">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={clerkAppearance}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020a02] px-4 py-8">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={basePath || "/"}
        appearance={clerkAppearance}
      />
    </div>
  );
}

function PublicHome() {
  const [, setLocation] = useLocation();

  return (
    <Login
      lang="en"
      onOpenSignIn={() => setLocation("/sign-in")}
      onOpenSignUp={() => setLocation("/sign-up")}
    />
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
  return isSignedIn ? <AuthenticatedApp /> : <PublicHome />;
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
        <ClerkApiAuthBridge />
        <ClerkRoutes />
      </ClerkProvider>
    </WouterRouter>
  );
}