import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { PhonicsApp } from "./phonics/PhonicsApp";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <PhonicsApp />
    </StrictMode>
  );
}

registerRootServiceWorker();
