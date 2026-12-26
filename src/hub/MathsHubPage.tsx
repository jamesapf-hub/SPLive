import { YearHubLayout, type YearHubItem } from "../shared/YearHubLayout";

const MATHS_HUB_ITEMS: YearHubItem[] = [
  { year: 0, href: "/maths/reception/", summary: "Bonds to 10, doubles & ±" },
  { year: 1, href: "/maths/year-1/", summary: "Bonds to 20 & o'clock" },
  { year: 2, href: "/maths/year-2/", summary: "Time & 2×/5×/10×" },
  { year: 3, href: "/maths/year-3/", summary: "2, 3, 4, 5, 8, 10× & ÷" },
  { year: 4, href: "/maths/year-4/", summary: "1–12× tables, fractions & time" },
  { year: 5, href: "/maths/year-5/", summary: "Arithmetic & fractions" },
  { year: 6, href: "/maths/year-6/", summary: "Arithmetic, fractions, ratio & algebra" },
];

export function MathsHubPage() {
  return (
    <YearHubLayout
      title="Numbers"
      ariaLabel="Numbers year groups"
      items={MATHS_HUB_ITEMS}
      customLinkSubject="tables"
    />
  );
}
