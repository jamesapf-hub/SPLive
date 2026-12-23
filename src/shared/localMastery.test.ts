import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLocalMastery,
  getLocalMasterySummary,
  getWeakLocalSkills,
  recordLocalMastery,
} from "./localMastery";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("localMastery", () => {
  beforeEach(() => {
    const store = createMemoryStorage();
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: store },
      configurable: true,
    });
    clearLocalMastery();
  });

  it("identifies weak skills below 80% accuracy and supports reset", () => {
    recordLocalMastery(4, "table_7", "7× table", false);
    recordLocalMastery(4, "table_7", "7× table", false);
    recordLocalMastery(4, "table_2", "2× table", true);
    recordLocalMastery(4, "table_2", "2× table", true);
    recordLocalMastery(4, "time", "Time", false);
    recordLocalMastery(4, "time", "Time", true);

    const weak = getWeakLocalSkills(4, 3);
    expect(weak.map((w) => w.key)).toEqual(["table_7", "time"]);
    expect(getLocalMasterySummary(4).length).toBe(3);

    clearLocalMastery(4);
    expect(getWeakLocalSkills(4)).toEqual([]);
  });
});
