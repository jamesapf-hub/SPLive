import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { QuickMathsApp } from "./quick/QuickMathsApp";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <QuickMathsApp />
    </StrictMode>
  );
}

registerRootServiceWorker();
