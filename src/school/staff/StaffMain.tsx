import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StaffApp } from "./StaffApp";
import "./staff.css";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <StaffApp />
    </StrictMode>
  );
}
