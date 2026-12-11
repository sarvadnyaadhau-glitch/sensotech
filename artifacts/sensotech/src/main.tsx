import { createRoot } from "react-dom/client";
import App from "./App";
import { setBaseUrl } from "@workspace/api-client-react";
import "./index.css";

// Route generated API-client requests to the configured backend origin.
setBaseUrl(import.meta.env.VITE_API_URL?.trim() || null);

createRoot(document.getElementById("root")!).render(<App />);
