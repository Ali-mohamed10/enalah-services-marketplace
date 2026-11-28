import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";

/**
 * PERFORMANCE: Load CSS asynchronously.
 * The critical styles are already inlined in index.html.
 * This deferred import prevents the CSS bundle from being render-blocking.
 */
import("./index.css");

// Mount the app FIRST — everything else is deferred
const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);

// Service Worker: register AFTER paint to avoid blocking FCP/LCP
if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    // Register caching SW after the page fully loads
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((err) => console.warn("SW registration failed:", err));
    });
  } else {
    // In development, unregister any stale SW to avoid cache confusion
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
  }
}

