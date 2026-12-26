import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import {
  buildCustomPracticeUrl,
  type CustomCount,
  type CustomSubject,
} from "./customPractice";
import { YEAR_MATHS_TOPICS, type YearMathsLevel } from "../maths/year/yearMathsGenerator";
import type { SchoolYear } from "./yearMeta";

interface CustomPracticeModalProps {
  defaultSubject?: CustomSubject;
  defaultYear?: SchoolYear;
  onClose: () => void;
}

const YEARS: SchoolYear[] = [0, 1, 2, 3, 4, 5, 6];
const COUNTS: CustomCount[] = [5, 10, 15, 20];
const TABLE_CHOICES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function CustomPracticeModal({
  defaultSubject = "blast",
  defaultYear = 4,
  onClose,
}: CustomPracticeModalProps) {
  const [year, setYear] = useState<SchoolYear>(defaultYear);
  const [subject, setSubject] = useState<CustomSubject>(defaultSubject);
  const [count, setCount] = useState<CustomCount>(10);
  const [tables, setTables] = useState<number[]>([6, 7, 8]);
  const [untimed, setUntimed] = useState(true);
  const [topic, setTopic] = useState<string>("mixed");
  const [qrUrl, setQrUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const mathsTopics = useMemo(() => {
    if (year >= 1 && year <= 5) {
      return YEAR_MATHS_TOPICS[year as YearMathsLevel];
    }
    return [];
  }, [year]);

  useEffect(() => {
    if (subject === "maths" && mathsTopics.length > 0) {
      if (!mathsTopics.some((t) => t.id === topic)) setTopic("mixed");
    }
  }, [mathsTopics, subject, topic]);

  const url = useMemo(
    () =>
      buildCustomPracticeUrl({
        year,
        subject,
        count,
        tables: subject === "tables" ? tables : undefined,
        topic: subject === "maths" && topic !== "mixed" ? topic : undefined,
        untimed: subject === "tables" ? untimed : undefined,
      }),
    [count, subject, tables, topic, untimed, year]
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 170, margin: 1 })
      .then((data) => {
        if (active) setQrUrl(data);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [url]);

  const toggleTable = (t: number) => {
    setTables((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].sort((a, b) => a - b)
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored cleanly.
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const modal = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Build custom practice link"
      onClick={onClose}
    >
      <div className="modal-card custom-link-modal" onClick={(e) => e.stopPropagation()}>
        <div className="worked-modal-head">
          <div>
            <span className="worked-kicker">Zero-Login Shareable URL &amp; QR</span>
            <h2 className="worked-title">Custom Practice Link</h2>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="worked-modal-body custom-link-body">
          <div className="custom-field-group">
            <span className="custom-label">Year group</span>
            <div className="custom-chip-row">
              {YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  className={`sub-chip${year === y ? " sub-chip--active" : ""}`}
                  onClick={() => setYear(y)}
                >
                  {y === 0 ? "R" : `Y${y}`}
                </button>
              ))}
            </div>
          </div>

          <div className="custom-field-group">
            <span className="custom-label">Activity</span>
            <div className="custom-chip-row">
              {(
                [
                  ["blast", "5-Min Blast"],
                  ["tables", "Times Tables"],
                  ["maths", "Year Maths"],
                  ["words", "Spelling Words"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`sub-chip${subject === id ? " sub-chip--active" : ""}`}
                  onClick={() => setSubject(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {subject === "tables" && (
            <div className="custom-field-group">
              <span className="custom-label">Tables focus (leave empty for all)</span>
              <div className="custom-chip-row">
                {TABLE_CHOICES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`sub-chip${tables.includes(t) ? " sub-chip--active" : ""}`}
                    onClick={() => toggleTable(t)}
                  >
                    {t}×
                  </button>
                ))}
                <button
                  type="button"
                  className={`sub-chip${untimed ? " sub-chip--active" : ""}`}
                  onClick={() => setUntimed((u) => !u)}
                >
                  {untimed ? "Untimed ✓" : "Timed 6s"}
                </button>
              </div>
            </div>
          )}

          {subject === "maths" && mathsTopics.length > 0 && (
            <div className="custom-field-group">
              <span className="custom-label">Topic</span>
              <div className="custom-chip-row">
                {mathsTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`sub-chip${topic === t.id ? " sub-chip--active" : ""}`}
                    onClick={() => setTopic(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="custom-field-group">
            <span className="custom-label">Round length</span>
            <div className="custom-chip-row">
              {COUNTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`sub-chip${count === c ? " sub-chip--active" : ""}`}
                  onClick={() => setCount(c)}
                >
                  {c} Qs
                </button>
              ))}
            </div>
          </div>

          <div className="custom-qr-panel">
            {qrUrl && (
              <img src={qrUrl} alt="QR code for custom practice link" className="custom-qr-img" />
            )}
            <div className="custom-url-col">
              <span className="custom-label">Shareable link (no login, zero data)</span>
              <input
                type="text"
                readOnly
                className="custom-url-preview"
                value={url}
                aria-label="Custom practice URL"
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="custom-action-row">
                <button type="button" className="btn-primary btn-primary--compact" onClick={() => void handleCopy()}>
                  {copied ? "Copied ✓" : "Copy Link"}
                </button>
                <a className="btn-secondary" href={url} style={{ textDecoration: "none" }}>
                  Open Link →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
