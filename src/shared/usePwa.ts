import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

interface WindowWithInstallPrompt extends Window {
  __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
}

export interface PwaState {
  isOnline: boolean;
  isInstalled: boolean;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  promptInstall: () => Promise<void>;
}

export function isIosDeviceUa(userAgent: string, maxTouchPoints: number): boolean {
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  );
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as NavigatorWithStandalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export function usePwa(): PwaState {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window === "undefined") return null;
    return (window as WindowWithInstallPrompt).__deferredInstallPrompt ?? null;
  });

  useEffect(() => {
    const win = window as WindowWithInstallPrompt;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      win.__deferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const onAppInstalled = () => {
      win.__deferredInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const onDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        win.__deferredInstallPrompt = null;
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    if (win.__deferredInstallPrompt && !deferredPrompt) {
      setDeferredPrompt(win.__deferredInstallPrompt);
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    standaloneQuery.addEventListener("change", onDisplayModeChange);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      standaloneQuery.removeEventListener("change", onDisplayModeChange);
    };
  }, [deferredPrompt]);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    (window as WindowWithInstallPrompt).__deferredInstallPrompt = null;
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const canPromptInstall = !isInstalled && deferredPrompt !== null;
  const showIosInstallHint =
    !isInstalled &&
    !canPromptInstall &&
    typeof navigator !== "undefined" &&
    isIosDeviceUa(navigator.userAgent, navigator.maxTouchPoints ?? 0);

  return {
    isOnline,
    isInstalled,
    canPromptInstall,
    showIosInstallHint,
    promptInstall,
  };
}
