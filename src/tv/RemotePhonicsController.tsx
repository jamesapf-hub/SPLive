import { useEffect, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { PHONICS_2024, PHONICS_2025, type PhonicsWord } from "../english/phonics/data";
import {
  PHASE_5_TRICKY,
  PHASE_5_WORDS,
  PHASE_6_FLUENCY_WORDS,
  PHASE_6_SUFFIX_WORDS,
  getCardsForReceptionPhase,
  getTrickyForReceptionPhase,
  getWordsForReceptionPhase,
  type GpcFlashcard,
  type PhaseWord,
  type PhonicsYear,
  type SuffixWord,
  type TrickyWord,
} from "../english/phonics/phaseData";
import { YEAR_THEME } from "../shared/yearMeta";
import type { ClientToServerMsg, TvPhonicsCardPayload, TvPhonicsResultItem } from "./protocol";

interface RemotePhonicsControllerProps {
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type SessionItem =
  | { kind: "screening"; data: PhonicsWord }
  | { kind: "word"; data: PhaseWord }
  | { kind: "tricky"; data: TrickyWord }
  | { kind: "card"; data: GpcFlashcard }
  | { kind: "suffix"; data: SuffixWord };

type Phase = "setup" | "active" | "results";
type RecSub = "words" | "tricky" | "cards";
type Y1Sub = "phase5" | "tricky" | "check";
type Y2Sub = "suffixes" | "fluency";

function itemLabel(item: SessionItem): string {
  return item.kind === "card" ? item.data.grapheme : item.data.word;
}

function itemAudioUrl(item: SessionItem): string | undefined {
  return item.kind === "card" ? item.data.exampleAudioUrl : item.data.audioUrl;
}

function toCardPayload(
  item: SessionItem,
  showButtons: boolean,
  revealed: boolean
): TvPhonicsCardPayload {
  if (item.kind === "screening") {
    return {
      cardKind: "word",
      word: item.data.word,
      graphemes: item.data.graphemes,
      isAlien: item.data.isAlien,
      alienVariant: item.data.alienVariant,
      showButtons,
    };
  }
  if (item.kind === "word") {
    return {
      cardKind: "word",
      word: item.data.word,
      graphemes: item.data.graphemes,
      isAlien: false,
      showButtons,
    };
  }
  if (item.kind === "tricky") {
    return { cardKind: "tricky", word: item.data.word };
  }
  if (item.kind === "suffix") {
    return {
      cardKind: "suffix",
      word: item.data.word,
      root: item.data.root,
      suffix: item.data.suffix,
      ruleTip: item.data.ruleTip,
      showBreakdown: showButtons,
    };
  }
  return {
    cardKind: "gpc",
    grapheme: item.data.grapheme,
    tip: item.data.tip,
    exampleWord: item.data.exampleWord,
    revealed,
  };
}

function shuffleSlice<T>(arr: readonly T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function RemotePhonicsController({ send, onExit }: RemotePhonicsControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [year, setYear] = useState<PhonicsYear>(0);
  const [recSub, setRecSub] = useState<RecSub>("words");
  const [y1Sub, setY1Sub] = useState<Y1Sub>("phase5");
  const [y2Sub, setY2Sub] = useState<Y2Sub>("suffixes");
  const [roundSize, setRoundSize] = useState<10 | 20>(10);
  const [showButtons, setShowButtons] = useState(true);
  const [revealed, setRevealed] = useState(false);

  const [sessionTitle, setSessionTitle] = useState("");
  const [items, setItems] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<TvPhonicsResultItem[]>([]);

  const cur = items[index];
  const correctSoFar = results.filter((r) => r.ok).length;

  useEffect(() => {
    if (phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (phase === "active" && cur) {
      send({
        type: "state",
        state: {
          kind: "phonics_card",
          title: sessionTitle,
          cardNumber: index + 1,
          totalCards: items.length,
          correctSoFar,
          card: toCardPayload(cur, showButtons, revealed),
        },
      });
      return;
    }
    if (phase === "results") {
      send({
        type: "state",
        state: {
          kind: "phonics_results",
          title: sessionTitle,
          correctCount: correctSoFar,
          totalCards: items.length,
          items: results,
        },
      });
    }
  }, [phase, cur, index, items.length, results, correctSoFar, sessionTitle, showButtons, revealed, send]);

  const startSession = () => {
    let list: SessionItem[] = [];
    let title = "";
    if (year === 0) {
      if (recSub === "words") {
        list = shuffleSlice(getWordsForReceptionPhase("all"), roundSize).map((data) => ({
          kind: "word",
          data,
        }));
        title = "Reception Phonics (Phases 2–4)";
      } else if (recSub === "tricky") {
        list = shuffleSlice(getTrickyForReceptionPhase("all"), roundSize).map((data) => ({
          kind: "tricky",
          data,
        }));
        title = "Reception Tricky Words";
      } else {
        list = shuffleSlice(getCardsForReceptionPhase("all"), roundSize).map((data) => ({
          kind: "card",
          data,
        }));
        title = "Reception GPC Flashcards";
      }
    } else if (year === 1) {
      if (y1Sub === "phase5") {
        list = shuffleSlice(PHASE_5_WORDS, roundSize).map((data) => ({ kind: "word", data }));
        title = "Year 1 Phase 5 Words";
      } else if (y1Sub === "tricky") {
        list = shuffleSlice(PHASE_5_TRICKY, roundSize).map((data) => ({ kind: "tricky", data }));
        title = "Year 1 Tricky Words";
      } else {
        list = shuffleSlice([...PHONICS_2025, ...PHONICS_2024], roundSize).map((data) => ({
          kind: "screening",
          data,
        }));
        title = "Year 1 Phonics Screening";
      }
    } else {
      if (y2Sub === "suffixes") {
        list = shuffleSlice(PHASE_6_SUFFIX_WORDS, roundSize).map((data) => ({
          kind: "suffix",
          data,
        }));
        title = "Year 2 Phase 6 Suffixes";
      } else {
        list = shuffleSlice(PHASE_6_FLUENCY_WORDS, roundSize).map((data) => ({
          kind: "word",
          data,
        }));
        title = "Year 2 Phase 6 Fluency";
      }
    }

    setSessionTitle(title);
    setItems(list);
    setIndex(0);
    setResults([]);
    setRevealed(false);
    setPhase("active");
  };

  const playOnTv = () => {
    if (!cur) return;
    const url = itemAudioUrl(cur);
    if (!url) return;
    send({ type: "audio", action: "url", url });
  };

  const mark = (ok: boolean) => {
    if (!cur) return;
    const nextResults = [...results, { label: itemLabel(cur), ok }];
    setResults(nextResults);
    setRevealed(false);
    if (index + 1 >= items.length) {
      setPhase("results");
    } else {
      setIndex((i) => i + 1);
    }
  };

  const theme = YEAR_THEME[year];

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Phonics TV remote setup">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Apps
            </button>
          }
        />
        <div className="tv-setup-body">
          <h2 className="title">Phonics on TV</h2>

          <div className="blast-controls-col">
            <div className="topic-grid topic-grid--3">
              {([0, 1, 2] as const).map((y) => {
                const active = year === y;
                return (
                  <button
                    key={y}
                    type="button"
                    className={`chip${active ? " chip--active" : ""}`}
                    style={
                      active
                        ? { backgroundColor: YEAR_THEME[y].accent, borderColor: YEAR_THEME[y].accent }
                        : undefined
                    }
                    onClick={() => setYear(y)}
                  >
                    {YEAR_THEME[y].label}
                  </button>
                );
              })}
            </div>

            {year === 0 && (
              <div className="topic-grid topic-grid--3">
                {(
                  [
                    ["words", "Words"],
                    ["tricky", "Tricky"],
                    ["cards", "Flashcards"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip${recSub === id ? " chip--active" : ""}`}
                    onClick={() => setRecSub(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {year === 1 && (
              <div className="topic-grid topic-grid--3">
                {(
                  [
                    ["phase5", "Phase 5"],
                    ["tricky", "Tricky"],
                    ["check", "Screening"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip${y1Sub === id ? " chip--active" : ""}`}
                    onClick={() => setY1Sub(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {year === 2 && (
              <div className="topic-grid topic-grid--2">
                {(
                  [
                    ["suffixes", "Suffixes"],
                    ["fluency", "Fluency"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`chip${y2Sub === id ? " chip--active" : ""}`}
                    onClick={() => setY2Sub(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="topic-grid topic-grid--2">
              {([10, 20] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`chip${roundSize === n ? " chip--active" : ""}`}
                  onClick={() => setRoundSize(n)}
                >
                  {n} cards
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ background: theme.accent }}
              onClick={startSession}
            >
              Start on TV
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === "active" && cur) {
    const audioUrl = itemAudioUrl(cur);
    const isCard = cur.kind === "card";
    const canToggle = cur.kind === "screening" || cur.kind === "word" || cur.kind === "suffix";

    return (
      <section className="card card--rainbow" aria-label="Phonics TV controller">
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={() => setPhase("setup")}>
            ← Setup
          </button>
          <span className="q-label">
            {index + 1}/{items.length}
          </span>
          <span className="pill pill--mint">✓ {correctSoFar}</span>
        </div>

        <div className="tv-remote-preview">
          <div className="phonics-big-word" style={{ fontSize: "clamp(2rem, 8vw, 3rem)" }}>
            {itemLabel(cur)}
          </div>
          {cur.kind === "screening" && cur.data.isAlien && (
            <span className="pill pill--coral">Alien word</span>
          )}
        </div>

        <div className="topic-grid topic-grid--2" style={{ maxWidth: 360 }}>
          {audioUrl && (
            <button type="button" className="chip" onClick={playOnTv}>
              🔊 Play on TV
            </button>
          )}
          {canToggle && (
            <button
              type="button"
              className={`chip${showButtons ? " chip--active" : ""}`}
              onClick={() => setShowButtons((b) => !b)}
            >
              {cur.kind === "suffix"
                ? `Breakdown: ${showButtons ? "On" : "Off"}`
                : `Buttons: ${showButtons ? "On" : "Off"}`}
            </button>
          )}
          {isCard && (
            <button
              type="button"
              className={`chip${revealed ? " chip--active" : ""}`}
              onClick={() => setRevealed((r) => !r)}
            >
              {revealed ? "Hide tip" : "Reveal tip"}
            </button>
          )}
        </div>

        <div className="remote-mark-row">
          <button type="button" className="btn-secondary" onClick={() => mark(false)}>
            Try again ✗
          </button>
          <button type="button" className="btn-primary" onClick={() => mark(true)}>
            Got it ✓
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card card--rainbow" aria-label="Phonics TV results">
      <div className="results-header">
        <h2 className="results-message">Round complete!</h2>
        <div className="score-ring">
          <span className="score-main">{correctSoFar}</span>
          <span className="score-total">/ {items.length}</span>
        </div>
      </div>
      <div className="results-actions">
        <button type="button" className="btn-primary" onClick={startSession}>
          Play Again
        </button>
        <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
          Change Deck
        </button>
      </div>
    </section>
  );
}
