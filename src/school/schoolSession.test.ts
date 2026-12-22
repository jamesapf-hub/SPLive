import { afterEach, describe, expect, it, vi } from "vitest";
import { formatSkillLabel, sanitizeSkillId } from "../shared/curriculumSkills";
import {
  clearMemoryQueueForTests,
  flushQueuedBatches,
  isSchoolPortalHost,
  recordSkillBatch,
} from "../shared/schoolSession";

describe("curriculumSkills & schoolSession", () => {
  afterEach(() => {
    clearMemoryQueueForTests();
    vi.unstubAllGlobals();
  });

  it("formats curriculum skill IDs for heatmaps and sanitises raw tokens", () => {
    expect(formatSkillLabel("mtc.table.7")).toBe("7× Table");
    expect(formatSkillLabel("maths.y4.fractions")).toBe("Y4 Fractions");
    expect(formatSkillLabel("words.y5.test")).toBe("Y5 Spelling Test");
    expect(formatSkillLabel("blast.y0.daily")).toBe("Rec Blast Daily");
    expect(formatSkillLabel("gps.y6.verbs")).toBe("Y6 GPS Verbs");
    expect(formatSkillLabel("phonics.rec_phase2")).toBe("Phonics Rec Phase2");
    expect(formatSkillLabel("reading.y3_fiction")).toBe("Reading Y3 Fiction");
    expect(sanitizeSkillId("Y4 / Time & Money!")).toBe("y4_time_money");
  });

  it("is a strict zero-op on learn.splive.uk (zero fetch calls, zero queueing)", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("window", {
      location: { hostname: "learn.splive.uk" },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal("fetch", fetchSpy);

    expect(isSchoolPortalHost()).toBe(false);
    recordSkillBatch({
      subject: "mtc",
      yearGroup: 4,
      skillId: "mtc.table.7",
      mode: "practice",
      correct: 8,
      total: 10,
    });
    const res = await flushQueuedBatches(fetchSpy);
    expect(res).toEqual({ sent: 0, remaining: 0 });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("queues batches offline on learn-134567.splive.uk and flushes once Wi-Fi returns", async () => {
    vi.stubGlobal("window", {
      location: { hostname: "learn-134567.splive.uk" },
      dispatchEvent: vi.fn(),
    });

    // Offline attempt fails first
    const offlineFetch = vi.fn().mockRejectedValueOnce(new Error("Offline"));
    vi.stubGlobal("fetch", offlineFetch);

    expect(isSchoolPortalHost()).toBe(true);
    recordSkillBatch({
      subject: "maths",
      yearGroup: 4,
      skillId: "maths.y4.fractions",
      mode: "practice",
      correct: 7,
      total: 10,
    });
    await new Promise((r) => setTimeout(r, 10));

    // When Wi-Fi returns, flush succeeds and clears queue
    const onlineFetch = vi.fn().mockResolvedValueOnce(
      Response.json({ accepted: 1, duplicates: 0 })
    );
    const flushed = await flushQueuedBatches(onlineFetch);
    expect(flushed).toEqual({ sent: 1, remaining: 0 });
    expect(onlineFetch).toHaveBeenCalledTimes(1);

    // Subsequent flush sends nothing
    const empty = await flushQueuedBatches(onlineFetch);
    expect(empty).toEqual({ sent: 0, remaining: 0 });
  });
});
