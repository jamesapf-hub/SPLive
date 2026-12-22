import { parseSchoolCodeFromHost } from "../school/tenantHost";
import { startPublicTelemetry } from "./publicTelemetry";
import "./seasonal.css";
import { initSeasonalTheme } from "./seasonalTheme";

export function registerRootServiceWorker(): void {
  initSeasonalTheme();
  if (typeof window !== "undefined") {
    const pathname = window.location.pathname;
    const isSchoolHost = parseSchoolCodeFromHost(window.location.hostname) !== null;
    if (isSchoolHost && !pathname.startsWith("/staff") && !pathname.startsWith("/tv")) {
      void import("../school/pupil/mountPupilGate").then((m) => m.mountPupilGate());
    } else if (!isSchoolHost) {
      startPublicTelemetry();
    }
  }
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
        console.warn("Service worker registration failed:", err);
      });
    });
  }
}
