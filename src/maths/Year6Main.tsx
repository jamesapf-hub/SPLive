import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { Year6App } from "./year6/Year6App";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <Year6App />
    </StrictMode>
  );
}

registerRootServiceWorker();
