import type { GpsDraft, GpsQuestion } from "./types";

function normalizeApostrophes(s: string): string {
  return s.replace(/[\u2018\u2019]/g, "'");
}

function cleanSpaces(s: string): string {
  return normalizeApostrophes(s).trim().replace(/\s+/g, " ");
}

function stripEndPunct(s: string): string {
  return s.replace(/[.!?]+$/g, "");
}

export function isGpsDraftComplete(question: GpsQuestion, draft: GpsDraft): boolean {
  switch (question.kind) {
    case "choice":
      return typeof draft.choiceIndex === "number";
    case "tap_words":
      return (draft.selectedIndices?.length ?? 0) > 0;
    case "tap_gaps":
      return Object.keys(draft.gapMap ?? {}).length > 0;
    case "match_pairs":
      return Object.keys(draft.pairMap ?? {}).length === question.left.length;
    case "classify_rows":
      return Object.keys(draft.rowMap ?? {}).length === question.rows.length;
    case "short_text":
      return (draft.texts ?? []).some((t) => t.trim().length > 0);
    case "self_mark":
      return true;
  }
}

export function checkGpsAnswer(
  question: GpsQuestion,
  draft: GpsDraft
): { correct: boolean; marksAwarded: number } {
  switch (question.kind) {
    case "choice": {
      const ok = draft.choiceIndex === question.correctIndex;
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "tap_words": {
      const picked = new Set(draft.selectedIndices ?? []);
      const expected = new Set(question.correctIndices);
      const ok =
        picked.size === expected.size &&
        Array.from(expected).every((idx) => picked.has(idx));
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "tap_gaps": {
      const map = draft.gapMap ?? {};
      const expectedGaps = question.exactGapLabels
        ? Object.entries(question.exactGapLabels).map(([k, v]) => [Number(k), v] as const)
        : question.correctGaps.map((g) => [g, question.symbol] as const);
      const pickedEntries = Object.entries(map).map(([k, v]) => [Number(k), v] as const);
      if (pickedEntries.length !== expectedGaps.length) {
        return { correct: false, marksAwarded: 0 };
      }
      const ok = expectedGaps.every(([gapIdx, label]) => map[gapIdx] === label);
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "match_pairs": {
      const map = draft.pairMap ?? {};
      const ok = question.correctMap.every((rightIdx, leftIdx) => map[leftIdx] === rightIdx);
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "classify_rows": {
      const map = draft.rowMap ?? {};
      const ok = question.rows.every((row, idx) => map[idx] === row.correctCategory);
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "short_text": {
      const texts = draft.texts ?? [];
      const ok = question.blanks.every((blank, idx) => {
        const raw = cleanSpaces(texts[idx] ?? "");
        if (!raw) return false;
        return blank.accepted.some((acc) => {
          const normAcc = cleanSpaces(acc);
          if (blank.caseSensitive) {
            return raw === normAcc;
          }
          return raw.toLowerCase() === normAcc.toLowerCase();
        });
      });
      return { correct: ok, marksAwarded: ok ? question.marks : 0 };
    }

    case "self_mark": {
      return { correct: false, marksAwarded: 0 };
    }
  }
}

export function diagnoseGpsMistake(question: GpsQuestion, draft: GpsDraft): string | null {
  if (!isGpsDraftComplete(question, draft)) return null;
  if (checkGpsAnswer(question, draft).correct) return null;

  switch (question.kind) {
    case "choice": {
      if (typeof draft.choiceIndex === "number" && question.optionHints?.[draft.choiceIndex]) {
        return question.optionHints[draft.choiceIndex];
      }
      return null;
    }

    case "tap_words": {
      const picked = draft.selectedIndices ?? [];
      const expected = new Set(question.correctIndices);
      const wrongPicked = picked.filter((i) => !expected.has(i));
      const rightPicked = picked.filter((i) => expected.has(i));

      // Check specific wrong-token hint first.
      for (const idx of wrongPicked) {
        if (question.wrongTokenHints?.[idx]) {
          return question.wrongTokenHints[idx];
        }
      }

      if (picked.length < question.selectCount) {
        const need = question.selectCount - picked.length;
        return `Close — you only tapped ${picked.length}. This question needs ${question.selectCount} (find ${need} more).`;
      }
      if (picked.length > question.selectCount) {
        return `You tapped ${picked.length}, which is too many — select exactly ${question.selectCount}.`;
      }
      if (rightPicked.length > 0 && rightPicked.length < expected.size) {
        const missing = Array.from(expected)
          .filter((i) => !picked.includes(i))
          .map((i) => `"${question.tokens[i].replace(/[.,!?]+$/g, "")}"`);
        return `Good start (${rightPicked.length}/${expected.size} right)! You missed ${missing.join(" and ")}.`;
      }
      return null;
    }

    case "tap_gaps": {
      const map = draft.gapMap ?? {};
      const expectedKeys = question.exactGapLabels
        ? Object.keys(question.exactGapLabels).map(Number)
        : question.correctGaps;
      const expectedSet = new Set(expectedKeys);
      const pickedKeys = Object.keys(map).map(Number);

      for (const g of pickedKeys) {
        if (!expectedSet.has(g) && question.wrongGapHints?.[g]) {
          return question.wrongGapHints[g];
        }
      }

      if (question.exactGapLabels) {
        const rightPlaceWrongSym = pickedKeys.filter(
          (g) => expectedSet.has(g) && map[g] !== question.exactGapLabels![g]
        );
        if (rightPlaceWrongSym.length > 0) {
          return "Right spot, wrong punctuation! Check whether it needs a full stop or a capital letter.";
        }
      }

      if (pickedKeys.length < expectedKeys.length) {
        return `You placed ${pickedKeys.length} of ${expectedKeys.length} — make sure you mark every required spot.`;
      }
      if (pickedKeys.length > expectedKeys.length) {
        return `Too many marks placed (${pickedKeys.length}). This sentence only needs ${expectedKeys.length}.`;
      }
      return null;
    }

    case "match_pairs": {
      const map = draft.pairMap ?? {};
      const rightCount = question.correctMap.filter((r, l) => map[l] === r).length;
      if (rightCount > 0) {
        return `You matched ${rightCount}/${question.left.length} correctly — double-check the remaining pairs.`;
      }
      return null;
    }

    case "classify_rows": {
      const map = draft.rowMap ?? {};
      const rightCount = question.rows.filter((row, idx) => map[idx] === row.correctCategory).length;
      if (rightCount > 0) {
        return `Almost! You got ${rightCount}/${question.rows.length} rows right — check the one(s) that switched.`;
      }
      return null;
    }

    case "short_text": {
      const texts = draft.texts ?? [];
      for (let i = 0; i < question.blanks.length; i += 1) {
        const blank = question.blanks[i];
        const raw = cleanSpaces(texts[i] ?? "");
        if (!raw) return `Fill in all ${question.blanks.length} boxes before checking.`;

        // Check missing apostrophe.
        const noAposUser = raw.replace(/'/g, "").toLowerCase();
        const aposMatch = blank.accepted.find(
          (acc) => acc.includes("'") && cleanSpaces(acc).replace(/'/g, "").toLowerCase() === noAposUser
        );
        if (aposMatch && !raw.includes("'")) {
          return `Almost right — don’t forget the apostrophe: "${aposMatch}".`;
        }

        // Check capitalisation / end punctuation for strict sentence rewrites.
        if (blank.caseSensitive) {
          const ciMatch = blank.accepted.find(
            (acc) => cleanSpaces(acc).toLowerCase() === raw.toLowerCase()
          );
          if (ciMatch) {
            return raw[0] !== ciMatch[0]
              ? "Right words — remember the capital letter at the start!"
              : "Right words — check your capital letters!";
          }
          const noPunctMatch = blank.accepted.find(
            (acc) => stripEndPunct(cleanSpaces(acc)).toLowerCase() === stripEndPunct(raw).toLowerCase()
          );
          if (noPunctMatch) {
            const expectedClean = cleanSpaces(noPunctMatch);
            const expectedBody = stripEndPunct(expectedClean);
            const expectedPunct = expectedClean.slice(expectedBody.length);
            const rawBody = stripEndPunct(raw);
            const rawPunct = raw.slice(rawBody.length);
            const caseMatches = expectedBody === rawBody;
            const punctMatches = expectedPunct === rawPunct;
            if (caseMatches && !punctMatches) {
              if (expectedPunct === ".") return "Right words! Don't forget the full stop at the end.";
              if (expectedPunct === "?") return "Right words! Don't forget the question mark at the end.";
              if (expectedPunct === "!") return "Right words! Don't forget the exclamation mark at the end.";
              return "Right words! Check the punctuation at the end.";
            }
            if (!caseMatches && punctMatches) {
              return rawBody[0] !== expectedBody[0]
                ? "Right words — remember the capital letter at the start!"
                : "Right words — check your capital letters!";
            }
            return blank.hintOnCaseOrPunct ?? "Right words — check your capital letter and punctuation at the end!";
          }
        }
      }
      return null;
    }

    case "self_mark":
      return null;
  }
}

export function formatGpsExpectedAnswer(question: GpsQuestion): string {
  switch (question.kind) {
    case "choice":
      return question.options[question.correctIndex];
    case "tap_words":
      return question.correctIndices.map((i) => question.tokens[i].replace(/[.,!?]+$/g, "")).join(", ");
    case "tap_gaps":
      if (question.exactGapLabels) {
        return Object.entries(question.exactGapLabels)
          .map(([g, label]) => `${label} (${question.tokens[Number(g)] ?? "end"})`)
          .join(", ");
      }
      return question.correctGaps
        .map((g) => `${question.symbol} after "${question.tokens[g - 1] ?? ""}"`)
        .join(", ");
    case "match_pairs":
      return question.left.map((l, i) => `${l} → ${question.right[question.correctMap[i]]}`).join(", ");
    case "classify_rows":
      return question.rows.map((r) => question.categories[r.correctCategory]).join(", ");
    case "short_text":
      return question.blanks.map((b) => b.accepted[0]).join(", ");
    case "self_mark":
      return question.markSchemeExamples[0] ?? "See mark scheme";
  }
}

export function formatGpsUserAnswer(question: GpsQuestion, draft: GpsDraft): string {
  switch (question.kind) {
    case "choice":
      return typeof draft.choiceIndex === "number" ? question.options[draft.choiceIndex] : "(blank)";
    case "tap_words":
      return (draft.selectedIndices?.length ?? 0) > 0
        ? draft.selectedIndices!.map((i) => question.tokens[i]?.replace(/[.,!?]+$/g, "") ?? "").join(", ")
        : "(blank)";
    case "tap_gaps": {
      const entries = Object.entries(draft.gapMap ?? {});
      if (entries.length === 0) return "(blank)";
      return entries
        .map(([g, sym]) => `${sym} @ ${question.tokens[Math.max(0, Number(g) - 1)] ?? "start"}`)
        .join(", ");
    }
    case "match_pairs": {
      const map = draft.pairMap ?? {};
      if (Object.keys(map).length === 0) return "(blank)";
      return question.left
        .map((l, i) => `${l} → ${typeof map[i] === "number" ? question.right[map[i]] : "?"}`)
        .join(", ");
    }
    case "classify_rows": {
      const map = draft.rowMap ?? {};
      if (Object.keys(map).length === 0) return "(blank)";
      return question.rows
        .map((_, i) => (typeof map[i] === "number" ? question.categories[map[i]] : "?"))
        .join(", ");
    }
    case "short_text":
    case "self_mark": {
      const joined = (draft.texts ?? []).map((t) => t.trim()).filter(Boolean).join(", ");
      return joined || "(blank)";
    }
  }
}

export function estimateGpsScaledBand(marks: number, maxMarks: number): {
  label: string;
  tone: "mint" | "blue" | "amber";
} {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  if (pct >= 80) {
    return { label: "Greater Depth (110+ guide)", tone: "mint" };
  }
  if (pct >= 54) {
    return { label: "Expected Standard (100+ guide)", tone: "blue" };
  }
  return { label: "Working Towards (<100 guide)", tone: "amber" };
}
