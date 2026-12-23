import { useEffect, useState } from "react";
import {
  getDefaultYearCurriculum,
  getYearCurriculum,
  normalizeCurriculum,
  type SchoolCurriculumMap,
  type YearCurriculumConfig,
} from "../explore/curriculumConfig";
import { isSchoolPortalHost } from "./schoolSession";

const SESSION_KEY = "splive_school_curriculum";

let cachedMap: SchoolCurriculumMap | null = null;
let inflight: Promise<SchoolCurriculumMap | null> | null = null;

function readSessionCache(): SchoolCurriculumMap | null {
  if (cachedMap) return cachedMap;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const normalized = normalizeCurriculum(JSON.parse(raw));
    cachedMap = normalized;
    return normalized;
  } catch {
    return null;
  }
}

function writeSessionCache(map: SchoolCurriculumMap): void {
  cachedMap = map;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors.
  }
}

function fetchSchoolCurriculum(): Promise<SchoolCurriculumMap | null> {
  if (!isSchoolPortalHost()) return Promise.resolve(null);
  if (inflight) return inflight;
  inflight = fetch("/api/school/pupil/me", {
    credentials: "same-origin",
    cache: "no-store",
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { curriculum?: unknown } | null) => {
      if (!data?.curriculum) return null;
      const normalized = normalizeCurriculum(data.curriculum);
      writeSessionCache(normalized);
      return normalized;
    })
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useSchoolCurriculumMap(): SchoolCurriculumMap | null {
  const isSchool = isSchoolPortalHost();
  const [map, setMap] = useState<SchoolCurriculumMap | null>(() =>
    isSchool ? readSessionCache() : null
  );

  useEffect(() => {
    if (!isSchool) return undefined;
    let active = true;
    void fetchSchoolCurriculum().then((next) => {
      if (active && next) setMap(next);
    });
    return () => {
      active = false;
    };
  }, [isSchool]);

  return isSchool ? map : null;
}

export function useSchoolYearCurriculum(year: number): YearCurriculumConfig {
  const isSchool = isSchoolPortalHost();
  const map = useSchoolCurriculumMap();
  return isSchool ? getYearCurriculum(map, year) : getDefaultYearCurriculum(year);
}
