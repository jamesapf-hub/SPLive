import { parseSchoolCodeFromHost } from "../school/tenantHost";

const HEARTBEAT_INTERVAL_MS = 45_000;
let telemetryStarted = false;

export function detectPublicApp(pathname: string): string {
  if (pathname.startsWith("/blast")) return "blast";
  if (pathname.startsWith("/maths/times-tables")) return "times-tables";
  if (pathname.startsWith("/maths/quick-maths")) return "quick-maths";
  if (pathname.startsWith("/maths")) return "maths";
  if (pathname.startsWith("/words")) return "words";
  if (pathname.startsWith("/english/phonics")) return "phonics";
  if (pathname.startsWith("/english/year-6-gps")) return "gps";
  if (pathname.startsWith("/english/reading")) return "reading";
  if (pathname.startsWith("/tv")) return "tv";
  return "home";
}

function sendPing(tabId: string, app: string, initial: boolean): void {
  try {
    void fetch("/api/public/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: tabId, app, initial }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Ignore network failures during telemetry.
  }
}

export function startPublicTelemetry(): void {
  if (telemetryStarted || typeof window === "undefined") return;
  if (!import.meta.env.PROD) return;
  if (parseSchoolCodeFromHost(window.location.hostname) !== null) return;

  const pathname = window.location.pathname;
  if (pathname.startsWith("/legal") || pathname.startsWith("/accessibility")) return;

  telemetryStarted = true;
  const tabId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `t-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const app = detectPublicApp(pathname);

  sendPing(tabId, app, true);

  window.setInterval(() => {
    if (document.visibilityState === "visible") {
      sendPing(tabId, app, false);
    }
  }, HEARTBEAT_INTERVAL_MS);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      sendPing(tabId, app, false);
    }
  });

  window.addEventListener("pagehide", () => {
    try {
      const payload = JSON.stringify({ id: tabId });
      if (typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon(
          "/api/public/bye",
          new Blob([payload], { type: "application/json" })
        );
      }
    } catch {
      // Ignore beacon errors on unload.
    }
  });
}

export function recordPublicRound(subject: string, questions: number): void {
  if (typeof window === "undefined" || !import.meta.env.PROD) return;
  if (parseSchoolCodeFromHost(window.location.hostname) !== null) return;
  if (!Number.isFinite(questions) || questions <= 0) return;

  try {
    void fetch("/api/public/round", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, questions: Math.round(questions) }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Ignore network failures during telemetry.
  }
}
