import { YearHubLayout, type YearHubItem } from "../shared/YearHubLayout";

const BLAST_HUB_ITEMS: YearHubItem[] = [
  { year: 0, href: "/blast/reception/", summary: "Bonds to 10 & phonics" },
  { year: 1, href: "/blast/year-1/", summary: "Bonds & phonics" },
  { year: 2, href: "/blast/year-2/", summary: "Time & 2×/5×/10×" },
  { year: 3, href: "/blast/year-3/", summary: "Tables & spelling" },
  { year: 4, href: "/blast/year-4/", summary: "1–12× & spelling" },
  { year: 5, href: "/blast/year-5/", summary: "Arithmetic & spelling" },
  { year: 6, href: "/blast/year-6/", summary: "Arithmetic & SPaG" },
];

export function BlastHubPage() {
  return (
    <YearHubLayout
      title="5-Min Blast"
      ariaLabel="5-Min Blast year groups"
      items={BLAST_HUB_ITEMS}
      customLinkSubject="blast"
    />
  );
}
