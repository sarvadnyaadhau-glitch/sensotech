import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  ChevronRight,
  CloudSun,
  Home,
  Menu,
  Mic,
  Newspaper,
  Satellite,
  Sprout,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";

export type SidebarDestination =
  | "home"
  | "farms"
  | "satellite"
  | "soil"
  | "ai"
  | "voice"
  | "news"
  | "market-prices"
  | "weather"
  | "profile";

interface AppSidebarProps {
  currentFarmName?: string;
  onNavigate: (destination: SidebarDestination) => void;
}

const navigationItems = [
  { destination: "home", label: "Home", icon: Home },
  { destination: "farms", label: "My Farms", icon: Sprout },
  { destination: "satellite", label: "Satellite View", icon: Satellite, isNew: true },
  { destination: "soil", label: "Soil Intelligence", icon: Activity },
  { destination: "ai", label: "AI Advisor", icon: Bot },
  { destination: "voice", label: "Voice Assistant", icon: Mic },
  { destination: "news", label: "News & Schemes", icon: Newspaper },
  { destination: "market-prices", label: "Market Prices", icon: TrendingUp },
  { destination: "weather", label: "Weather", icon: CloudSun },
] as const;

export default function AppSidebar({
  currentFarmName = "Mauli Farm",
  onNavigate,
}: AppSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const navigate = (destination: SidebarDestination) => {
    setIsOpen(false);
    onNavigate(destination);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="sens-sidebar-trigger w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center transition-colors hover:bg-white/5"
        style={{
          background: "var(--surface-raised)",
          border: "1px solid var(--hairline)",
        }}
      >
        <Menu size={21} color="#4cc38a" />
      </button>

      <div className={`sens-sidebar-layer${isOpen ? " is-open" : ""}`}>
        {isOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            className="sens-sidebar-backdrop absolute inset-0 bg-black/70"
            onClick={() => setIsOpen(false)}
          />
        )}
        <aside
          aria-label="SENSOTECH navigation"
          className="sens-sidebar-panel relative z-10 flex h-full w-[min(84vw,340px)] flex-col overflow-y-auto"
          style={{
            background: "var(--surface-deep)",
            borderRight: "1px solid var(--hairline)",
          }}
        >
          <div className="flex items-center justify-between px-5 pb-5 pt-6">
            <div className="flex items-center gap-2.5">
              <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="h-8 w-8" />
              <span className="text-lg font-semibold" style={{ color: "var(--text-1)" }}>
                SENSOTECH
              </span>
            </div>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setIsOpen(false)}
              className="sens-sidebar-close flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
            >
              <X size={19} />
            </button>
          </div>

          <div
            className="mx-4 mb-5 rounded-2xl p-4"
            style={{
              background: "var(--surface-card)",
              border: "1px solid var(--hairline)",
            }}
          >
            <p className="mb-1 text-xs font-medium text-white/70">Current Farm</p>
            <p className="text-base font-medium text-white">{currentFarmName}</p>
            <p className="mt-1 text-xs text-white/70">Akola, Maharashtra</p>
          </div>

          <nav className="flex-1 px-3 pb-3" aria-label="Main navigation">
            <div className="flex flex-col gap-1">
              {navigationItems.map(({ destination, label, icon: Icon, ...item }) => (
                <button
                  key={destination}
                  type="button"
                  onClick={() => navigate(destination)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-white/5"
                  style={
                    destination === "satellite"
                      ? {
                          background: "var(--surface-raised)",
                          border: "1px solid var(--hairline)",
                        }
                      : { border: "1px solid transparent" }
                  }
                >
                  <Icon size={19} color={destination === "satellite" ? "#86efac" : "#9fdaa9"} />
                  <span className="flex-1 text-sm font-medium text-white/90">{label}</span>
                  {"isNew" in item && item.isNew && (
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        color: "#bbf7d0",
                        background: "rgba(34, 197, 94, 0.16)",
                        border: "1px solid var(--hairline)",
                      }}
                    >
                      New
                    </span>
                  )}
                  <ChevronRight size={15} className="text-white/25 transition-transform group-hover:text-white" />
                </button>
              ))}
            </div>
          </nav>

          <div className="border-t px-3 pb-5 pt-3" style={{ borderColor: "var(--hairline)" }}>
            <button
              type="button"
              onClick={() => navigate("profile")}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-white/5"
            >
              <UserRound size={19} color="#9fdaa9" />
              <span className="flex-1 text-sm font-medium text-white/90">Profile &amp; Settings</span>
              <ChevronRight size={15} className="text-white/25" />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
