import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import type { PrimaryYear } from "../shared/yearMeta";
import { YearWordsHub } from "./YearWordsHub";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  const n = Number(rootEl.dataset.fixedYear);
  const year = (Number.isInteger(n) && n >= 1 && n <= 6 ? n : 3) as PrimaryYear;
  createRoot(rootEl).render(
    <StrictMode>
      <YearWordsHub year={year} />
    </StrictMode>
  );
}

registerRootServiceWorker();
