import { useEffect, useState } from "react";
import {
  DEFAULT_FEATURE_FLAGS,
  normalizeFeatureFlags,
  type FeatureFlags,
} from "../school/featureFlags";

export interface PupilAssignedTask {
  id: string;
  title: string;
  subject: string;
  skillId: string;
  targetRounds: number;
  completedRounds: number;
  done: boolean;
  weekStartIso: string;
  dueIso: string | null;
}

declare global {
  interface Window {
    __spliveFeatureFlags?: FeatureFlags;
    __spliveAssignedTasks?: PupilAssignedTask[];
  }
}

export function setActiveFeatureFlags(raw: unknown): FeatureFlags {
  const next = normalizeFeatureFlags(raw);
  if (typeof window !== "undefined") {
    window.__spliveFeatureFlags = next;
    window.dispatchEvent(new CustomEvent("splive-school-flags", { detail: next }));
  }
  return next;
}

export function getActiveFeatureFlags(): FeatureFlags {
  if (typeof window === "undefined") return { ...DEFAULT_FEATURE_FLAGS };
  return window.__spliveFeatureFlags ?? { ...DEFAULT_FEATURE_FLAGS };
}

export function setActiveAssignedTasks(tasks: PupilAssignedTask[]): void {
  if (typeof window !== "undefined") {
    window.__spliveAssignedTasks = tasks;
    window.dispatchEvent(new CustomEvent("splive-school-tasks", { detail: tasks }));
  }
}

export function getActiveAssignedTasks(): PupilAssignedTask[] {
  if (typeof window === "undefined") return [];
  return window.__spliveAssignedTasks ?? [];
}

export function useSchoolFeatureFlags(): FeatureFlags {
  const [flags, setFlags] = useState<FeatureFlags>(() => getActiveFeatureFlags());
  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<FeatureFlags>).detail;
      setFlags(detail ?? getActiveFeatureFlags());
    };
    window.addEventListener("splive-school-flags", onChange);
    return () => window.removeEventListener("splive-school-flags", onChange);
  }, []);
  return flags;
}

export function useSchoolAssignedTasks(): PupilAssignedTask[] {
  const [tasks, setTasks] = useState<PupilAssignedTask[]>(() => getActiveAssignedTasks());
  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<PupilAssignedTask[]>).detail;
      setTasks(Array.isArray(detail) ? detail : getActiveAssignedTasks());
    };
    window.addEventListener("splive-school-tasks", onChange);
    return () => window.removeEventListener("splive-school-tasks", onChange);
  }, []);
  return tasks;
}
