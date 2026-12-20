import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { BlastHubPage } from "./BlastHubPage";
import { DailyBlastApp } from "./DailyBlastApp";
import type { BlastYear } from "./blastBuilder";
import "../shared/styles.css";

function parseYear(raw: string | null | undefined): BlastYear | undefined {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? (n as BlastYear) : undefined;
}

const rootEl = document.getElementById("root");
if (rootEl) {
  const fixedYear = parseYear(rootEl.dataset.fixedYear);
  const queryYear = parseYear(new URLSearchParams(window.location.search).get("year"));
  const resolvedYear = fixedYear ?? queryYear;
  createRoot(rootEl).render(
    <StrictMode>
      {resolvedYear ? <DailyBlastApp fixedYear={resolvedYear} /> : <BlastHubPage />}
    </StrictMode>
  );
}

registerRootServiceWorker();
