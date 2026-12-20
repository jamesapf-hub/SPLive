import { useEffect, useState } from "react";
import {
  getGpsDomainAccuracy,
  getGpsDomainStatus,
  getGpsTrackerTotalAttempts,
  getWeakGpsDomains,
  type GpsTrackerStore,
} from "../tracker";
import { ALL_GPS_DOMAINS, GPS_DOMAIN_META, type GpsDomain } from "../types";

interface GpsTrackerViewProps {
  tracker: GpsTrackerStore;
  onBack: () => void;
  onClear: () => void;
  onDrillDomain: (domain: GpsDomain) => void;
  onPracticeWeak: (domains: GpsDomain[]) => void;
}

export function GpsTrackerView({
  tracker,
  onBack,
  onClear,
  onDrillDomain,
  onPracticeWeak,
}: GpsTrackerViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const totalAttempts = getGpsTrackerTotalAttempts(tracker);
  const weakDomains = getWeakGpsDomains(tracker);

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
    <section className="card card--rainbow y6-tracker-card gps-tracker-card" aria-label="Year 6 SPaG Topic Tracker">
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h2 className="hm-title">SPaG Topic Tracker</h2>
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
        {ALL_GPS_DOMAINS.map((domain) => {
          const meta = GPS_DOMAIN_META[domain];
          const stats = tracker[domain];
          const acc = getGpsDomainAccuracy(stats);
          const status = getGpsDomainStatus(stats);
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
            Practise weak ({weakDomains.length})
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back to Start
        </button>
      </div>
    </section>
  );
}
