import type { SchoolStatus } from "../school/tenantHost";

export type PilotHealthLevel = "healthy" | "attention" | "at_risk";

export interface PilotHealthInput {
  status: SchoolStatus;
  reachable: boolean;
  dpaAccepted: boolean;
  hasRosterVault: boolean;
  activePupilCount: number;
  activePupils7d: number;
  rounds7d: number;
  pilotExpiresAt: number | null;
  now?: number;
}

export interface PilotHealthResult {
  level: PilotHealthLevel;
  reasons: string[];
}

const DAY_MS = 86_400_000;

export function evaluatePilotHealth(input: PilotHealthInput): PilotHealthResult {
  const now = input.now ?? Date.now();
  const reasons: string[] = [];

  if (input.status === "suspended") {
    return { level: "at_risk", reasons: ["Portal suspended"] };
  }

  if (!input.reachable) {
    return { level: "at_risk", reasons: ["Tenant unreachable"] };
  }

  let level: PilotHealthLevel = "healthy";
  const bump = (target: PilotHealthLevel, reason: string) => {
    reasons.push(reason);
    if (target === "at_risk" || (target === "attention" && level === "healthy")) {
      level = target;
    }
  };

  if (!input.dpaAccepted) {
    bump("at_risk", "DPA not signed");
  }

  if (input.status === "pilot" && input.pilotExpiresAt !== null) {
    const daysLeft = Math.ceil((input.pilotExpiresAt - now) / DAY_MS);
    if (daysLeft < 0) {
      bump("at_risk", `Pilot expired ${Math.abs(daysLeft)}d ago`);
    } else if (daysLeft <= 14) {
      bump("attention", `Pilot ends in ${daysLeft}d`);
    }
  }

  if (!input.hasRosterVault) {
    bump("attention", "Roster vault not set");
  }

  if (input.activePupilCount === 0) {
    bump("attention", "No pupils added");
  } else {
    const weeklyActiveRate = input.activePupils7d / input.activePupilCount;
    if (input.rounds7d === 0) {
      bump("at_risk", "Zero rounds in 7d");
    } else if (weeklyActiveRate < 0.25) {
      bump("attention", `Low 7d usage (${Math.round(weeklyActiveRate * 100)}%)`);
    }
  }

  if (reasons.length === 0) {
    reasons.push("Active & compliant");
  }

  return { level, reasons };
}
