import { useEffect, useState, type MouseEvent } from "react";

export type StaffTab = "overview" | "heatmap" | "pupils" | "tasks" | "spellings" | "curriculum" | "staff" | "rollover";
export type StaffThemePreference = "light" | "dark" | "system";

interface StaffSidebarProps {
  activeTab: StaffTab;
  buildTabHref: (tab: StaffTab) => string;
  onNavigate: (tab: StaffTab) => void;
  isAdmin: boolean;
  isSupport: boolean;
  assignedTasksEnabled?: boolean;
  schoolName?: string;
  logoUrl?: string | null;
  classesCount: number;
  email: string;
  vaultStatus: "unlocked" | "locked" | "unset";
  onLogout: () => void;
  theme: StaffThemePreference;
  onThemeChange: (next: StaffThemePreference) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function formatTimeOnly(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function deriveFirstName(email: string, isSupport: boolean): string {
  if (isSupport) return "Support";
  const local = email.split("@")[0] ?? "";
  const first = local.split(/[._-]+/).find(Boolean);
  if (!first) return "Teacher";
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function deriveInitials(email: string, isSupport: boolean): string {
  if (isSupport) return "SP";
  const local = email.split("@")[0] ?? "";
  const tokens = local.split(/[._-]+/).filter(Boolean);
  if (tokens.length >= 2) return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return "ST";
}

function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function OverviewIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9 21v-6h6v6" />
    </svg>
  );
}

function HeatmapIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function PupilsIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function TasksIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SpellingsIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      <path d="m9 10 2 2 4-4" />
    </svg>
  );
}

function CurriculumIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function RolloverIcon() {
  return (
    <svg className="staff-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  );
}

function ChevronLeftIcon({ flipped }: { flipped: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flipped ? { transform: "rotate(180deg)" } : undefined}
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

function VaultIcon({ unlocked }: { unlocked: boolean }) {
  if (unlocked) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 9.9-1" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

const THEME_OPTIONS: Array<{ value: StaffThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function StaffSidebar({
  activeTab,
  buildTabHref,
  onNavigate,
  isAdmin,
  isSupport,
  assignedTasksEnabled = true,
  schoolName,
  logoUrl,
  classesCount,
  email,
  vaultStatus,
  onLogout,
  theme,
  onThemeChange,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: StaffSidebarProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const firstName = deriveFirstName(email, isSupport);
  const initials = deriveInitials(email, isSupport);
  const greetingLabel = isSupport
    ? "Support Session"
    : `${getGreeting(now.getHours())}, ${firstName}`;

  const vaultLabel =
    vaultStatus === "unlocked"
      ? "Names Unlocked"
      : vaultStatus === "locked"
        ? "Names Locked"
        : "Vault Not Set Up";

  function handleNavClick(event: MouseEvent<HTMLAnchorElement>, tab: StaffTab) {
    if (!isPlainPrimaryClick(event)) return;
    event.preventDefault();
    onNavigate(tab);
    onCloseMobile();
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="staff-sidebar-backdrop no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`staff-sidebar no-print${collapsed ? " staff-sidebar--collapsed" : ""}${mobileOpen ? " staff-sidebar--mobile-open" : ""}`}
        aria-label="Staff navigation"
      >
        <button
          type="button"
          className="staff-sidebar-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeftIcon flipped={collapsed} />
        </button>

        <div className="staff-sidebar-topbar">
          <a
            href={buildTabHref("overview")}
            className="staff-brand-link"
            onClick={(e) => handleNavClick(e, "overview")}
            title="SPLive Staff Portal"
          >
            <span
              className="staff-brand-mark"
              aria-hidden="true"
              style={logoUrl ? { background: "#ffffff", border: "1px solid var(--hairline)" } : undefined}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "contain", padding: 3 }}
                />
              ) : (
                "SP"
              )}
            </span>
            {!collapsed && (
              <span className="staff-brand-meta">
                <span className="staff-brand-row">
                  <span className="staff-brand-word" title={schoolName || "SPLive"}>
                    {schoolName || "SPLive"}
                  </span>
                  <span className="staff-brand-clock">{formatTimeOnly(now)}</span>
                </span>
                <span className="staff-brand-greeting">{greetingLabel}</span>
              </span>
            )}
          </a>
        </div>

        <nav className="staff-sidebar-nav" aria-label="Primary">
          <a
            href={buildTabHref("overview")}
            className={`staff-nav-item${activeTab === "overview" ? " staff-nav-item--active" : ""}`}
            aria-current={activeTab === "overview" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "overview")}
            title={collapsed ? "Overview" : undefined}
          >
            <OverviewIcon />
            {!collapsed && <span className="staff-nav-label">Overview</span>}
          </a>

          <a
            href={buildTabHref("heatmap")}
            className={`staff-nav-item${activeTab === "heatmap" ? " staff-nav-item--active" : ""}`}
            aria-current={activeTab === "heatmap" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "heatmap")}
            title={collapsed ? "Heatmaps" : undefined}
          >
            <HeatmapIcon />
            {!collapsed && <span className="staff-nav-label">Heatmaps</span>}
          </a>

          <a
            href={buildTabHref("pupils")}
            className={`staff-nav-item${activeTab === "pupils" ? " staff-nav-item--active" : ""}`}
            aria-current={activeTab === "pupils" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "pupils")}
            title={collapsed ? "Classes & Pupils" : undefined}
          >
            <PupilsIcon />
            {!collapsed && (
              <>
                <span className="staff-nav-label">Classes &amp; Pupils</span>
                <span className="staff-nav-count">{classesCount}</span>
              </>
            )}
          </a>

          {assignedTasksEnabled && (
            <a
              href={buildTabHref("tasks")}
              className={`staff-nav-item${activeTab === "tasks" ? " staff-nav-item--active" : ""}`}
              aria-current={activeTab === "tasks" ? "page" : undefined}
              onClick={(e) => handleNavClick(e, "tasks")}
              title={collapsed ? "Assigned Tasks" : undefined}
            >
              <TasksIcon />
              {!collapsed && <span className="staff-nav-label">Assigned Tasks</span>}
            </a>
          )}

          <a
            href={buildTabHref("spellings")}
            className={`staff-nav-item${activeTab === "spellings" ? " staff-nav-item--active" : ""}`}
            aria-current={activeTab === "spellings" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "spellings")}
            title={collapsed ? "Spellings" : undefined}
          >
            <SpellingsIcon />
            {!collapsed && <span className="staff-nav-label">Spellings</span>}
          </a>

          <a
            href={buildTabHref("curriculum")}
            className={`staff-nav-item${activeTab === "curriculum" ? " staff-nav-item--active" : ""}`}
            aria-current={activeTab === "curriculum" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "curriculum")}
            title={collapsed ? "Curriculum" : undefined}
          >
            <CurriculumIcon />
            {!collapsed && <span className="staff-nav-label">Curriculum</span>}
          </a>

          {isAdmin && (
            <>
              <a
                href={buildTabHref("staff")}
                className={`staff-nav-item${activeTab === "staff" ? " staff-nav-item--active" : ""}`}
                aria-current={activeTab === "staff" ? "page" : undefined}
                onClick={(e) => handleNavClick(e, "staff")}
                title={collapsed ? "Staff & Access" : undefined}
              >
                <ShieldIcon />
                {!collapsed && <span className="staff-nav-label">Staff &amp; Access</span>}
              </a>

              <a
                href={buildTabHref("rollover")}
                className={`staff-nav-item${activeTab === "rollover" ? " staff-nav-item--active" : ""}`}
                aria-current={activeTab === "rollover" ? "page" : undefined}
                onClick={(e) => handleNavClick(e, "rollover")}
                title={collapsed ? "Rollover & Data" : undefined}
              >
                <RolloverIcon />
                {!collapsed && <span className="staff-nav-label">Rollover &amp; Data</span>}
              </a>
            </>
          )}
        </nav>

        <div className="staff-sidebar-footer">
          <div className="staff-footer-profile">
            <span className="staff-avatar" title={email}>
              {initials}
            </span>
            {!collapsed && (
              <div className="staff-footer-user">
                <span className="staff-footer-name">{firstName}</span>
                <span className="staff-footer-email" title={email}>
                  {email}
                </span>
              </div>
            )}
            {!collapsed && (
              <button
                type="button"
                className="staff-icon-btn"
                onClick={onLogout}
                title={isSupport ? "End Support" : "Sign Out"}
                aria-label={isSupport ? "End Support" : "Sign Out"}
              >
                <LogoutIcon />
              </button>
            )}
          </div>

          {!collapsed && (
            <div className="staff-theme-switch" role="group" aria-label="Colour theme">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`staff-theme-btn${theme === opt.value ? " staff-theme-btn--active" : ""}`}
                  onClick={() => onThemeChange(opt.value)}
                  aria-pressed={theme === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div
            className={`staff-health-row${vaultStatus === "unlocked" ? " staff-health-row--ok" : " staff-health-row--muted"}`}
            title={vaultLabel}
          >
            <VaultIcon unlocked={vaultStatus === "unlocked"} />
            {!collapsed && <span>{vaultLabel}</span>}
          </div>
        </div>
      </aside>
    </>
  );
}
