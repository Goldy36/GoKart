import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./index.css";
import { AuthProvider } from "./context/AuthContext";
import { RestaurantOwnerProvider } from "./context/RestaurantOwnerContext";
import ErrorBoundary from "./components/common/ErrorBoundary";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root not found");
}

const showBootError = (error) => {
  console.error("App bootstrap failed:", error);
  rootElement.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#fff;padding:16px;font-family:system-ui,sans-serif;">
      <div style="max-width:680px;width:100%;border:1px solid rgba(255,255,255,0.15);background:#0f172a;border-radius:16px;padding:20px;text-align:center;">
        <h1 style="margin:0 0 8px;font-size:24px;">GoKart failed to load</h1>
        <p style="margin:0 0 14px;color:#cbd5e1;">A startup error occurred. Refresh after restart, or check the browser console.</p>
        <pre style="white-space:pre-wrap;word-break:break-word;text-align:left;background:rgba(0,0,0,0.3);padding:10px;border-radius:8px;color:#fda4af;"></pre>
      </div>
    </div>
  `;
  rootElement.querySelector("pre").textContent = String(error?.message || error);
};

(async () => {
  try {
    const { default: App } = await import("./App");

    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <ErrorBoundary>
          <BrowserRouter>
            <AuthProvider>
              <RestaurantOwnerProvider>
                <App />
                <Toaster position="top-right" />
              </RestaurantOwnerProvider>
            </AuthProvider>
          </BrowserRouter>
        </ErrorBoundary>
      </React.StrictMode>
    );
  } catch (error) {
    showBootError(error);
  }
})();
