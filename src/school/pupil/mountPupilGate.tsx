import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PupilGateOverlay } from "./PupilGateOverlay";

const CONTAINER_ID = "splive-pupil-gate";

export function mountPupilGate(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(CONTAINER_ID)) return;

  const el = document.createElement("div");
  el.id = CONTAINER_ID;
  document.body.appendChild(el);
  createRoot(el).render(
    <StrictMode>
      <PupilGateOverlay />
    </StrictMode>
  );
}
