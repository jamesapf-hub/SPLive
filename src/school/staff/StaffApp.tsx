import { useCallback, useEffect, useState } from "react";
import {
  rotateVaultPassphrase,
  unlockRosterVault,
  type EncryptedRosterVault,
} from "../cryptoVault";
import type { StaffAuthMode } from "../tenantHost";
import { staffApi, type ClassRecord, type SchoolContext, type StaffProfile } from "./api";
import { AssignmentsTab } from "./AssignmentsTab";
import { CurriculumTab } from "./CurriculumTab";
import { HeatmapTab } from "./HeatmapTab";
import { MfaSettingsModal } from "./MfaSettingsModal";
import { PupilRosterTab } from "./PupilRosterTab";
import { RolloverTab } from "./RolloverTab";
import { SchoolSettingsModal } from "./SchoolSettingsModal";
import { SetupOnboardingView } from "./SetupOnboardingView";
import { SpellingsTab } from "./SpellingsTab";
import { StaffLoginView } from "./StaffLoginView";
import { StaffOverviewTab } from "./StaffOverviewTab";
import { StaffSidebar, type StaffTab, type StaffThemePreference } from "./StaffSidebar";
import { StaffUsersTab } from "./StaffUsersTab";
import { VAULT_TAB_SESSION_KEY, type UnlockedVaultState } from "./VaultGateCard";

const THEME_STORAGE_KEY = "splive_staff_theme";
const SIDEBAR_STORAGE_KEY = "splive_staff_sidebar_collapsed";

const TAB_TITLES: Record<StaffTab, string> = {
  overview: "Overview",
  heatmap: "Heatmaps",
  pupils: "Classes & Pupils",
  tasks: "Assigned Tasks",
  spellings: "Spellings",
  curriculum: "Curriculum",
  staff: "Staff & Access",
  rollover: "Rollover & Data",
};

function readInitialTab(): StaffTab {
  const raw = new URLSearchParams(window.location.search).get("tab");
  if (
    raw === "heatmap" ||
    raw === "pupils" ||
    raw === "tasks" ||
    raw === "spellings" ||
    raw === "curriculum" ||
    raw === "staff" ||
    raw === "rollover"
  ) {
    return raw;
  }
  return "overview";
}

function buildTabUrl(tab: StaffTab): string {
  const params = new URLSearchParams(window.location.search);
  params.delete("tab");
  if (tab !== "overview") params.set("tab", tab);
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

function readStoredTheme(): StaffThemePreference {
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

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </svg>
  );
}

export function StaffApp() {
  const [setupToken, setSetupToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (window.location.pathname.startsWith("/staff/setup")) {
      return params.get("token");
    }
    return null;
  });

  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [school, setSchool] = useState<SchoolContext | null>(null);
  const [loginStatus, setLoginStatus] = useState<{
    code: string;
    schoolName?: string;
    hasLogo?: boolean;
    logoUpdatedAt?: number | null;
    authModes: StaffAuthMode[];
  }>({
    code: "",
    authModes: ["local"],
  });

  const [activeTab, setActiveTab] = useState<StaffTab>(readInitialTab);
  const [theme, setTheme] = useState<StaffThemePreference>(readStoredTheme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readStoredCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [vaultVersion, setVaultVersion] = useState(0);
  const [vaultPayload, setVaultPayload] = useState<EncryptedRosterVault | null>(null);
  // Decrypted names & CryptoKey live strictly in React memory (wiped on sign-out / tab close).
  const [unlockedVault, setUnlockedVault] = useState<UnlockedVaultState | null>(null);
  const [showMfaModal, setShowMfaModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showRotateModal, setShowRotateModal] = useState(false);
  const [rotCurrent, setRotCurrent] = useState("");
  const [rotNext, setRotNext] = useState("");
  const [rotError, setRotError] = useState("");
  const [rotBusy, setRotBusy] = useState(false);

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
      // Ignore storage access errors.
    }
    if (theme === "system" && media) {
      media.addEventListener("change", apply);
      return () => media.removeEventListener("change", apply);
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? "1" : "0");
    } catch {
      // Ignore storage access errors.
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(readInitialTab());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (school) {
      const label = school.schoolName || `School ${school.code}`;
      document.title = `${TAB_TITLES[activeTab]} — ${label}`;
    } else {
      document.title = "Staff Portal — SPLive";
    }
  }, [activeTab, school]);

  const navigateTab = useCallback((nextTab: StaffTab) => {
    setActiveTab(nextTab);
    const nextUrl = buildTabUrl(nextTab);
    if (nextUrl !== window.location.pathname + window.location.search) {
      window.history.pushState(null, "", nextUrl);
    }
  }, []);

  const loadClasses = useCallback(async () => {
    const res = await staffApi.listClasses();
    setClasses(res.classes);
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const me = await staffApi.getMe();
      setStaff(me.staff);
      setSchool(me.school);
      const [clsRes, vaultRes] = await Promise.all([
        staffApi.listClasses(),
        staffApi.getVault(),
      ]);
      setClasses(clsRes.classes);
      setVaultVersion(vaultRes.version);
      setVaultPayload(vaultRes.payload);
      // Opt-in browser-tab session unlock (#14): clears immediately on tab close or sign-out.
      if (vaultRes.payload) {
        try {
          const cachedPass = window.sessionStorage.getItem(VAULT_TAB_SESSION_KEY);
          if (cachedPass) {
            const { names, vaultKey } = await unlockRosterVault(
              vaultRes.payload,
              cachedPass,
              "passphrase"
            );
            setUnlockedVault({
              version: vaultRes.version,
              payload: vaultRes.payload,
              vaultKey,
              names,
            });
          }
        } catch {
          try {
            window.sessionStorage.removeItem(VAULT_TAB_SESSION_KEY);
          } catch {
            // Ignore storage errors.
          }
        }
      }
    } catch {
      setStaff(null);
      setSchool(null);
      setUnlockedVault(null);
      try {
        const status = await staffApi.getSchoolStatus();
        setLoginStatus({
          code: status.code,
          schoolName: status.schoolName,
          hasLogo: status.hasLogo,
          logoUpdatedAt: status.logoUpdatedAt,
          authModes: status.authModes,
        });
      } catch {
        // Keep safe default.
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!setupToken) {
      void bootstrap();
    } else {
      setLoading(false);
    }
  }, [setupToken, bootstrap]);

  // Guard admin-only tabs if navigated directly via URL
  useEffect(() => {
    if (staff && staff.role !== "admin" && (activeTab === "staff" || activeTab === "rollover")) {
      setActiveTab("overview");
      window.history.replaceState(null, "", buildTabUrl("overview"));
    }
  }, [activeTab, staff]);

  async function handleLogout() {
    try {
      window.sessionStorage.removeItem(VAULT_TAB_SESSION_KEY);
    } catch {
      // Ignore storage errors.
    }
    setUnlockedVault(null);
    setVaultPayload(null);
    setVaultVersion(0);
    setClasses([]);
    await staffApi.logout().catch(() => undefined);
    setStaff(null);
    setSchool(null);
  }

  async function handleRotatePassphrase(e: React.FormEvent) {
    e.preventDefault();
    if (!vaultPayload) return;
    if (rotNext.trim().length < 8) {
      setRotError("New passphrase must be at least 8 characters.");
      return;
    }
    setRotBusy(true);
    setRotError("");
    try {
      const rotated = await rotateVaultPassphrase(vaultPayload, rotCurrent, "passphrase", rotNext);
      const saved = await staffApi.putVault(vaultVersion, rotated);
      const { names, vaultKey } = await unlockRosterVault(rotated, rotNext, "passphrase");
      setVaultVersion(saved.version);
      setVaultPayload(rotated);
      setUnlockedVault({ version: saved.version, payload: rotated, vaultKey, names });
      try {
        if (window.sessionStorage.getItem(VAULT_TAB_SESSION_KEY)) {
          window.sessionStorage.setItem(VAULT_TAB_SESSION_KEY, rotNext);
        }
      } catch {
        // Ignore storage errors.
      }
      setRotCurrent("");
      setRotNext("");
      setShowRotateModal(false);
    } catch {
      setRotError("Current passphrase did not unlock the vault.");
    } finally {
      setRotBusy(false);
    }
  }

  if (setupToken) {
    return (
      <SetupOnboardingView
        token={setupToken}
        onComplete={() => {
          window.history.replaceState(null, "", "/staff/");
          setSetupToken(null);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="staff-center">
        <div className="staff-ambient-top no-print" aria-hidden="true" />
        <div className="staff-ambient-bottom no-print" aria-hidden="true" />
        <p className="muted">Loading school staff portal…</p>
      </div>
    );
  }

  if (!staff || !school) {
    return (
      <>
        <div className="staff-ambient-top no-print" aria-hidden="true" />
        <div className="staff-ambient-bottom no-print" aria-hidden="true" />
        <StaffLoginView
          schoolCode={loginStatus.code}
          schoolName={loginStatus.schoolName}
          logoUrl={loginStatus.hasLogo ? `/api/school/logo?v=${loginStatus.logoUpdatedAt ?? 0}` : null}
          authModes={loginStatus.authModes}
          onSignedIn={() => void bootstrap()}
        />
      </>
    );
  }

  const vaultStatus = unlockedVault ? "unlocked" : vaultPayload ? "locked" : "unset";
  const schoolLogoUrl = school.hasLogo ? `/api/school/logo?v=${school.logoUpdatedAt ?? 0}` : null;
  const schoolLabel = school.schoolName || `School ${school.code}`;
  const refreshBranding = async () => {
    try {
      const me = await staffApi.getMe();
      setSchool(me.school);
    } catch {
      // Ignore refresh error.
    }
  };
  const flags = school.featureFlags;
  const assignedTasksEnabled = flags?.assignedTasks !== false;
  const parentSlipsEnabled = flags?.parentSlips !== false;
  const spellingInsightsEnabled = flags?.spellingInsights !== false;

  const resolvedTab: StaffTab =
    staff.role !== "admin" && (activeTab === "staff" || activeTab === "rollover")
      ? "overview"
      : activeTab === "tasks" && !assignedTasksEnabled
        ? "overview"
        : activeTab;

  return (
    <div className="staff-shell">
      <StaffSidebar
        activeTab={resolvedTab}
        buildTabHref={buildTabUrl}
        onNavigate={navigateTab}
        isAdmin={staff.role === "admin"}
        isSupport={Boolean(staff.isSupport)}
        assignedTasksEnabled={assignedTasksEnabled}
        schoolName={school.schoolName}
        logoUrl={schoolLogoUrl}
        classesCount={classes.length}
        email={staff.email}
        vaultStatus={vaultStatus}
        onLogout={() => void handleLogout()}
        theme={theme}
        onThemeChange={setTheme}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`staff-content${sidebarCollapsed ? " staff-content--collapsed" : ""}`}
      >
        <div className="staff-ambient-top no-print" aria-hidden="true" />
        <div className="staff-ambient-bottom no-print" aria-hidden="true" />

        <header className="staff-topbar no-print">
          <div className="staff-topbar-left">
            <button
              type="button"
              className="staff-icon-btn staff-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
            </button>
            <h1 className="staff-topbar-title">{TAB_TITLES[resolvedTab]}</h1>
            <span className="staff-topbar-pill">{schoolLabel}</span>
            <span className="badge badge--role">{staff.role}</span>
          </div>

          <div className="staff-topbar-right">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setShowSettingsModal(true)}
            >
              Settings
            </button>
            {unlockedVault && (
              <>
                {staff.role === "admin" && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setRotError("");
                      setShowRotateModal(true);
                    }}
                  >
                    Rotate Vault Key
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    try {
                      window.sessionStorage.removeItem(VAULT_TAB_SESSION_KEY);
                    } catch {
                      // Ignore storage errors.
                    }
                    setUnlockedVault(null);
                  }}
                >
                  Lock Names
                </button>
              </>
            )}
            {!staff.isSupport && staff.authMethod === "local" && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setShowMfaModal(true)}
              >
                2FA: {staff.mfaEnabled ? "On" : "Off"}
              </button>
            )}
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => void handleLogout()}
            >
              {staff.isSupport ? "End Support" : "Sign Out"}
            </button>
          </div>
        </header>

        {staff.isSupport && (
          <div className="staff-strip staff-strip--warning no-print" role="status">
            <div>
              <strong>Support Session Active ({staff.email})</strong> · Reason:{" "}
              {staff.supportReason}
              {staff.supportExpiresAt && (
                <>
                  {" "}
                  · Expires{" "}
                  {new Date(staff.supportExpiresAt).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </>
              )}{" "}
              · Real pupil names remain encrypted.
            </div>
          </div>
        )}

        <main className="staff-main">
          {resolvedTab === "overview" ? (
            <StaffOverviewTab
              role={staff.role}
              onOpenHeatmap={() => navigateTab("heatmap")}
              onOpenPupils={() => navigateTab("pupils")}
            />
          ) : resolvedTab === "heatmap" ? (
            <HeatmapTab
              role={staff.role}
              classes={classes}
              vaultVersion={vaultVersion}
              vaultPayload={vaultPayload}
              unlockedVault={unlockedVault}
              onVaultUnlocked={setUnlockedVault}
              onVaultMetaUpdated={(version, payload) => {
                setVaultVersion(version);
                setVaultPayload(payload);
              }}
            />
          ) : resolvedTab === "tasks" ? (
            <AssignmentsTab
              role={staff.role}
              classes={classes}
              decryptedNames={unlockedVault?.names ?? null}
            />
          ) : resolvedTab === "pupils" ? (
            <PupilRosterTab
              schoolCode={school.code}
              schoolName={school.schoolName}
              logoUrl={schoolLogoUrl}
              role={staff.role}
              classes={classes}
              parentSlipsEnabled={parentSlipsEnabled}
              onClassesChanged={loadClasses}
              vaultVersion={vaultVersion}
              vaultPayload={vaultPayload}
              unlockedVault={unlockedVault}
              onVaultUnlocked={setUnlockedVault}
              onVaultMetaUpdated={(version, payload) => {
                setVaultVersion(version);
                setVaultPayload(payload);
              }}
            />
          ) : resolvedTab === "spellings" ? (
            <SpellingsTab
              classes={classes}
              role={staff.role}
              spellingInsightsEnabled={spellingInsightsEnabled}
              onOpenSettings={() => setShowSettingsModal(true)}
            />
          ) : resolvedTab === "curriculum" ? (
            <CurriculumTab />
          ) : resolvedTab === "staff" ? (
            <StaffUsersTab authModes={school.authModes} classes={classes} />
          ) : (
            <RolloverTab
              schoolCode={school.code}
              classes={classes}
              isSupport={Boolean(staff.isSupport)}
              unlockedVault={unlockedVault}
              onClassesChanged={loadClasses}
              onVaultUnlocked={setUnlockedVault}
              onVaultMetaUpdated={(version, payload) => {
                setVaultVersion(version);
                setVaultPayload(payload);
              }}
              onSchoolWiped={() => {
                setUnlockedVault(null);
                setVaultPayload(null);
                setClasses([]);
                setStaff(null);
                setSchool(null);
              }}
            />
          )}
        </main>

        {showMfaModal && (
          <MfaSettingsModal
            mfaEnabled={staff.mfaEnabled}
            onChanged={(enabled) =>
              setStaff((prev) => (prev ? { ...prev, mfaEnabled: enabled } : prev))
            }
            onClose={() => setShowMfaModal(false)}
          />
        )}

        {showSettingsModal && (
          <SchoolSettingsModal
            onClose={() => setShowSettingsModal(false)}
            onBrandingChanged={() => void refreshBranding()}
          />
        )}

        {showRotateModal && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Rotate vault passphrase">
            <div className="modal-card modal-card--narrow">
              <div className="panel-header">
                <h2 className="panel-title">Change Vault Passphrase</h2>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setShowRotateModal(false)}
                >
                  Close
                </button>
              </div>
              <div className="modal-body">
                <p className="muted" style={{ margin: 0 }}>
                  Re-wraps the AES-GCM-256 vault key locally in your browser. Your <code>SPLV-</code> Recovery Key continues to work.
                </p>
                {rotError && <div className="banner banner--error" role="alert">{rotError}</div>}
                <form className="form-stack" onSubmit={(e) => void handleRotatePassphrase(e)}>
                  <label className="field">
                    <span>Current School Passphrase</span>
                    <input
                      type="password"
                      value={rotCurrent}
                      onChange={(e) => setRotCurrent(e.target.value)}
                      required
                    />
                  </label>
                  <label className="field">
                    <span>New School Passphrase (8+ chars)</span>
                    <input
                      type="password"
                      minLength={8}
                      value={rotNext}
                      onChange={(e) => setRotNext(e.target.value)}
                      required
                    />
                  </label>
                  <button type="submit" className="btn btn--primary" disabled={rotBusy}>
                    {rotBusy ? "Rotating key…" : "Save New Passphrase"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
