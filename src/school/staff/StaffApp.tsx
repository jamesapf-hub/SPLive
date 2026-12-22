import { useCallback, useEffect, useState } from "react";
import type { EncryptedRosterVault } from "../cryptoVault";
import type { StaffAuthMode } from "../tenantHost";
import { staffApi, type ClassRecord, type SchoolContext, type StaffProfile } from "./api";
import { HeatmapTab } from "./HeatmapTab";
import { MfaSettingsModal } from "./MfaSettingsModal";
import { PupilRosterTab } from "./PupilRosterTab";
import { RolloverTab } from "./RolloverTab";
import { SetupOnboardingView } from "./SetupOnboardingView";
import { StaffLoginView } from "./StaffLoginView";
import { StaffUsersTab } from "./StaffUsersTab";
import type { UnlockedVaultState } from "./VaultGateCard";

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
  const [loginStatus, setLoginStatus] = useState<{ code: string; authModes: StaffAuthMode[] }>({
    code: "",
    authModes: ["local"],
  });

  const [activeTab, setActiveTab] = useState<"heatmap" | "pupils" | "staff" | "rollover">(
    "heatmap"
  );
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [vaultVersion, setVaultVersion] = useState(0);
  const [vaultPayload, setVaultPayload] = useState<EncryptedRosterVault | null>(null);
  // Decrypted names & CryptoKey live strictly in React memory (wiped on sign-out / tab close).
  const [unlockedVault, setUnlockedVault] = useState<UnlockedVaultState | null>(null);
  const [showMfaModal, setShowMfaModal] = useState(false);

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
    } catch {
      setStaff(null);
      setSchool(null);
      setUnlockedVault(null);
      try {
        const status = await staffApi.getSchoolStatus();
        setLoginStatus({ code: status.code, authModes: status.authModes });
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

  async function handleLogout() {
    setUnlockedVault(null);
    setVaultPayload(null);
    setVaultVersion(0);
    setClasses([]);
    await staffApi.logout().catch(() => undefined);
    setStaff(null);
    setSchool(null);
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
        <p className="muted">Loading school staff portal…</p>
      </div>
    );
  }

  if (!staff || !school) {
    return (
      <StaffLoginView
        schoolCode={loginStatus.code}
        authModes={loginStatus.authModes}
        onSignedIn={() => void bootstrap()}
      />
    );
  }

  return (
    <div className="staff-shell">
      <header className="staff-header no-print">
        <div>
          <h1 className="staff-title">School {school.code} · Staff Portal</h1>
          <p className="staff-subtitle">
            {staff.email} · <span className="badge badge--role">{staff.role}</span> · Vault:{" "}
            {unlockedVault ? "Unlocked (memory only)" : vaultPayload ? "Locked" : "Not set up"}
          </p>
        </div>
        <div className="staff-header-actions">
          {unlockedVault && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setUnlockedVault(null)}
            >
              Lock Names
            </button>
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
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => void handleLogout()}>
            {staff.isSupport ? "End Support Session" : "Sign Out"}
          </button>
        </div>
      </header>

      {staff.isSupport && (
        <div className="banner banner--warning no-print" role="status">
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

      <nav className="tab-bar no-print" aria-label="Staff sections">
        <button
          type="button"
          className={`tab-btn ${activeTab === "heatmap" ? "tab-btn--active" : ""}`}
          onClick={() => setActiveTab("heatmap")}
        >
          Heatmaps
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "pupils" ? "tab-btn--active" : ""}`}
          onClick={() => setActiveTab("pupils")}
        >
          Classes &amp; Pupils
        </button>
        {staff.role === "admin" && (
          <>
            <button
              type="button"
              className={`tab-btn ${activeTab === "staff" ? "tab-btn--active" : ""}`}
              onClick={() => setActiveTab("staff")}
            >
              Staff &amp; Permissions
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "rollover" ? "tab-btn--active" : ""}`}
              onClick={() => setActiveTab("rollover")}
            >
              Rollover &amp; Data
            </button>
          </>
        )}
      </nav>

      {activeTab === "heatmap" ? (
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
      ) : activeTab === "pupils" ? (
        <PupilRosterTab
          schoolCode={school.code}
          role={staff.role}
          classes={classes}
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
      ) : activeTab === "staff" ? (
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

      {showMfaModal && (
        <MfaSettingsModal
          mfaEnabled={staff.mfaEnabled}
          onChanged={(enabled) => setStaff((prev) => (prev ? { ...prev, mfaEnabled: enabled } : prev))}
          onClose={() => setShowMfaModal(false)}
        />
      )}
    </div>
  );
}
