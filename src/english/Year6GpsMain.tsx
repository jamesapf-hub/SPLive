import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { Year6GpsApp } from "./gps/Year6GpsApp";
import "../shared/styles.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <Year6GpsApp />
    </StrictMode>
  );
}

registerRootServiceWorker();
