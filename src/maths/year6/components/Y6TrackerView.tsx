import { useEffect, useState } from "react";
import {
  getDomainAccuracy,
  getDomainStatus,
  getTrackerTotalAttempts,
  getWeakDomains,
  type Y6TrackerStore,
} from "../tracker";
import {
  ARITHMETIC_DOMAINS,
  REASONING_DOMAINS,
  Y6_DOMAIN_META,
  type Y6Domain,
} from "../types";

interface Y6TrackerViewProps {
  tracker: Y6TrackerStore;
  onBack: () => void;
  onClear: () => void;
  onDrillDomain: (domain: Y6Domain) => void;
  onPracticeWeak: (domains: Y6Domain[]) => void;
}

export function Y6TrackerView({
  tracker,
  onBack,
  onClear,
  onDrillDomain,
  onPracticeWeak,
}: Y6TrackerViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const totalAttempts = getTrackerTotalAttempts(tracker);
  const weakDomains = getWeakDomains(tracker);
  const allDomains: Y6Domain[] = [...ARITHMETIC_DOMAINS, ...REASONING_DOMAINS];

  useEffect(() => {
    if (!confirmClear) return undefined;
    const t = window.setTimeout(() => setConfirmClear(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmClear]);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    onClear();
  };

  return (
    <section className="card card--rainbow y6-tracker-card" aria-label="Year 6 Topic Tracker">
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h2 className="hm-title">Topic Tracker</h2>
        <button
          type="button"
          className={`hm-clear-btn${confirmClear ? " hm-clear-btn--confirm" : ""}`}
          disabled={totalAttempts === 0 && !confirmClear}
          onClick={handleClear}
        >
          {confirmClear ? "Tap to clear" : "Clear"}
        </button>
      </div>

      <div className="hm-legend">
        <span className="hm-legend-item"><i className="hm-dot hm-dot--fast" /> Strong ≥80%</span>
        <span className="hm-legend-item"><i className="hm-dot hm-dot--slow" /> Developing 55–79%</span>
        <span className="hm-legend-item"><i className="hm-dot hm-dot--missed" /> Needs practice &lt;55%</span>
      </div>

      <div className="y6-tracker-list">
        {allDomains.map((domain) => {
          const meta = Y6_DOMAIN_META[domain];
          const stats = tracker[domain];
          const acc = getDomainAccuracy(stats);
          const status = getDomainStatus(stats);
          return (
            <button
              key={domain}
              type="button"
              className={`y6-domain-row y6-domain-row--${status}`}
              onClick={() => onDrillDomain(domain)}
            >
              <div className="y6-domain-head">
                <span className="y6-domain-name">{meta.label}</span>
                <span className="y6-domain-score">
                  {acc === null ? "Not tried" : `${acc}% (${stats?.correct}/${stats?.attempts})`}
                </span>
              </div>
              <div className="y6-domain-bar-track">
                <div
                  className={`y6-domain-bar-fill y6-domain-bar-fill--${status}`}
                  style={{ width: `${acc ?? 0}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="hm-actions">
        {weakDomains.length > 0 && (
          <button
            type="button"
            className="btn-primary btn-primary--coral"
            onClick={() => onPracticeWeak(weakDomains)}
          >
            Practise weak topics ({weakDomains.length})
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Start
        </button>
      </div>
    </section>
  );
}
