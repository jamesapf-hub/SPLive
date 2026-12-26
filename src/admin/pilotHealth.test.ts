import { describe, expect, it } from "vitest";
import { evaluatePilotHealth } from "./pilotHealth";

const NOW = Date.UTC(2026, 11, 26, 9, 0, 0);

describe("evaluatePilotHealth", () => {
  it("marks healthy when active, DPA signed, vault set, and usage strong", () => {
    const res = evaluatePilotHealth({
      status: "pilot",
      reachable: true,
      dpaAccepted: true,
      hasRosterVault: true,
      activePupilCount: 24,
      activePupils7d: 18,
      rounds7d: 90,
      pilotExpiresAt: NOW + 30 * 86_400_000,
      now: NOW,
    });
    expect(res.level).toBe("healthy");
  });

  it("flags attention when pilot is expiring soon or 7d usage is low", () => {
    const res = evaluatePilotHealth({
      status: "pilot",
      reachable: true,
      dpaAccepted: true,
      hasRosterVault: true,
      activePupilCount: 20,
      activePupils7d: 2,
      rounds7d: 3,
      pilotExpiresAt: NOW + 7 * 86_400_000,
      now: NOW,
    });
    expect(res.level).toBe("attention");
    expect(res.reasons.some((r) => r.includes("Pilot ends in 7d"))).toBe(true);
    expect(res.reasons.some((r) => r.includes("Low 7d usage"))).toBe(true);
  });

  it("flags at_risk when DPA is unsigned, unreachable, or zero rounds with pupils", () => {
    expect(
      evaluatePilotHealth({
        status: "active",
        reachable: false,
        dpaAccepted: true,
        hasRosterVault: true,
        activePupilCount: 20,
        activePupils7d: 10,
        rounds7d: 20,
        pilotExpiresAt: null,
        now: NOW,
      }).level
    ).toBe("at_risk");

    expect(
      evaluatePilotHealth({
        status: "pilot",
        reachable: true,
        dpaAccepted: false,
        hasRosterVault: true,
        activePupilCount: 20,
        activePupils7d: 0,
        rounds7d: 0,
        pilotExpiresAt: null,
        now: NOW,
      }).level
    ).toBe("at_risk");
  });
});
