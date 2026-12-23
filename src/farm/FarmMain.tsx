import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { mountPupilGate } from "../school/pupil/mountPupilGate";
import { isSchoolPortalHost } from "../shared/schoolSession";
import { FarmApp } from "./FarmApp";
import "../shared/styles.css";
import "./farm.css";

if (!isSchoolPortalHost()) {
  window.location.replace("/");
} else {
  mountPupilGate();
  const rootEl = document.getElementById("root");
  if (rootEl) {
    createRoot(rootEl).render(
      <StrictMode>
        <FarmApp />
      </StrictMode>
    );
  }
}
