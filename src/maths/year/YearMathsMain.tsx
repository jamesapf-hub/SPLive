import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../../shared/registerSw";
import type { SchoolYear } from "../../shared/yearMeta";
import { YearMathsHub } from "./YearMathsHub";
import "../../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  const raw = rootEl.dataset.fixedYear?.trim();
  const n = raw !== undefined && raw !== "" ? Number(raw) : NaN;
  const year = (Number.isInteger(n) && n >= 0 && n <= 6 ? n : 1) as SchoolYear;
  createRoot(rootEl).render(
    <StrictMode>
      <YearMathsHub year={year} />
    </StrictMode>
  );
}

registerRootServiceWorker();
