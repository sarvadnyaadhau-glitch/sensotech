import { ArrowLeft, Satellite } from "lucide-react";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";

interface SatelliteViewProps {
  currentFarmName: string;
  onBack: () => void;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

export default function SatelliteView({
  currentFarmName,
  onBack,
  onMenuNavigate,
}: SatelliteViewProps) {
  return (
    <main
      className="relative min-h-screen overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(20, 83, 45, 0.35), transparent 55%), #020a04",
      }}
    >
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="flex items-center gap-3 border-b px-4 py-4" style={{ borderColor: "rgba(74, 222, 128, 0.15)" }}>
          <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.25)" }}
          >
            <ArrowLeft size={19} color="#4ade80" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.16em] text-green-300/70">SENSOTECH</p>
            <h1 className="truncate text-lg font-black text-white">Satellite View</h1>
          </div>
        </header>

        <section className="flex flex-1 items-center justify-center px-5 py-10">
          <div className="w-full max-w-md rounded-3xl p-6 text-center"
            style={{
              background: "rgba(7, 27, 13, 0.88)",
              border: "1px solid rgba(74, 222, 128, 0.2)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.28)",
            }}
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{ background: "rgba(74, 222, 128, 0.12)", border: "1px solid rgba(74, 222, 128, 0.25)" }}
            >
              <Satellite size={32} color="#4ade80" />
            </div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-green-300/70">Phase 3 · Satellite Intelligence</p>
            <h2 className="mb-2 text-2xl font-black text-white">{currentFarmName}</h2>
            <p className="mb-5 text-sm leading-relaxed text-white/65">
              Satellite monitoring setup is ready to begin. Add this farm's boundary to identify the correct field before displaying satellite imagery or vegetation-health results.
            </p>
            <div className="rounded-2xl p-4 text-left"
              style={{ background: "rgba(74, 222, 128, 0.07)", border: "1px solid rgba(74, 222, 128, 0.16)" }}
            >
              <p className="mb-2 text-sm font-semibold text-green-200">Next setup requirement</p>
              <p className="text-xs leading-relaxed text-white/60">
                Farm boundary (KML / GeoJSON) or GPS coordinates for its corner points.
              </p>
              <p className="mt-3 text-[11px] text-amber-200/80">
                No satellite data is being shown yet; live imagery and NDVI will appear after the farm boundary and data source are connected.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
