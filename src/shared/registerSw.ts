import { initSeasonalTheme } from "./seasonalTheme";

export function registerRootServiceWorker(): void {
  initSeasonalTheme();
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
        console.warn("Service worker registration failed:", err);
      });
    });
  }
}
