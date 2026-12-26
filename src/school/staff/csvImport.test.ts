import { describe, expect, it } from "vitest";
import { normalizeYearGroup, parseMisCsv } from "./csvImport";

describe("MIS CSV Import parser", () => {
  it("normalizes UK year groups including Reception", () => {
    expect(normalizeYearGroup("Reception")).toBe(0);
    expect(normalizeYearGroup("R")).toBe(0);
    expect(normalizeYearGroup("Year 4")).toBe(4);
    expect(normalizeYearGroup("Y6")).toBe(6);
    expect(normalizeYearGroup("3")).toBe(3);
    expect(normalizeYearGroup("Year 9")).toBeNull();
  });

  it("parses Arbor / SIMS style quoted CSV with BOM", () => {
    const csv = `\uFEFFLegal Forename,Legal Surname,Year Group,Reg Group\r\n"Amira","Khan",Year 4,4A\r\nLeo,O'Connor,Reception,Oak\r\nBadRow,,Year 9,9X\r\n`;
    const result = parseMisCsv(csv);
    expect(result.pupils).toEqual([
      { displayName: "Amira Khan", classLabel: "4A", yearGroup: 4 },
      { displayName: "Leo O'Connor", classLabel: "Oak", yearGroup: 0 },
    ]);
    expect(result.skippedRows).toBe(1);
    expect(result.classes).toHaveLength(2);
  });

  it("parses Bromcom Full Name + Class columns", () => {
    const csv = `Full Name,Class\nSamira Patel,Y5 Oak\nNoah Green,Y5 Oak\n`;
    const result = parseMisCsv(csv);
    expect(result.pupils).toHaveLength(2);
    expect(result.pupils[0]).toMatchObject({
      displayName: "Samira Patel",
      yearGroup: 5,
      classLabel: "Y5 Oak",
    });
  });
});
