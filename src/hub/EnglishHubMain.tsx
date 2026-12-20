import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerRootServiceWorker } from "../shared/registerSw";
import { YearHubLayout, type YearHubItem } from "../shared/YearHubLayout";
import "../shared/styles.css";

const ENGLISH_HUB_ITEMS: YearHubItem[] = [
  { year: 1, href: "/words/year-1/", summary: "Phonics screening check" },
  { year: 2, href: "/words/year-2/", summary: "Common exception words" },
  { year: 3, href: "/words/year-3/", summary: "Year 3 spelling & audio" },
  { year: 4, href: "/words/year-4/", summary: "Year 4 spelling & audio" },
  { year: 5, href: "/words/year-5/", summary: "Year 5 spelling & audio" },
  { year: 6, href: "/words/year-6/", summary: "Spelling, SPaG & reading" },
];

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <YearHubLayout
        title="Words"
        ariaLabel="Words year groups"
        items={ENGLISH_HUB_ITEMS}
      />
    </StrictMode>
  );
}

registerRootServiceWorker();
