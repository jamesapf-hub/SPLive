import { describe, expect, it } from "vitest";
import { formatSpokenQuestion, getReadSpeedRate, nextReadSpeed } from "./a11y";

describe("a11y Read Aloud helpers", () => {
  it("prepends the question number and speaks maths symbols naturally", () => {
    expect(formatSpokenQuestion("1 + ? = 20", 5)).toBe("Question 5. 1 plus what number equals 20");
    expect(formatSpokenQuestion("3/4 + 1/2 =", 2)).toBe("Question 2. 3 over 4 plus 1 over 2 equals");
    expect(formatSpokenQuestion("Which word is a noun?", 7)).toBe("Question 7. Which word is a noun?");
    expect(formatSpokenQuestion("8 × 7 =")).toBe("8 times 7 equals");
    expect(formatSpokenQuestion("£2.50 + 50p")).toBe("2 pounds 50 plus 50 pence");
    expect(formatSpokenQuestion("Angle is 45° and 12 cm")).toBe("Angle is 45 degrees and 12 centimetres");
    expect(formatSpokenQuestion("3:30 on the clock")).toBe("half past 3 on the clock");
  });

  it("cycles reading speed slow -> normal -> fast -> slow with ordered rates", () => {
    expect(nextReadSpeed("slow")).toBe("normal");
    expect(nextReadSpeed("normal")).toBe("fast");
    expect(nextReadSpeed("fast")).toBe("slow");
    expect(getReadSpeedRate("slow")).toBeLessThan(getReadSpeedRate("normal"));
    expect(getReadSpeedRate("normal")).toBeLessThan(getReadSpeedRate("fast"));
  });
});
