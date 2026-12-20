import { createRoot } from "react-dom/client";
import App from "./App";
import { setBaseUrl } from "@workspace/api-client-react";
import "./index.css";

// Route generated API-client requests to the configured backend origin.
setBaseUrl(import.meta.env.VITE_API_URL?.trim() || null);

// Infer the best interface profile from available space and input capabilities.
// This describes the current browsing context, not a claimed hardware model.
const adaptiveRoot = document.documentElement;
const primaryCoarsePointer = window.matchMedia("(pointer: coarse)");
const anyCoarsePointer = window.matchMedia("(any-pointer: coarse)");
const primaryFinePointer = window.matchMedia("(pointer: fine)");
const hoverCapability = window.matchMedia("(hover: hover)");

const updateAdaptiveExperienceProfile = () => {
  const viewportWidth = window.innerWidth;
  const isWideTouchTablet =
    viewportWidth >= 1200 && viewportWidth <= 1366 && primaryCoarsePointer.matches;

  const deviceProfile =
    viewportWidth < 768
      ? "mobile"
      : viewportWidth < 1200 || isWideTouchTablet
        ? "tablet"
        : "desktop";

  const inputProfile =
    anyCoarsePointer.matches && primaryFinePointer.matches
      ? "hybrid"
      : anyCoarsePointer.matches
        ? "touch"
        : primaryFinePointer.matches || hoverCapability.matches
          ? "mouse"
          : "keyboard";

  adaptiveRoot.dataset.sensDevice = deviceProfile;
  adaptiveRoot.dataset.sensInput = inputProfile;
};

updateAdaptiveExperienceProfile();
window.addEventListener("resize", updateAdaptiveExperienceProfile, { passive: true });
window.addEventListener("orientationchange", updateAdaptiveExperienceProfile, { passive: true });
[primaryCoarsePointer, anyCoarsePointer, primaryFinePointer, hoverCapability].forEach((query) => {
  query.addEventListener("change", updateAdaptiveExperienceProfile);
});

createRoot(document.getElementById("root")!).render(<App />);
