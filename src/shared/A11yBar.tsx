import { useEffect, useRef, useState } from "react";
import {
  applyA11yClasses,
  getKeyboardLayoutLabel,
  getReadSpeedLabel,
  loadA11yPrefs,
  nextKeyboardLayout,
  nextReadSpeed,
  saveA11yPrefs,
  type A11yPrefs,
} from "./a11y";
import {
  applySeasonalTheme,
  detectSeasonForDate,
  getSeasonalThemeMeta,
  loadSeasonalPref,
  saveSeasonalPref,
  type SeasonalThemePref,
} from "./seasonalTheme";
import { VOICE_OPTIONS, useVoice } from "./voice";

export interface A11yExtraTool {
  id: string;
  label: string;
  active?: boolean;
  onClick: () => void;
  closeOnClick?: boolean;
}

interface A11yBarProps {
  allowReadAloud?: boolean;
  onPrefsChange?: (prefs: A11yPrefs) => void;
  extraTools?: A11yExtraTool[];
}

export function A11yBar({ allowReadAloud = false, onPrefsChange, extraTools }: A11yBarProps) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(() => loadA11yPrefs());
  const [seasonPref, setSeasonPref] = useState<SeasonalThemePref>(() => loadSeasonalPref());
  const [voice, setVoice] = useVoice();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const autoMeta = getSeasonalThemeMeta(detectSeasonForDate());

  useEffect(() => {
    applyA11yClasses(prefs);
    saveA11yPrefs(prefs);
    onPrefsChange?.(prefs);
  }, [onPrefsChange, prefs]);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !wrapRef.current ||
        !wrapRef.current.contains(target) ||
        (target instanceof Element && target.closest("[data-splive-pupil-slot]"))
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const toggle = (key: "creamTint" | "wideText" | "readAloud" | "highlightVowels") => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const cycleKeyboard = () => {
    setPrefs((prev) => ({ ...prev, keyboardLayout: nextKeyboardLayout(prev.keyboardLayout) }));
  };

  const cycleSpeed = () => {
    setPrefs((prev) => ({ ...prev, readSpeed: nextReadSpeed(prev.readSpeed) }));
  };

  const selectSeason = (next: SeasonalThemePref) => {
    setSeasonPref(next);
    saveSeasonalPref(next);
    applySeasonalTheme(next);
  };

  const anyActive =
    prefs.creamTint ||
    prefs.wideText ||
    prefs.highlightVowels ||
    prefs.keyboardLayout !== "auto" ||
    (allowReadAloud && prefs.readAloud) ||
    seasonPref !== "auto" ||
    Boolean(extraTools?.some((t) => t.active));

  return (
    <div className="a11y-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`sub-chip a11y-trigger${anyActive ? " sub-chip--active" : ""}`}
        aria-expanded={open}
        aria-label="Reading and display settings"
        onClick={() => setOpen((o) => !o)}
      >
        Aa
      </button>
      <span className="a11y-pupil-slot" data-splive-pupil-slot="1" />

      {open && (
        <div className="a11y-popover" role="dialog" aria-label="Reading options">
          {extraTools && extraTools.length > 0 && (
            <div className="a11y-tools-section">
              <span className="a11y-theme-label">Tools</span>
              {extraTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  className={`a11y-option${tool.active ? " a11y-option--on" : ""}`}
                  onClick={() => {
                    tool.onClick();
                    if (tool.closeOnClick) setOpen(false);
                  }}
                >
                  <span>{tool.label}</span>
                  <span>{tool.active ? "On" : "Off"}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className={`a11y-option${prefs.creamTint ? " a11y-option--on" : ""}`}
            onClick={() => toggle("creamTint")}
          >
            <span>Cream paper tint</span>
            <span>{prefs.creamTint ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            className={`a11y-option${prefs.wideText ? " a11y-option--on" : ""}`}
            onClick={() => toggle("wideText")}
          >
            <span>Wider letter spacing</span>
            <span>{prefs.wideText ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            className={`a11y-option${prefs.keyboardLayout !== "auto" ? " a11y-option--on" : ""}`}
            title="Tap to switch spelling keyboard layout"
            onClick={cycleKeyboard}
          >
            <span>Spelling keyboard</span>
            <span>{getKeyboardLayoutLabel(prefs.keyboardLayout)}</span>
          </button>
          <button
            type="button"
            className={`a11y-option${prefs.highlightVowels ? " a11y-option--on" : ""}`}
            onClick={() => toggle("highlightVowels")}
          >
            <span>Highlight vowels (a e i o u)</span>
            <span>{prefs.highlightVowels ? "On" : "Off"}</span>
          </button>
          {allowReadAloud && (
            <>
              <button
                type="button"
                className={`a11y-option${prefs.readAloud ? " a11y-option--on" : ""}`}
                onClick={() => toggle("readAloud")}
              >
                <span>Read question aloud</span>
                <span>{prefs.readAloud ? "On" : "Off"}</span>
              </button>
              <button
                type="button"
                className={`a11y-option${prefs.readSpeed !== "normal" ? " a11y-option--on" : ""}`}
                title="Tap to change reading speed"
                onClick={cycleSpeed}
              >
                <span>Reading speed</span>
                <span>{getReadSpeedLabel(prefs.readSpeed)}</span>
              </button>
            </>
          )}
          <div className="a11y-theme-section">
            <span className="a11y-theme-label">Voice</span>
            <div className="a11y-voice-row" role="radiogroup" aria-label="Choose voice">
              {VOICE_OPTIONS.map((opt) => {
                const active = voice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`a11y-theme-btn${active ? " a11y-theme-btn--on" : ""}`}
                    onClick={() => setVoice(opt.id)}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="a11y-theme-section">
            <span className="a11y-theme-label">Theme</span>
            <div className="a11y-theme-row" role="radiogroup" aria-label="Seasonal theme">
              <button
                type="button"
                role="radio"
                aria-checked={seasonPref === "auto"}
                title={
                  autoMeta
                    ? `Automatic monthly theme (${autoMeta.name})`
                    : "Follow the month automatically"
                }
                className={`a11y-theme-btn${seasonPref === "auto" ? " a11y-theme-btn--on" : ""}`}
                onClick={() => selectSeason("auto")}
              >
                {autoMeta ? `${autoMeta.emoji} Auto (${autoMeta.monthShort})` : "Auto"}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={seasonPref === "none"}
                title="Plain background (themes off)"
                className={`a11y-theme-btn${seasonPref === "none" ? " a11y-theme-btn--on" : ""}`}
                onClick={() => selectSeason("none")}
              >
                Off
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
