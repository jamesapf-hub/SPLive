import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  bindOnlineFlush,
  flushQueuedBatches,
  getPendingBatchCount,
} from "../../shared/schoolSession";
import { PICTURE_PIN_ICONS, normalizePupilHandle } from "../handleGenerator";
import "./pupilGate.css";

interface PupilProfile {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  pinType: "picture" | "word";
}

const ICON_MAP = new Map(PICTURE_PIN_ICONS.map((icon) => [icon.id, icon]));

function formatHandleLabel(handle: string): string {
  return handle
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export function PupilGateOverlay() {
  const [checking, setChecking] = useState(true);
  const [pupil, setPupil] = useState<PupilProfile | null>(null);
  const [idleMins, setIdleMins] = useState(20);
  const [pendingCount, setPendingCount] = useState(0);

  // Login step state
  const [step, setStep] = useState<"handle" | "pin">("handle");
  const [handleInput, setHandleInput] = useState("");
  const [lookupHandle, setLookupHandle] = useState("");
  const [pinType, setPinType] = useState<"picture" | "word">("picture");
  const [selectedIcons, setSelectedIcons] = useState<string[]>([]);
  const [wordPin, setWordPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const lastActivityRef = useRef(Date.now());

  const resetToHandle = useCallback((message = "") => {
    setPupil(null);
    setStep("handle");
    setLookupHandle("");
    setSelectedIcons([]);
    setWordPin("");
    setError(message);
  }, []);

  const performLookup = useCallback(async (raw: string) => {
    const normalized = normalizePupilHandle(raw);
    if (!normalized) {
      setError("Please type your login name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/school/pupil/lookup?handle=${encodeURIComponent(normalized)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        exists?: boolean;
        handle?: string;
        pinType?: "picture" | "word";
      };
      if (!data.exists || !data.handle) {
        setError("We couldn't find that login name. Check your card and try again.");
        return;
      }
      setLookupHandle(data.handle);
      setPinType(data.pinType === "word" ? "word" : "picture");
      setSelectedIcons([]);
      setWordPin("");
      setStep("pin");
    } catch {
      setError("Unable to reach the school server. Check Wi-Fi and try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  // Bootstrap pupil session (or QR `?h=` auto-lookup).
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/school/pupil/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            pupil: PupilProfile;
            inactivityLogoutMins?: number;
          };
          if (!active) return;
          setPupil(data.pupil);
          setIdleMins(data.inactivityLogoutMins ?? 20);
          lastActivityRef.current = Date.now();
          bindOnlineFlush();
          void flushQueuedBatches();
          setPendingCount(await getPendingBatchCount());
          return;
        }
      } catch {
        // Ignore and fall back to login overlay.
      } finally {
        if (active) setChecking(false);
      }

      if (!active) return;
      const qrHandle = new URLSearchParams(window.location.search).get("h");
      if (qrHandle) {
        setHandleInput(qrHandle);
        void performLookup(qrHandle);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [performLookup]);

  // Listen for offline sync queue count updates.
  useEffect(() => {
    const onQueueChange = (e: Event) => {
      const detail = (e as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setPendingCount(detail.count);
      }
    };
    window.addEventListener("splive-queue-change", onQueueChange);
    return () => window.removeEventListener("splive-queue-change", onQueueChange);
  }, []);

  // Shared-iPad 20-minute inactivity auto-logout.
  useEffect(() => {
    if (!pupil) return undefined;
    const idleMs = idleMins * 60_000;
    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    const events: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "touchstart"];
    for (const ev of events) {
      window.addEventListener(ev, markActive, { passive: true });
    }
    const checkIdle = () => {
      if (Date.now() - lastActivityRef.current > idleMs) {
        void fetch("/api/school/pupil/logout", {
          method: "POST",
          credentials: "same-origin",
        }).catch(() => undefined);
        resetToHandle("Signed out after a break so the next person can play.");
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkIdle();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const interval = window.setInterval(checkIdle, 30_000);
    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, markActive);
      }
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(interval);
    };
  }, [pupil, idleMins, resetToHandle]);

  const submitLogin = useCallback(async (handle: string, pin: string[] | string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/school/pupil/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle, pin }),
      });
      const data = (await res.json()) as {
        pupil?: PupilProfile;
        inactivityLogoutMins?: number;
        error?: string;
      };
      if (!res.ok || !data.pupil) {
        setError(data.error ?? "Oops! Check your login and try again.");
        setSelectedIcons([]);
        setWordPin("");
        return;
      }
      setPupil(data.pupil);
      setIdleMins(data.inactivityLogoutMins ?? 20);
      lastActivityRef.current = Date.now();
      bindOnlineFlush();
      void flushQueuedBatches();
      setPendingCount(await getPendingBatchCount());
    } catch {
      setError("Unable to sign in right now. Check Wi-Fi and try again.");
      setSelectedIcons([]);
    } finally {
      setBusy(false);
    }
  }, []);

  function handleHandleSubmit(e: FormEvent) {
    e.preventDefault();
    void performLookup(handleInput);
  }

  function handleIconTap(iconId: string) {
    if (busy || selectedIcons.length >= 3) return;
    const next = [...selectedIcons, iconId];
    setSelectedIcons(next);
    if (next.length === 3) {
      void submitLogin(lookupHandle, next);
    }
  }

  function handleWordSubmit(e: FormEvent) {
    e.preventDefault();
    if (!wordPin.trim()) return;
    void submitLogin(lookupHandle, wordPin);
  }

  async function handleSwitchPupil() {
    await fetch("/api/school/pupil/logout", {
      method: "POST",
      credentials: "same-origin",
    }).catch(() => undefined);
    setHandleInput("");
    resetToHandle("");
  }

  if (checking) return null;

  if (pupil) {
    return (
      <div id="splive-pupil-pill">
        <span>{formatHandleLabel(pupil.handle)}</span>
        {pendingCount > 0 && (
          <span className="pupil-pill-pending" title="Waiting for Wi-Fi to save progress">
            Syncing {pendingCount}
          </span>
        )}
        <button
          type="button"
          className="pupil-pill-switch"
          onClick={() => void handleSwitchPupil()}
        >
          Switch Pupil
        </button>
      </div>
    );
  }

  return (
    <div className="pupil-gate-backdrop" role="dialog" aria-modal="true" aria-label="Pupil Sign In">
      <div className="pupil-gate-card">
        <h1 className="pupil-gate-title">
          {step === "handle" ? "Who's practising today?" : `Hi, ${formatHandleLabel(lookupHandle)}!`}
        </h1>
        <p className="pupil-gate-sub">
          {step === "handle"
            ? "Type your login name from your card"
            : pinType === "picture"
              ? "Tap your 3 secret pictures"
              : "Type your secret word password"}
        </p>

        {error && (
          <div className="pupil-gate-error" role="alert">
            {error}
          </div>
        )}

        {step === "handle" ? (
          <form className="pupil-gate-card" style={{ padding: 0, border: "none", boxShadow: "none" }} onSubmit={handleHandleSubmit}>
            <input
              type="text"
              className="pupil-gate-input"
              placeholder="blue-otter"
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              required
            />
            <button type="submit" className="pupil-gate-btn pupil-gate-btn--primary" disabled={busy}>
              {busy ? "Checking…" : "Next →"}
            </button>
          </form>
        ) : pinType === "picture" ? (
          <>
            <div className="pupil-pin-slots" aria-label={`${selectedIcons.length} of 3 pictures chosen`}>
              {[0, 1, 2].map((idx) => {
                const iconId = selectedIcons[idx];
                const icon = iconId ? ICON_MAP.get(iconId) : undefined;
                return (
                  <div
                    key={idx}
                    className={`pupil-pin-slot ${icon ? "pupil-pin-slot--filled" : ""}`}
                  >
                    {icon ? icon.emoji : ""}
                  </div>
                );
              })}
            </div>

            <div className="pupil-pin-grid">
              {PICTURE_PIN_ICONS.map((icon) => (
                <button
                  key={icon.id}
                  type="button"
                  className="pupil-icon-btn"
                  disabled={busy}
                  onClick={() => handleIconTap(icon.id)}
                  aria-label={icon.label}
                >
                  <span className="pupil-icon-emoji" aria-hidden="true">
                    {icon.emoji}
                  </span>
                  <span className="pupil-icon-label">{icon.label}</span>
                </button>
              ))}
            </div>

            <div className="pupil-gate-row">
              <button
                type="button"
                className="pupil-gate-btn pupil-gate-btn--ghost"
                onClick={() => setSelectedIcons([])}
                disabled={busy || selectedIcons.length === 0}
              >
                Clear
              </button>
              <button
                type="button"
                className="pupil-gate-btn pupil-gate-btn--ghost"
                onClick={() => resetToHandle("")}
                disabled={busy}
              >
                Different Name
              </button>
            </div>
          </>
        ) : (
          <form className="pupil-gate-card" style={{ padding: 0, border: "none", boxShadow: "none" }} onSubmit={handleWordSubmit}>
            <input
              type="text"
              className="pupil-gate-input"
              placeholder="e.g. sunny4"
              value={wordPin}
              onChange={(e) => setWordPin(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              required
            />
            <button type="submit" className="pupil-gate-btn pupil-gate-btn--primary" disabled={busy}>
              {busy ? "Signing in…" : "Start Practising!"}
            </button>
            <button
              type="button"
              className="pupil-gate-btn pupil-gate-btn--ghost"
              onClick={() => resetToHandle("")}
              disabled={busy}
            >
              Different Name
            </button>
          </form>
        )}

        <a className="pupil-gate-staff-link" href="/staff/">
          Teacher / Staff Portal →
        </a>
      </div>
    </div>
  );
}
