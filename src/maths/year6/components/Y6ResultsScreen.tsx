import { useState } from "react";
import { CertificateModal } from "../../../shared/CertificateModal";
import { estimateScaledBand } from "../marking";
import { Y6_DOMAIN_META, type Y6Attempt, type Y6Domain } from "../types";
import { MathDisplay } from "./MathDisplay";

interface Y6ResultsScreenProps {
  title: string;
  attempts: Y6Attempt[];
  weakDomains: Y6Domain[];
  includeOglAttribution: boolean;
  onPracticeWeak: (domains: Y6Domain[]) => void;
  onOpenTracker: () => void;
  onBackToStart: () => void;
}

export function Y6ResultsScreen({
  title,
  attempts,
  weakDomains,
  includeOglAttribution,
  onPracticeWeak,
  onOpenTracker,
  onBackToStart,
}: Y6ResultsScreenProps) {
  const [showCert, setShowCert] = useState(false);
  const maxMarks = attempts.reduce((s, a) => s + a.question.marks, 0);
  const marks = attempts.reduce((s, a) => s + a.marksAwarded, 0);
  const pct = maxMarks > 0 ? Math.round((marks / maxMarks) * 100) : 0;
  const band = estimateScaledBand(marks, maxMarks);

  return (
    <section className="card card--rainbow card--results" aria-label="Year 6 Results">
      <div className="results-header">
        <span className="badge badge--indigo">{title}</span>
        <div className="score-ring" aria-label={`Score ${marks} out of ${maxMarks} marks`}>
          <span className="score-main">{marks}</span>
          <span className="score-total">/ {maxMarks}</span>
        </div>
        <div className="info-pills">
          <span className="pill pill--mint">{pct}%</span>
          <span className={`pill pill--${band.tone === "blue" ? "soft" : band.tone === "mint" ? "mint" : "coral"}`}>
            {band.label}
          </span>
        </div>
      </div>

      <div className="results-list" role="list" aria-label="Question breakdown">
        {attempts.map((a, idx) => {
          const domainMeta = Y6_DOMAIN_META[a.question.domain];
          return (
            <div
              key={`${a.question.id}-${idx}`}
              role="listitem"
              className={`result-row y6-res-row ${
                a.correct ? "result-row--correct" : "result-row--wrong"
              }`}
            >
              <div className="y6-res-top">
                <span className="result-num">Q{idx + 1}</span>
                <span className="y6-res-prompt">
                  <MathDisplay text={a.question.prompt.replace(/\n/g, " ")} />
                </span>
                <span className={`result-answer ${a.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                  {a.marksAwarded}/{a.question.marks}m
                </span>
              </div>
              <div className="y6-res-meta">
                <span
                  className="y6-domain-tag y6-res-domain"
                  style={{ backgroundColor: `${domainMeta.color}18`, color: domainMeta.color }}
                >
                  {domainMeta.label}
                </span>
              </div>
              {!a.correct && (
                <div className="y6-res-detail">
                  <span>
                    Your answer:{" "}
                    <strong>
                      <MathDisplay
                        text={a.rawInput || a.selectedChoices?.join(", ") || "(blank)"}
                      />
                    </strong>
                    {" • "}Correct:{" "}
                    <strong>
                      <MathDisplay text={a.question.acceptedAnswers[0]} />
                    </strong>
                  </span>
                  {a.mistakeHint && (
                    <span className="y6-res-hint">
                      💡 <MathDisplay text={a.mistakeHint} />
                    </span>
                  )}
                  <span className="y6-res-exp">
                    <MathDisplay text={a.question.explanation} />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="results-actions">
        {weakDomains.length > 0 && (
          <button
            type="button"
            className="btn-primary btn-primary--coral"
            onClick={() => onPracticeWeak(weakDomains)}
          >
            Practise weak ({weakDomains.length})
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
          🖨 Print Certificate
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenTracker}>
          Topic Tracker
        </button>
        <button type="button" className="btn-primary btn-primary--indigo" onClick={onBackToStart}>
          Back to Start
        </button>
      </div>

      {showCert && (
        <CertificateModal
          title={title}
          scoreText={`${marks} / ${maxMarks} marks (${pct}%)`}
          subtitle={band.label}
          onClose={() => setShowCert(false)}
        />
      )}

      {includeOglAttribution && (
        <p className="hub-footer-note" style={{ textAlign: "center", marginTop: 6 }}>
          Contains public sector information licensed under the Open Government Licence v3.0 (STA / GOV.UK 2026).
        </p>
      )}
    </section>
  );
}
