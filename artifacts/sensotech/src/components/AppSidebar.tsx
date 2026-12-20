import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  Bot,
  ChevronRight,
  CloudSun,
  Home,
  Leaf,
  Menu,
  Mic,
  Newspaper,
  Satellite,
  Sprout,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";
import "./navigation.css";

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

const SidebarDestinationContext = createContext<SidebarDestination>("home");

export function SidebarDestinationProvider({
  value,
  children,
}: {
  value: SidebarDestination;
  children: ReactNode;
}) {
  return (
    <SidebarDestinationContext.Provider value={value}>
      {children}
    </SidebarDestinationContext.Provider>
  );
}

interface AppSidebarProps {
  currentFarmName?: string;
  onNavigate: (destination: SidebarDestination) => void;
  /** Keep the navigation as a dismissible drawer on wide desktop layouts. */
  drawerOnDesktop?: boolean;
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
  drawerOnDesktop = false,
}: AppSidebarProps) {
  const currentDestination = useContext(SidebarDestinationContext);
  const profileIsActive = currentDestination === "profile";
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const panel = panelRef.current;
    document.body.style.overflow = "hidden";

    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusFirstControl = () => {
      const firstControl = panel?.querySelector<HTMLElement>(focusableSelector);
      (firstControl ?? panel)?.focus();
    };
    focusFirstControl();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const controls = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector))
        .filter((element) => element.getClientRects().length > 0);
      if (controls.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  const navigate = (destination: SidebarDestination) => {
    setIsOpen(false);
    onNavigate(destination);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className={`sens-sidebar-trigger${drawerOnDesktop ? " sens-sidebar-trigger--drawer" : ""} w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center transition-colors hover:bg-green-400/15`}
        style={{
          background: "rgba(74, 222, 128, 0.1)",
          border: "1px solid rgba(74, 222, 128, 0.28)",
        }}
      >
        <Menu size={21} color="#4ade80" />
      </button>

      <div className={`sens-sidebar-layer${isOpen ? " is-open" : ""}${drawerOnDesktop ? " sens-sidebar-layer--drawer" : ""}`}>
        {isOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            className="sens-sidebar-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
        )}
          <aside
            ref={panelRef}
            role={isOpen ? "dialog" : undefined}
            aria-modal={isOpen ? true : undefined}
            tabIndex={-1}
            aria-label="SENSOTECH navigation"
            className="sens-sidebar-panel relative z-10 flex h-full w-[min(84vw,340px)] flex-col overflow-y-auto shadow-2xl"
            style={{
              background: "linear-gradient(180deg, #071b0d 0%, #031007 100%)",
              borderRight: "1px solid rgba(74, 222, 128, 0.22)",
            }}
          >
            <div className="flex items-center justify-between px-5 pb-5 pt-6">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    background: "rgba(74, 222, 128, 0.14)",
                    border: "1px solid rgba(74, 222, 128, 0.32)",
                  }}
                >
                  <Leaf size={21} color="#4ade80" />
                </div>
                <span
                  className="text-lg font-black tracking-[0.16em]"
                  style={{
                    background: "linear-gradient(135deg, #4ade80, #fde047)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  SENSOTECH
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setIsOpen(false)}
                className="sens-sidebar-close flex h-11 w-11 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mx-4 mb-5 rounded-2xl p-4"
              style={{
                background: "linear-gradient(135deg, rgba(22, 101, 52, 0.42), rgba(20, 48, 28, 0.5))",
                border: "1px solid rgba(74, 222, 128, 0.25)",
              }}
            >
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-green-300/70">
                Current Farm
              </p>
              <p className="text-base font-bold text-white">{currentFarmName}</p>
              <p className="mt-1 text-xs text-green-100/60">Akola, Maharashtra</p>
            </div>

            <nav className="flex-1 px-3 pb-3" aria-label="Main navigation">
              <div className="flex flex-col gap-1">
                {navigationItems.map(({ destination, label, icon: Icon, ...item }) => {
                  const isActive = currentDestination === destination;
                  return (
                    <button
                      key={destination}
                      type="button"
                      onClick={() => navigate(destination)}
                      aria-current={isActive ? "page" : undefined}
                      className="sens-sidebar-nav-item group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left"
                    >
                      <span className={"sens-sidebar-active-mark" + (isActive ? " is-visible" : "")} aria-hidden="true" />
                      <Icon
                        size={19}
                        className={"sens-sidebar-item-icon" + (isActive ? " is-active" : "")}
                        aria-hidden="true"
                      />
                      <span className={"flex-1 text-sm font-medium " + (isActive ? "text-white" : "text-white/80")}>{label}</span>
                      {"isNew" in item && item.isNew && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                          style={{
                            color: "#bbf7d0",
                            background: "rgba(34, 197, 94, 0.16)",
                            border: "1px solid rgba(74, 222, 128, 0.3)",
                          }}
                        >
                          New
                        </span>
                      )}
                      <ChevronRight
                        size={15}
                        className={"sens-sidebar-chevron transition-transform group-hover:translate-x-0.5" + (isActive ? " is-active" : "")}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="border-t px-3 pb-5 pt-3" style={{ borderColor: "rgba(74, 222, 128, 0.15)" }}>
              <button
                type="button"
                onClick={() => navigate("profile")}
                aria-current={profileIsActive ? "page" : undefined}
                className="sens-sidebar-profile-item group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left"
              >
                <span className={"sens-sidebar-active-mark" + (profileIsActive ? " is-visible" : "")} aria-hidden="true" />
                <UserRound size={19} className={"sens-sidebar-item-icon" + (profileIsActive ? " is-active" : "")} aria-hidden="true" />
                <span className={"flex-1 text-sm font-medium " + (profileIsActive ? "text-white" : "text-white/80")}>Profile &amp; Settings</span>
                <ChevronRight size={15} className={"sens-sidebar-chevron" + (profileIsActive ? " is-active" : "")} aria-hidden="true" />
              </button>
            </div>
          </aside>
      </div>
    </>
  );
}
