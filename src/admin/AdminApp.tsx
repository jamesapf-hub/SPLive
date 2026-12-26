import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ALL_STAFF_AUTH_MODES,
  type StaffAuthMode,
} from "../school/tenantHost";
import { AdminDemoView } from "./AdminDemoView";
import { AdminMatsView } from "./AdminMatsView";
import { AdminOverviewView } from "./AdminOverviewView";
import { AdminSidebar } from "./AdminSidebar";
import { SchoolSettingsDrawer } from "./SchoolSettingsDrawer";
import { TenantDiagnosticsModal } from "./TenantDiagnosticsModal";
import { WelcomePackModal } from "./WelcomePackModal";
import {
  AuditLogView,
  BreakGlassLoginView,
  DemoBannerStrip,
  ProvisionSchoolView,
  SchoolsView,
} from "./AdminViews";
import type { FeatureFlagKey, FeatureFlags } from "../school/featureFlags";
import {
  formatDateTime,
  formatDemoPackText,
  isPlainPrimaryClick,
  type AdminOverviewData,
  type AdminView,
  type AuditEntry,
  type DemoCredentialsBanner,
  type DemoPackRecord,
  type MatRecord,
  type SchoolDiagnostics,
  type SchoolRecord,
  type SchoolSummary,
  type SetupLinkBanner,
  type StatusFilter,
  type ThemePreference,
} from "./adminTypes";

const THEME_STORAGE_KEY = "splive_admin_theme";
const SIDEBAR_STORAGE_KEY = "splive_admin_sidebar_collapsed";

const VIEW_TITLES: Record<AdminView, string> = {
  overview: "Overview",
  schools: "Schools",
  mats: "MATs",
  demo: "Demo",
  new: "Provision School",
  audit: "Audit Log",
};

function readInitialRoute(): {
  view: AdminView;
  status: StatusFilter;
  query: string;
} {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get("view");
  const view: AdminView =
    rawView === "schools" ||
    rawView === "mats" ||
    rawView === "demo" ||
    rawView === "new" ||
    rawView === "audit"
      ? rawView
      : "overview";
  const rawStatus = params.get("status");
  const status: StatusFilter =
    rawStatus === "pilot" || rawStatus === "active" || rawStatus === "suspended"
      ? rawStatus
      : "all";
  const query = params.get("q") ?? "";
  return { view, status, query };
}

function buildUrl(
  pathname: string,
  view: AdminView,
  status: StatusFilter,
  query: string
): string {
  const params = new URLSearchParams();
  if (view !== "overview") params.set("view", view);
  if (view === "schools" && status !== "all") params.set("status", status);
  if (view !== "new" && view !== "overview" && view !== "demo" && query.trim()) {
    params.set("q", query.trim());
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function readStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // Ignore storage access errors.
  }
  return "system";
}

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data.error) return data.error;
  } catch {
    // Fallback to HTTP status text.
  }
  return `Request failed (${res.status})`;
}

function SearchIcon() {
  return (
    <svg className="admin-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </svg>
  );
}

export function AdminApp() {
  const pathname = window.location.pathname;
  const isBreakGlassMode = pathname.startsWith("/breakglass");
  const apiBase = isBreakGlassMode ? "/breakglass/api/admin" : "/api/admin";

  const [initialRoute] = useState(readInitialRoute);
  const [activeView, setActiveView] = useState<AdminView>(initialRoute.view);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialRoute.status);
  const [searchQuery, setSearchQuery] = useState<string>(initialRoute.query);
  const [theme, setTheme] = useState<ThemePreference>(readStoredTheme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readStoredCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [operatorEmail, setOperatorEmail] = useState<string>("");
  const [authMode, setAuthMode] = useState<"access" | "breakglass" | null>(null);
  const [breakGlassExpiresAt, setBreakGlassExpiresAt] = useState<number | null>(null);
  const [needsBreakGlassLogin, setNeedsBreakGlassLogin] = useState<boolean>(false);
  const [bgPassword, setBgPassword] = useState<string>("");
  const [bgTotp, setBgTotp] = useState<string>("");
  const [bgSubmitting, setBgSubmitting] = useState<boolean>(false);

  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [mats, setMats] = useState<MatRecord[]>([]);
  const [demos, setDemos] = useState<DemoPackRecord[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [creatingDemo, setCreatingDemo] = useState<boolean>(false);
  const [summaries, setSummaries] = useState<Record<string, SchoolSummary>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [busyCode, setBusyCode] = useState<string>("");
  const [setupBanner, setSetupBanner] = useState<SetupLinkBanner | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [demoBanner, setDemoBanner] = useState<DemoCredentialsBanner | null>(null);
  const [demoCopied, setDemoCopied] = useState<boolean>(false);

  // Create form state
  const [newCode, setNewCode] = useState<string>("");
  const [newDisplayName, setNewDisplayName] = useState<string>("");
  const [newMatId, setNewMatId] = useState<string>("");
  const [newPilotExpiry, setNewPilotExpiry] = useState<string>("");
  const [newStatus, setNewStatus] = useState<"pilot" | "active">("pilot");
  const [newMaxPupils, setNewMaxPupils] = useState<string>("600");
  const [newAuthModes, setNewAuthModes] = useState<StaffAuthMode[]>([...ALL_STAFF_AUTH_MODES]);
  const [creating, setCreating] = useState<boolean>(false);

  // Wave 2 modals state
  const [settingsSchool, setSettingsSchool] = useState<SchoolRecord | null>(null);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [welcomeSchool, setWelcomeSchool] = useState<SchoolRecord | null>(null);
  const [diagSchoolCode, setDiagSchoolCode] = useState<string | null>(null);
  const [diagData, setDiagData] = useState<SchoolDiagnostics | null>(null);
  const [diagLoading, setDiagLoading] = useState<boolean>(false);
  const [diagError, setDiagError] = useState<string>("");

  // Support session state
  const [supportTarget, setSupportTarget] = useState<string | null>(null);
  const [supportReason, setSupportReason] = useState<string>("");
  const [supportBreakGlass, setSupportBreakGlass] = useState<boolean>(false);
  const [supportNeedsBreakGlass, setSupportNeedsBreakGlass] = useState<boolean>(false);

  // Apply theme preference to <html>
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark =
        theme === "dark" || (theme === "system" && Boolean(media?.matches));
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
    if (theme === "system" && media) {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [theme]);

  // Persist sidebar collapse preference
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? "1" : "0");
    } catch {
      // Ignore storage errors.
    }
  }, [sidebarCollapsed]);

  // Sync browser Back/Forward
  useEffect(() => {
    const onPopState = () => {
      const next = readInitialRoute();
      setActiveView(next.view);
      setStatusFilter(next.status);
      setSearchQuery(next.query);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Keep browser tab title synced
  useEffect(() => {
    if (isBreakGlassMode && needsBreakGlassLogin) {
      document.title = "Break-Glass Login — SPLive Operator";
      return;
    }
    document.title = `${VIEW_TITLES[activeView]} — SPLive Operator`;
  }, [activeView, isBreakGlassMode, needsBreakGlassLogin]);

  const navigateView = useCallback(
    (nextView: AdminView, nextStatus?: StatusFilter) => {
      const resolvedStatus = nextStatus ?? (nextView === "schools" ? statusFilter : "all");
      const resolvedQuery = nextView === "new" ? "" : searchQuery;
      setActiveView(nextView);
      if (nextView === "schools") setStatusFilter(resolvedStatus);
      if (nextView === "new") setSearchQuery("");
      const nextUrl = buildUrl(pathname, nextView, resolvedStatus, resolvedQuery);
      if (nextUrl !== window.location.pathname + window.location.search) {
        window.history.pushState(null, "", nextUrl);
      }
    },
    [pathname, searchQuery, statusFilter]
  );

  const handleStatusChange = useCallback(
    (nextStatus: StatusFilter) => {
      setStatusFilter(nextStatus);
      const nextUrl = buildUrl(pathname, "schools", nextStatus, searchQuery);
      window.history.replaceState(null, "", nextUrl);
    },
    [pathname, searchQuery]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      const nextUrl = buildUrl(pathname, activeView, statusFilter, value);
      window.history.replaceState(null, "", nextUrl);
    },
    [activeView, pathname, statusFilter]
  );

  const buildViewHref = useCallback(
    (view: AdminView) => buildUrl(pathname, view, view === "schools" ? statusFilter : "all", ""),
    [pathname, statusFilter]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (isBreakGlassMode) {
        const meRes = await fetch(`${apiBase}/me`, { cache: "no-store" });
        if (meRes.status === 401) {
          setNeedsBreakGlassLogin(true);
          setOperatorEmail("");
          setAuthMode(null);
          setBreakGlassExpiresAt(null);
          return;
        }
        if (meRes.status === 501) {
          setNeedsBreakGlassLogin(true);
          setError(await readErrorMessage(meRes));
          return;
        }
        if (!meRes.ok) throw new Error(await readErrorMessage(meRes));
        const [listRes, ovRes, demosRes] = await Promise.all([
          fetch(`${apiBase}/schools`, { cache: "no-store" }),
          fetch(`${apiBase}/overview`, { cache: "no-store" }),
          fetch(`${apiBase}/demos`, { cache: "no-store" }),
        ]);
        if (listRes.status === 401) {
          setNeedsBreakGlassLogin(true);
          return;
        }
        if (!listRes.ok) throw new Error(await readErrorMessage(listRes));

        const meData = (await meRes.json()) as {
          email: string;
          authMode?: "access" | "breakglass";
          expiresAt?: number;
        };
        const listData = (await listRes.json()) as {
          schools: SchoolRecord[];
          mats?: MatRecord[];
          auditLog: AuditEntry[];
        };
        const ovData = ovRes.ok ? ((await ovRes.json()) as AdminOverviewData) : null;
        const demosData = demosRes.ok
          ? ((await demosRes.json()) as { demos: DemoPackRecord[] })
          : { demos: [] };
        setNeedsBreakGlassLogin(false);
        setOperatorEmail(meData.email);
        setAuthMode(meData.authMode ?? "breakglass");
        setBreakGlassExpiresAt(meData.expiresAt ?? null);
        setSchools(listData.schools);
        setMats(listData.mats ?? []);
        setAuditLog(listData.auditLog);
        setOverview(ovData);
        setDemos(demosData.demos);
        return;
      }

      const [meRes, listRes, ovRes, demosRes] = await Promise.all([
        fetch(`${apiBase}/me`, { cache: "no-store" }),
        fetch(`${apiBase}/schools`, { cache: "no-store" }),
        fetch(`${apiBase}/overview`, { cache: "no-store" }),
        fetch(`${apiBase}/demos`, { cache: "no-store" }),
      ]);
      if (!meRes.ok) throw new Error(await readErrorMessage(meRes));
      if (!listRes.ok) throw new Error(await readErrorMessage(listRes));

      const meData = (await meRes.json()) as {
        email: string;
        authMode?: "access" | "breakglass";
        expiresAt?: number;
      };
      const listData = (await listRes.json()) as {
        schools: SchoolRecord[];
        mats?: MatRecord[];
        auditLog: AuditEntry[];
      };
      const ovData = ovRes.ok ? ((await ovRes.json()) as AdminOverviewData) : null;
      const demosData = demosRes.ok
        ? ((await demosRes.json()) as { demos: DemoPackRecord[] })
        : { demos: [] };
      setOperatorEmail(meData.email);
      setAuthMode(meData.authMode ?? "access");
      setBreakGlassExpiresAt(meData.expiresAt ?? null);
      setSchools(listData.schools);
      setMats(listData.mats ?? []);
      setAuditLog(listData.auditLog);
      setOverview(ovData);
      setDemos(demosData.demos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load operator console.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, isBreakGlassMode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleBreakGlassLoginSubmit(event: FormEvent) {
    event.preventDefault();
    setBgSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: bgPassword,
          totpCode: bgTotp.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      setBgPassword("");
      setBgTotp("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Break-glass sign-in failed.");
    } finally {
      setBgSubmitting(false);
    }
  }

  async function handleBreakGlassLogout() {
    setError("");
    try {
      await fetch(`${apiBase}/logout`, { method: "POST" });
    } finally {
      setOperatorEmail("");
      setAuthMode(null);
      setBreakGlassExpiresAt(null);
      setSchools([]);
      setAuditLog([]);
      setSummaries({});
      setSetupBanner(null);
      setNeedsBreakGlassLogin(true);
    }
  }

  function toggleAuthMode(mode: StaffAuthMode) {
    setNewAuthModes((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode]
    );
  }

  async function handleCreateSchool(event: FormEvent) {
    event.preventDefault();
    if (newAuthModes.length === 0) {
      setError("Select at least one staff login mode.");
      return;
    }
    setCreating(true);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode.trim() || undefined,
          displayName: newDisplayName.trim() || undefined,
          matId: newMatId || undefined,
          pilotExpiresAt: newPilotExpiry
            ? new Date(`${newPilotExpiry}T23:59:59Z`).getTime()
            : undefined,
          status: newStatus,
          maxPupils: Number(newMaxPupils),
          authModes: newAuthModes,
        }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as {
        school: SchoolRecord;
        setupUrl: string;
        inviteExpiresAt: number;
      };
      setSetupBanner({
        code: data.school.code,
        setupUrl: data.setupUrl,
        expiresAt: data.inviteExpiresAt,
      });
      setNewCode("");
      setNewDisplayName("");
      setNewMatId("");
      setNewPilotExpiry("");
      navigateView("schools", "all");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create school.");
    } finally {
      setCreating(false);
    }
  }

  async function handleLoadSummary(code: string) {
    setBusyCode(code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${code}/summary`, { cache: "no-store" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const summary = (await res.json()) as SchoolSummary;
      setSummaries((prev) => ({ ...prev, [code]: summary }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tenant counts.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleNewInvite(code: string) {
    setBusyCode(code);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools/${code}/invite`, { method: "POST" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as { setupUrl: string; inviteExpiresAt: number };
      setSetupBanner({
        code,
        setupUrl: data.setupUrl,
        expiresAt: data.inviteExpiresAt,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create setup invite.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleSaveSchoolSettings(
    code: string,
    payload: {
      displayName: string | null;
      matId: string | null;
      pilotExpiresAt: number | null;
      featureFlags: FeatureFlags;
    }
  ) {
    setSavingSettings(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      setSettingsSchool(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save school settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleOpenDiagnostics(code: string) {
    setDiagSchoolCode(code);
    setDiagData(null);
    setDiagError("");
    setDiagLoading(true);
    try {
      const res = await fetch(`${apiBase}/schools/${code}/diagnostics`, { cache: "no-store" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as SchoolDiagnostics;
      setDiagData(data);
    } catch (err) {
      setDiagError(err instanceof Error ? err.message : "Diagnostics failed.");
    } finally {
      setDiagLoading(false);
    }
  }

  async function handleCreateMat(name: string, notes: string) {
    setError("");
    const res = await fetch(`${apiBase}/mats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, notes: notes || undefined }),
    });
    if (!res.ok) {
      setError(await readErrorMessage(res));
      return;
    }
    await loadData();
  }

  async function handleDeleteMat(id: string, name: string) {
    if (!window.confirm(`Delete MAT "${name}"? Member schools will become independent.`)) return;
    setError("");
    const res = await fetch(`${apiBase}/mats/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError(await readErrorMessage(res));
      return;
    }
    await loadData();
  }

  async function handleMatBulkUpdate(
    matId: string,
    payload: { featureFlags?: Partial<Record<FeatureFlagKey, boolean>>; pilotExpiresAt?: number | null }
  ) {
    setError("");
    const res = await fetch(`${apiBase}/mats/${matId}/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError(await readErrorMessage(res));
      return;
    }
    await loadData();
  }

  async function handleToggleSuspend(school: SchoolRecord) {
    const nextStatus = school.status === "suspended" ? "active" : "suspended";
    setBusyCode(school.code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${school.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update school status.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleWipeSchool(code: string) {
    const typed = window.prompt(
      `GDPR Wipe permanently deletes School ${code}'s isolated database and registry record.\n\nType ${code} to confirm:`
    );
    if (typed === null) return;
    if (typed.trim() !== code) {
      setError(`Wipe cancelled: entered value did not match ${code}.`);
      return;
    }
    setBusyCode(code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${code}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmCode: code }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      setSummaries((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      if (setupBanner?.code === code) setSetupBanner(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to wipe school.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleStartSupport(event: FormEvent) {
    event.preventDefault();
    if (!supportTarget) return;
    setBusyCode(supportTarget);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools/${supportTarget}/support-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: supportReason.trim(),
          breakGlass: supportBreakGlass,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        supportUrl?: string;
        expiresAt?: number;
        error?: string;
        requiresBreakGlass?: boolean;
      } | null;
      if (!res.ok || !data?.supportUrl) {
        if (data?.requiresBreakGlass) {
          setSupportNeedsBreakGlass(true);
        }
        setError(data?.error ?? `Support session failed (${res.status})`);
        return;
      }
      setSetupBanner({
        code: supportTarget,
        setupUrl: data.supportUrl,
        expiresAt: data.expiresAt ?? Date.now() + 30 * 60_000,
        label: `Audited Support Session for School ${supportTarget}`,
      });
      setSupportTarget(null);
      setSupportReason("");
      setSupportBreakGlass(false);
      setSupportNeedsBreakGlass(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create support session.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleCopySetupUrl() {
    if (!setupBanner) return;
    try {
      await navigator.clipboard.writeText(setupBanner.setupUrl);
      setCopied(true);
    } catch {
      setError("Clipboard copy failed. Please copy the link manually.");
    }
  }

  async function handleSeedDemo(code: string) {
    const ok = window.confirm(
      `Load fictional demo data into Pilot School ${code}?\n\nThis creates 3 classes, 24 pupils with an encrypted name vault, 14 days of practice history, and 2 demo staff logins.`
    );
    if (!ok) return;
    setBusyCode(code);
    setError("");
    setDemoCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools/${code}/seed-demo`, { method: "POST" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as DemoCredentialsBanner;
      setSetupBanner(null);
      setDemoBanner(data);
      navigateView("demo");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo data.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleCopyDemoPack() {
    if (!demoBanner) return;
    try {
      await navigator.clipboard.writeText(formatDemoPackText(demoBanner));
      setDemoCopied(true);
    } catch {
      setError("Clipboard copy failed. Please copy the demo pack manually.");
    }
  }

  async function handleCreateDemoSchool() {
    setCreatingDemo(true);
    setError("");
    setDemoCopied(false);
    try {
      const createRes = await fetch(`${apiBase}/schools`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "pilot",
          maxPupils: 600,
          authModes: ["local"],
        }),
      });
      if (!createRes.ok) throw new Error(await readErrorMessage(createRes));
      const { school } = (await createRes.json()) as { school: SchoolRecord };

      const seedRes = await fetch(`${apiBase}/schools/${school.code}/seed-demo`, {
        method: "POST",
      });
      if (!seedRes.ok) throw new Error(await readErrorMessage(seedRes));
      const seeded = (await seedRes.json()) as DemoCredentialsBanner;
      setSetupBanner(null);
      setDemoBanner(seeded);
      navigateView("demo");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create demo school.");
    } finally {
      setCreatingDemo(false);
    }
  }

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: schools.length,
      pilot: 0,
      active: 0,
      suspended: 0,
    };
    for (const school of schools) {
      if (school.status === "pilot") counts.pilot += 1;
      else if (school.status === "active") counts.active += 1;
      else if (school.status === "suspended") counts.suspended += 1;
    }
    return counts;
  }, [schools]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((school) => {
      if (statusFilter !== "all" && school.status !== statusFilter) return false;
      if (!q) return true;
      return (
        school.code.toLowerCase().includes(q) ||
        school.status.toLowerCase().includes(q) ||
        school.portalUrl.toLowerCase().includes(q) ||
        school.authModes.some((mode) => mode.toLowerCase().includes(q))
      );
    });
  }, [schools, searchQuery, statusFilter]);

  const filteredAudit = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return auditLog;
    return auditLog.filter(
      (entry) =>
        entry.actor_email.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.school_code.toLowerCase().includes(q)
    );
  }, [auditLog, searchQuery]);

  if (isBreakGlassMode && needsBreakGlassLogin) {
    return (
      <BreakGlassLoginView
        error={error}
        password={bgPassword}
        totpCode={bgTotp}
        submitting={bgSubmitting}
        onPasswordChange={setBgPassword}
        onTotpChange={setBgTotp}
        onSubmit={(e) => void handleBreakGlassLoginSubmit(e)}
      />
    );
  }

  const activeCount =
    activeView === "schools"
      ? filteredSchools.length
      : activeView === "mats"
        ? mats.length
        : activeView === "demo"
          ? demos.length
          : activeView === "audit"
            ? filteredAudit.length
            : null;

  const emptyPilotSchools = useMemo(() => {
    const seededCodes = new Set(demos.map((d) => d.code));
    return schools.filter((s) => s.status === "pilot" && !seededCodes.has(s.code));
  }, [demos, schools]);

  return (
    <div className="admin-shell">
      <AdminSidebar
        activeView={activeView}
        buildViewHref={buildViewHref}
        onNavigate={(view) => navigateView(view)}
        schoolsCount={schools.length}
        matsCount={mats.length}
        demosCount={demos.length}
        auditCount={auditLog.length}
        operatorEmail={operatorEmail}
        authMode={authMode}
        onLogout={() => void handleBreakGlassLogout()}
        onRefresh={() => void loadData()}
        isRefreshing={loading}
        theme={theme}
        onThemeChange={setTheme}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`admin-content${sidebarCollapsed ? " admin-content--collapsed" : ""}`}
      >
        <div className="admin-ambient-top" aria-hidden="true" />
        <div className="admin-ambient-bottom" aria-hidden="true" />

        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-icon-btn admin-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
            </button>
            <h1 className="admin-topbar-title">{VIEW_TITLES[activeView]}</h1>
            {activeCount !== null && (
              <span className="admin-topbar-count">{activeCount}</span>
            )}
          </div>

          <div className="admin-topbar-center">
            {activeView !== "new" && activeView !== "overview" && activeView !== "demo" && (
              <div className="admin-search-wrap">
                <div className="admin-search-halo" aria-hidden="true" />
                <div className="admin-search-box">
                  <SearchIcon />
                  <input
                    type="search"
                    className="admin-search-input"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={
                      activeView === "schools"
                        ? "Search school code, status, or login mode…"
                        : "Search operator, action, or school…"
                    }
                    aria-label="Search current view"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="admin-topbar-right">
            {activeView !== "new" && (
              <a
                href={buildViewHref("new")}
                className="admin-btn admin-btn--primary"
                onClick={(e) => {
                  if (!isPlainPrimaryClick(e)) return;
                  e.preventDefault();
                  navigateView("new");
                }}
              >
                <PlusIcon />
                <span>New School</span>
              </a>
            )}
            <button
              type="button"
              className="admin-icon-btn admin-icon-btn--bordered"
              onClick={() => void loadData()}
              disabled={loading}
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshIcon />
            </button>
          </div>
        </header>

        <main className="admin-main">
          {authMode === "breakglass" && (
            <div className="admin-strip admin-strip--warning" role="status">
              <div className="admin-strip-body">
                <strong>Break-Glass Emergency Session</strong>
                <span className="admin-strip-meta">
                  Signed in as {operatorEmail || "breakglass@splive.internal"}
                  {breakGlassExpiresAt
                    ? ` · expires ${new Date(breakGlassExpiresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                    : ""}
                </span>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn--secondary admin-btn--sm"
                onClick={() => void handleBreakGlassLogout()}
              >
                Sign Out
              </button>
            </div>
          )}

          {error && (
            <div className="admin-strip admin-strip--error" role="alert">
              <span className="admin-strip-body">{error}</span>
              <button
                type="button"
                className="admin-btn admin-btn--secondary admin-btn--sm"
                onClick={() => setError("")}
              >
                Dismiss
              </button>
            </div>
          )}

          {demoBanner && (
            <DemoBannerStrip
              banner={demoBanner}
              copied={demoCopied}
              onCopy={() => void handleCopyDemoPack()}
              onDismiss={() => setDemoBanner(null)}
            />
          )}

          {setupBanner && (
            <div className="admin-strip admin-strip--success">
              <div className="admin-strip-body">
                <strong>
                  {setupBanner.label ?? `Setup link for School ${setupBanner.code}`}
                </strong>
                <span className="admin-strip-meta">
                  Expires {formatDateTime(setupBanner.expiresAt)} ·{" "}
                  {setupBanner.label
                    ? "Pupil names stay encrypted in the school browser."
                    : "Share directly with the School Admin."}
                </span>
                <code className="admin-code-url">{setupBanner.setupUrl}</code>
              </div>
              <div className="admin-strip-actions">
                {setupBanner.label && (
                  <a
                    className="admin-btn admin-btn--primary admin-btn--sm"
                    href={setupBanner.setupUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open Session
                  </a>
                )}
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={() => void handleCopySetupUrl()}
                >
                  {copied ? "Copied" : "Copy Link"}
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={() => setSetupBanner(null)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {supportTarget && (
            <section className="admin-support-drawer">
              <div className="admin-support-inner">
                <h2 className="admin-section-title">
                  Support Session for School {supportTarget}
                </h2>
                <form className="admin-form" onSubmit={(e) => void handleStartSupport(e)}>
                  <label className="admin-field">
                    <span>Ticket or Reason</span>
                    <input
                      type="text"
                      placeholder="e.g. Ticket #412 — reset Year 4 teacher 2FA"
                      value={supportReason}
                      onChange={(e) => setSupportReason(e.target.value)}
                      minLength={5}
                      required
                    />
                  </label>
                  {supportNeedsBreakGlass && (
                    <label className="admin-check">
                      <input
                        type="checkbox"
                        checked={supportBreakGlass}
                        onChange={(e) => setSupportBreakGlass(e.target.checked)}
                      />
                      <span>Emergency override when Support Access is off</span>
                    </label>
                  )}
                  <div className="admin-strip-actions">
                    <button
                      type="submit"
                      className="admin-btn admin-btn--primary"
                      disabled={busyCode === supportTarget}
                    >
                      {busyCode === supportTarget ? "Generating…" : "Generate Support Link"}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--secondary"
                      onClick={() => {
                        setSupportTarget(null);
                        setSupportNeedsBreakGlass(false);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </section>
          )}

          {activeView === "overview" && (
            <AdminOverviewView
              loading={loading}
              overview={overview}
              onOpenSchools={() => navigateView("schools", "all")}
            />
          )}

          {activeView === "demo" && (
            <AdminDemoView
              loading={loading}
              demos={demos}
              emptyPilotSchools={emptyPilotSchools}
              busyCode={busyCode}
              creatingDemo={creatingDemo}
              onCreateDemoSchool={() => void handleCreateDemoSchool()}
              onSeedDemo={(code) => void handleSeedDemo(code)}
              onWipeSchool={(code) => void handleWipeSchool(code)}
              onError={setError}
            />
          )}

          {activeView === "mats" && (
            <AdminMatsView
              loading={loading}
              mats={mats}
              matRollups={overview?.mats ?? []}
              schools={schools}
              onCreateMat={handleCreateMat}
              onDeleteMat={handleDeleteMat}
              onBulkUpdate={handleMatBulkUpdate}
            />
          )}

          {activeView === "schools" && (
            <SchoolsView
              loading={loading}
              totalSchoolsCount={schools.length}
              schools={filteredSchools}
              mats={mats}
              summaries={summaries}
              busyCode={busyCode}
              statusFilter={statusFilter}
              statusCounts={statusCounts}
              onStatusChange={handleStatusChange}
              onLoadSummary={(code) => void handleLoadSummary(code)}
              onSeedDemo={(code) => void handleSeedDemo(code)}
              onOpenSupport={(code) => {
                setSupportTarget(code);
                setSupportReason("");
                setSupportBreakGlass(false);
                setSupportNeedsBreakGlass(false);
                setError("");
              }}
              onNewInvite={(code) => void handleNewInvite(code)}
              onOpenSettings={(school) => setSettingsSchool(school)}
              onOpenWelcome={(school) => setWelcomeSchool(school)}
              onOpenDiagnostics={(code) => void handleOpenDiagnostics(code)}
              onToggleSuspend={(school) => void handleToggleSuspend(school)}
              onWipeSchool={(code) => void handleWipeSchool(code)}
            />
          )}

          {activeView === "new" && (
            <ProvisionSchoolView
              code={newCode}
              displayName={newDisplayName}
              matId={newMatId}
              pilotExpiry={newPilotExpiry}
              mats={mats}
              status={newStatus}
              maxPupils={newMaxPupils}
              authModes={newAuthModes}
              creating={creating}
              cancelHref={buildViewHref("schools")}
              onCodeChange={setNewCode}
              onDisplayNameChange={setNewDisplayName}
              onMatIdChange={setNewMatId}
              onPilotExpiryChange={setNewPilotExpiry}
              onStatusChange={setNewStatus}
              onMaxPupilsChange={setNewMaxPupils}
              onToggleAuthMode={toggleAuthMode}
              onSubmit={(e) => void handleCreateSchool(e)}
              onCancel={() => navigateView("schools")}
            />
          )}

          {activeView === "audit" && (
            <AuditLogView
              totalAuditCount={auditLog.length}
              entries={filteredAudit}
            />
          )}
        </main>
      </div>

      {settingsSchool && (
        <SchoolSettingsDrawer
          school={settingsSchool}
          mats={mats}
          saving={savingSettings}
          onSave={handleSaveSchoolSettings}
          onClose={() => setSettingsSchool(null)}
        />
      )}

      {welcomeSchool && (
        <WelcomePackModal
          school={welcomeSchool}
          setupUrl={setupBanner?.code === welcomeSchool.code ? setupBanner.setupUrl : undefined}
          onClose={() => setWelcomeSchool(null)}
        />
      )}

      {diagSchoolCode && (
        <TenantDiagnosticsModal
          schoolCode={diagSchoolCode}
          loading={diagLoading}
          error={diagError}
          diagnostics={diagData}
          onRefresh={() => void handleOpenDiagnostics(diagSchoolCode)}
          onClose={() => setDiagSchoolCode(null)}
        />
      )}
    </div>
  );
}
