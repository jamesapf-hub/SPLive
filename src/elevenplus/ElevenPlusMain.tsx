import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { ElevenPlusApp } from "./ElevenPlusApp";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ElevenPlusApp />
    </StrictMode>
  );
}

registerRootServiceWorker();
