import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import type { SchoolYear } from "../shared/yearMeta";
import { YearWordsHub } from "./YearWordsHub";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  const raw = rootEl.dataset.fixedYear?.trim();
  const n = raw !== undefined && raw !== "" ? Number(raw) : NaN;
  const year = (Number.isInteger(n) && n >= 0 && n <= 6 ? n : 3) as SchoolYear;
  createRoot(rootEl).render(
    <StrictMode>
      <YearWordsHub year={year} />
    </StrictMode>
  );
}

registerRootServiceWorker();
