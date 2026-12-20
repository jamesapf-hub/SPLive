import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../../shared/registerSw";
import type { PrimaryYear } from "../../shared/yearMeta";
import { YearMathsHub } from "./YearMathsHub";
import "../../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  const n = Number(rootEl.dataset.fixedYear);
  const year = (Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1) as PrimaryYear;
  createRoot(rootEl).render(
    <StrictMode>
      <YearMathsHub year={year} />
    </StrictMode>
  );
}

registerRootServiceWorker();
