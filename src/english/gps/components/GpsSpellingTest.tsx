import { useCallback, useEffect, useRef, useState } from "react";
import { CertificateModal } from "../../../shared/CertificateModal";
import { SpellingAnswerBox, SpellingKeyboard } from "../../../shared/SpellingKeyboard";
import { resolveVoiceAudioUrl, useVoice } from "../../../shared/voice";
import { getPaper2SpellingItems, type Paper2Kind } from "../paper2Papers";

interface GpsSpellingTestProps {
  paperKind?: Paper2Kind;
  onBack: () => void;
  onFinishedChange?: (finished: boolean) => void;
}

const PAPER2_LABELS: Record<Paper2Kind, string> = {
  paper2_setA: "Paper 2 — Set A: Spelling",
  paper2_setB: "Paper 2 — Set B: Spelling",
  paper2_fresh: "Fresh Paper 2: Spelling",
};

export function GpsSpellingTest({
  paperKind = "paper2_setA",
  onBack,
  onFinishedChange,
}: GpsSpellingTestProps) {
  const [items] = useState(() => getPaper2SpellingItems(paperKind));
  const titleLabel = PAPER2_LABELS[paperKind];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => items.map(() => ""));
  const [finished, setFinished] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [playing, setPlaying] = useState<"none" | "seq" | "word" | "sentence">("none");
  const [voice] = useVoice();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const runIdRef = useRef(0);

  const item = items[index];
  const isLast = index + 1 >= items.length;

  const stopAudio = useCallback(() => {
    runIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaying("none");
  }, []);

  const playClip = useCallback(
    (url: string, runId: number): Promise<void> => {
      return new Promise((resolve) => {
        if (runId !== runIdRef.current) {
          resolve();
          return;
        }
        const audio = audioRef.current ?? new Audio();
        audioRef.current = audio;
        audio.src = resolveVoiceAudioUrl(url, voice);
        const done = () => resolve();
        audio.onended = done;
        audio.onerror = done;
        audio.play().catch(done);
      });
    },
    [voice]
  );

  const playDictation = useCallback(
    async (kind: "seq" | "word" | "sentence") => {
      stopAudio();
      const id = runIdRef.current;
      setPlaying(kind);
      if (kind === "word") {
        await playClip(item.wordAudioUrl, id);
      } else if (kind === "sentence") {
        await playClip(item.sentenceAudioUrl, id);
      } else {
        await playClip(item.wordAudioUrl, id);
        await new Promise((r) => setTimeout(r, 450));
        await playClip(item.sentenceAudioUrl, id);
        await new Promise((r) => setTimeout(r, 450));
        await playClip(item.wordAudioUrl, id);
      }
      if (runIdRef.current === id) setPlaying("none");
    },
    [item.sentenceAudioUrl, item.wordAudioUrl, playClip, stopAudio]
  );

  useEffect(() => {
    if (!finished) {
      void playDictation("seq");
    }
    return () => stopAudio();
  }, [finished, index, playDictation, stopAudio]);

  useEffect(() => {
    onFinishedChange?.(finished);
  }, [finished, onFinishedChange]);

  if (finished) {
    const scored = items.map((it, i) => {
      const user = (answers[i] ?? "").trim();
      const correct = user.toLowerCase() === it.word.toLowerCase();
      return { item: it, user, correct };
    });
    const score = scored.filter((s) => s.correct).length;

    return (
      <section className="card card--rainbow card--results" aria-label={`${titleLabel} Results`}>
        <div className="results-header">
          <span className="badge badge--teal">{titleLabel}</span>
          <div className="score-ring" aria-label={`Score ${score} out of 20`}>
            <span className="score-main">{score}</span>
            <span className="score-total">/ 20</span>
          </div>
          <span className="pill pill--mint">{Math.round((score / 20) * 100)}%</span>
        </div>

        <div className="results-list" role="list">
          {scored.map((s) => (
            <div
              key={s.item.number}
              role="listitem"
              className={`result-row y6-res-row ${s.correct ? "result-row--correct" : "result-row--wrong"}`}
            >
              <div className="y6-res-top">
                <span className="result-num">#{s.item.number}</span>
                <span className="y6-res-prompt">{s.item.word}</span>
                <span className={`result-answer ${s.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                  {s.correct ? "✓" : s.user || "(blank)"}
                </span>
              </div>
              {!s.correct && (
                <div className="y6-res-detail">
                  <span className="y6-res-exp">
                    Domains: {s.item.domainCodes.join(", ")} • {s.item.sentence.replace("_____", s.item.word)}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="results-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowCert(true)}
          >
            🖨 Print Certificate
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setAnswers(items.map(() => ""));
              setIndex(0);
              setFinished(false);
            }}
          >
            Try Again
          </button>
          <button type="button" className="btn-primary btn-primary--teal" onClick={onBack}>
            Back to Start
          </button>
        </div>

        {showCert && (
          <CertificateModal
            title={titleLabel}
            scoreText={`${score} / 20 (${Math.round((score / 20) * 100)}%)`}
            onClose={() => setShowCert(false)}
          />
        )}

        <p className="hub-footer-note" style={{ textAlign: "center", marginTop: 6 }}>
          Original SATs-format spelling mock using Years 5–6 statutory curriculum words.
        </p>
      </section>
    );
  }

  const parts = item.sentence.split("_____");

  return (
    <section className="card card--exam gps-q-card" aria-label={`Spelling ${item.number} of 20`}>
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <span className="q-label q-label--exam">Spelling {item.number} of 20</span>
        <span className="pill gps-mark-pill">Untimed</span>
      </div>

      <div className="gps-q-body">
        <div className="y6-q-badges">
          <span className="y6-domain-tag" style={{ background: "#CCFBF1", color: "#0F766E" }}>
            {titleLabel} • {item.domainCodes.join(" / ")}
          </span>
        </div>

        <div className="gps-context-box gps-spelling-sentence">
          {parts[0]}
          <span className="blank-line blank-line--test">&nbsp;</span>
          {parts[1]}
        </div>

        <div className="audio-row">
          <button
            type="button"
            className="sub-chip"
            disabled={playing === "seq"}
            onClick={() => void playDictation("seq")}
          >
            {playing === "seq" ? "Playing…" : "▶ Play Full (Word → Sentence → Word)"}
          </button>
          <button
            type="button"
            className="sub-chip"
            onClick={() => void playDictation("word")}
          >
            Word only
          </button>
          <button
            type="button"
            className="sub-chip"
            onClick={() => void playDictation("sentence")}
          >
            Sentence
          </button>
        </div>

        <form
          className="typing-form"
          style={{ width: "100%", maxWidth: 420, margin: "0 auto" }}
          onSubmit={(e) => {
            e.preventDefault();
            if (isLast) setFinished(true);
            else setIndex((i) => i + 1);
          }}
        >
          <SpellingAnswerBox
            value={answers[index] ?? ""}
            placeholder="Tap or type the missing word…"
            ariaLabel="Type the missing word"
            examLook
            active
          />
        </form>

        <div className="y6-q-actions gps-q-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            ← Prev
          </button>
          {isLast ? (
            <button type="button" className="btn-primary btn-primary--exam" onClick={() => setFinished(true)}>
              Finish Spelling Test
            </button>
          ) : (
            <button type="button" className="btn-primary btn-primary--exam" onClick={() => setIndex((i) => i + 1)}>
              Next →
            </button>
          )}
        </div>

        <SpellingKeyboard
          value={answers[index] ?? ""}
          onChange={(next) => {
            const copy = [...answers];
            copy[index] = next;
            setAnswers(copy);
          }}
          onSubmit={() => {
            if (isLast) setFinished(true);
            else setIndex((i) => i + 1);
          }}
          maxLength={28}
          allowPunctuationKeys
          examLook
          canSubmit
        />
      </div>
    </section>
  );
}
