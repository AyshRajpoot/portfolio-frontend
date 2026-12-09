import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { SiteProvider } from "./context/SiteContext";
import { Toaster } from "@/components/ui/toaster";
import "./index.css";

// In production the frontend and Express API are deployed separately.
const backendUrl = String(
  import.meta.env.VITE_BACKEND_URL || "https://portfolio-backend-q6loji4t6-msayshrajpoot-5428.vercel.app"
).replace(/\/+$/, "");
if (backendUrl && typeof window !== "undefined") {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === "string" && input.startsWith("/api")) {
      return nativeFetch(`${backendUrl}${input}`, init);
    }
    if (input instanceof URL && input.pathname.startsWith("/api")) {
      return nativeFetch(`${backendUrl}${input.pathname}${input.search}`, init);
    }
    return nativeFetch(input, init);
  };
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <App />
        <Toaster />
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>
);
