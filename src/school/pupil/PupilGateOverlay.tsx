import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  bindOnlineFlush,
  flushQueuedBatches,
  getPendingBatchCount,
} from "../../shared/schoolSession";
import { PICTURE_PIN_ICONS, normalizePupilHandle } from "../handleGenerator";
import { PupilProfileDrawer } from "./PupilProfileDrawer";
import "./pupilGate.css";

const FRAME_COLORS: Record<string, string> = {
  leaf: "#22c55e",
  sunburst: "#f59e0b",
  ocean: "#0ea5e9",
  crown: "#eab308",
};

interface PupilWalletSummary {
  pocketCoins: number;
  savingsCoins: number;
  waterDrops: number;
  lifetimeCoins: number;
  lifetimeHarvests: number;
}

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
  const [wallet, setWallet] = useState<PupilWalletSummary | null>(null);
  const [bonusActive, setBonusActive] = useState(false);
  const [idleMins, setIdleMins] = useState(20);
  const [pendingCount, setPendingCount] = useState(0);
  const [rewardPulse, setRewardPulse] = useState(false);
  const [schoolName, setSchoolName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [equippedFrame, setEquippedFrame] = useState<string | null>(null);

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
    setWallet(null);
    setBonusActive(false);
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

  // Bootstrap pupil session (or QR `?h=` auto-lookup) and school branding.
  useEffect(() => {
    let active = true;
    fetch("/api/school/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((status: { schoolName?: string; hasLogo?: boolean; logoUpdatedAt?: number | null } | null) => {
        if (!active || !status) return;
        if (typeof status.schoolName === "string") setSchoolName(status.schoolName);
        if (status.hasLogo) setLogoUrl(`/api/school/logo?v=${status.logoUpdatedAt ?? 0}`);
      })
      .catch(() => undefined);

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
            wallet?: PupilWalletSummary;
            bonusWindow?: { active?: boolean };
          };
          if (!active) return;
          setPupil(data.pupil);
          if (data.wallet) setWallet(data.wallet);
          setBonusActive(Boolean(data.bonusWindow?.active));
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
    const onWalletUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{
        coinsEarned?: number;
        waterEarned?: number;
        wallet?: PupilWalletSummary;
      }>).detail;
      if (detail?.wallet) {
        setWallet(detail.wallet);
        if ((detail.coinsEarned ?? 0) > 0 || (detail.waterEarned ?? 0) > 0) {
          setRewardPulse(true);
          window.setTimeout(() => setRewardPulse(false), 900);
        }
      }
    };
    window.addEventListener("splive-wallet-updated", onWalletUpdate);
    return () => {
      window.removeEventListener("splive-queue-change", onQueueChange);
      window.removeEventListener("splive-wallet-updated", onWalletUpdate);
    };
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
        wallet?: PupilWalletSummary;
        error?: string;
      };
      if (!res.ok || !data.pupil) {
        setError(data.error ?? "Oops! Check your login and try again.");
        setSelectedIcons([]);
        setWordPin("");
        return;
      }
      setPupil(data.pupil);
      if (data.wallet) setWallet(data.wallet);
      setIdleMins(data.inactivityLogoutMins ?? 20);
      lastActivityRef.current = Date.now();
      bindOnlineFlush();
      void flushQueuedBatches();
      setPendingCount(await getPendingBatchCount());
      // Fetch full /me metadata (bonus window, etc.) non-blockingly.
      void fetch("/api/school/pupil/me", { credentials: "same-origin", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((me: { wallet?: PupilWalletSummary; bonusWindow?: { active?: boolean } } | null) => {
          if (me?.wallet) setWallet(me.wallet);
          if (me?.bonusWindow) setBonusActive(Boolean(me.bonusWindow.active));
        })
        .catch(() => undefined);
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
    const frameColor = equippedFrame ? FRAME_COLORS[equippedFrame] : undefined;
    return (
      <>
      <div
        id="splive-pupil-pill"
        style={frameColor ? { borderColor: frameColor, boxShadow: `0 0 0 2px ${frameColor}33` } : undefined}
      >
        {logoUrl && (
          <img
            src={logoUrl}
            alt=""
            className="pupil-pill-logo"
          />
        )}
        <span>{formatHandleLabel(pupil.handle)}</span>
        <span className={`pupil-pill-rewards${rewardPulse ? " pupil-pill-rewards--pulse" : ""}`}>
          <span className="pupil-pill-coin" title="Pocket Coins">
            🪙 {wallet?.pocketCoins ?? 0}
          </span>
          <span className="pupil-pill-water" title="Free Water Drops">
            💧 {wallet?.waterDrops ?? 0}
          </span>
          {bonusActive && (
            <span className="pupil-pill-bonus" title="Extra Coins bonus active!">
              ⚡ Bonus
            </span>
          )}
          <a className="pupil-pill-farm" href="/farm/">
            🌱 Farm
          </a>
          <button
            type="button"
            className="pupil-pill-farm"
            style={{ background: "#f5f3ff", color: "#5b21b6", borderColor: "#ddd6fe", cursor: "pointer" }}
            onClick={() => setShowProfile(true)}
          >
            🏅 My Stuff
          </button>
        </span>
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
      {showProfile && (
        <PupilProfileDrawer
          onPrefsSynced={(p) => {
            setEquippedFrame(p.equippedFrame);
            try {
              if (p.equippedCelebration) {
                window.sessionStorage.setItem("splive_pupil_celebration", p.equippedCelebration);
              } else {
                window.sessionStorage.removeItem("splive_pupil_celebration");
              }
              if (p.equippedSticker) {
                window.sessionStorage.setItem("splive_pupil_sticker", JSON.stringify(p.equippedSticker));
              } else {
                window.sessionStorage.removeItem("splive_pupil_sticker");
              }
            } catch {
              // Ignore storage errors.
            }
          }}
          onClose={() => setShowProfile(false)}
        />
      )}
      </>
    );
  }

  return (
    <div className="pupil-gate-backdrop" role="dialog" aria-modal="true" aria-label="Pupil Sign In">
      <div className="pupil-gate-card">
        {(logoUrl || schoolName) && (
          <div className="pupil-gate-brand">
            {logoUrl && (
              <img
                src={logoUrl}
                alt={schoolName ? `${schoolName} logo` : "School logo"}
                className="pupil-gate-logo"
              />
            )}
            {schoolName && <div className="pupil-gate-school">{schoolName}</div>}
          </div>
        )}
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
