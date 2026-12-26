import { useEffect, useState } from "react";
import {
  deriveDisplayName,
  deriveInitials,
  formatTimeOnly,
  getGreetingForHour,
  isPlainPrimaryClick,
  type AdminView,
  type ThemePreference,
} from "./adminTypes";

interface AdminSidebarProps {
  activeView: AdminView;
  buildViewHref: (view: AdminView) => string;
  onNavigate: (view: AdminView) => void;
  schoolsCount: number;
  matsCount: number;
  demosCount: number;
  auditCount: number;
  operatorEmail: string;
  authMode: "access" | "breakglass" | null;
  onLogout: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  theme: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function OverviewIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function SchoolIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21h18" />
      <path d="M5 21V9l7-5 7 5v12" />
      <path d="M9 21v-6h6v6" />
      <path d="M10 11h4" />
    </svg>
  );
}

function MatIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="5.5" cy="18" r="2.5" />
      <circle cx="18.5" cy="18" r="2.5" />
      <path d="M12 7.5v4.5M12 12l-5 4M12 12l5 4" />
    </svg>
  );
}

function DemoIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 3h6" />
      <path d="M10 3v6.5L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3L14 9.5V3" />
      <path d="M8.5 14h7" />
    </svg>
  );
}

function PlusCircleIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </svg>
  );
}

function AuditIcon() {
  return (
    <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 9h6" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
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

function RefreshIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function AdminSidebar({
  activeView,
  buildViewHref,
  onNavigate,
  schoolsCount,
  matsCount,
  demosCount,
  auditCount,
  operatorEmail,
  authMode,
  onLogout,
  onRefresh,
  isRefreshing,
  theme,
  onThemeChange,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const displayName = deriveDisplayName(operatorEmail);
  const initials = deriveInitials(operatorEmail);
  const greetingLabel =
    authMode === "breakglass"
      ? "Break-Glass Mode"
      : `${getGreetingForHour(now.getHours())}, ${displayName}`;

  function handleNavClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    view: AdminView
  ) {
    if (!isPlainPrimaryClick(event)) return;
    event.preventDefault();
    onNavigate(view);
    onCloseMobile();
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`admin-sidebar${collapsed ? " admin-sidebar--collapsed" : ""}${mobileOpen ? " admin-sidebar--mobile-open" : ""}`}
        aria-label="Operator navigation"
      >
        <button
          type="button"
          className="admin-sidebar-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeftIcon flipped={collapsed} />
        </button>

        <div className="admin-sidebar-topbar">
          <a
            href={buildViewHref("overview")}
            className="admin-brand-link"
            onClick={(e) => handleNavClick(e, "overview")}
            title="SPLive Operator Console"
          >
            <span className="admin-brand-mark" aria-hidden="true">
              SP
            </span>
            {!collapsed && (
              <span className="admin-brand-meta">
                <span className="admin-brand-row">
                  <span className="admin-brand-word">SPLive</span>
                  <span className="admin-brand-clock">{formatTimeOnly(now)}</span>
                </span>
                <span className="admin-brand-greeting">{greetingLabel}</span>
              </span>
            )}
          </a>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Primary">
          <a
            href={buildViewHref("overview")}
            className={`admin-nav-item${activeView === "overview" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "overview" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "overview")}
            title={collapsed ? "Overview" : undefined}
          >
            <OverviewIcon />
            {!collapsed && <span className="admin-nav-label">Overview</span>}
          </a>

          <a
            href={buildViewHref("schools")}
            className={`admin-nav-item${activeView === "schools" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "schools" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "schools")}
            title={collapsed ? "Schools" : undefined}
          >
            <SchoolIcon />
            {!collapsed && (
              <>
                <span className="admin-nav-label">Schools</span>
                <span className="admin-nav-count">{schoolsCount}</span>
              </>
            )}
          </a>

          <a
            href={buildViewHref("mats")}
            className={`admin-nav-item${activeView === "mats" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "mats" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "mats")}
            title={collapsed ? "MATs" : undefined}
          >
            <MatIcon />
            {!collapsed && (
              <>
                <span className="admin-nav-label">MATs</span>
                <span className="admin-nav-count">{matsCount}</span>
              </>
            )}
          </a>

          <a
            href={buildViewHref("demo")}
            className={`admin-nav-item${activeView === "demo" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "demo" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "demo")}
            title={collapsed ? "Demo" : undefined}
          >
            <DemoIcon />
            {!collapsed && (
              <>
                <span className="admin-nav-label">Demo</span>
                <span className="admin-nav-count">{demosCount}</span>
              </>
            )}
          </a>

          <a
            href={buildViewHref("new")}
            className={`admin-nav-item${activeView === "new" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "new" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "new")}
            title={collapsed ? "Provision School" : undefined}
          >
            <PlusCircleIcon />
            {!collapsed && (
              <span className="admin-nav-label">Provision School</span>
            )}
          </a>

          <a
            href={buildViewHref("audit")}
            className={`admin-nav-item${activeView === "audit" ? " admin-nav-item--active" : ""}`}
            aria-current={activeView === "audit" ? "page" : undefined}
            onClick={(e) => handleNavClick(e, "audit")}
            title={collapsed ? "Audit Log" : undefined}
          >
            <AuditIcon />
            {!collapsed && (
              <>
                <span className="admin-nav-label">Audit Log</span>
                <span className="admin-nav-count">{auditCount}</span>
              </>
            )}
          </a>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-footer-profile">
            <span className="admin-avatar" title={operatorEmail || displayName}>
              {initials}
            </span>
            {!collapsed && (
              <div className="admin-footer-user">
                <span className="admin-footer-name">{displayName}</span>
                <span className="admin-footer-email" title={operatorEmail}>
                  {operatorEmail || "Authenticating…"}
                </span>
              </div>
            )}
            {!collapsed &&
              (authMode === "breakglass" ? (
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogoutIcon />
                </button>
              ) : (
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  title="Refresh data"
                  aria-label="Refresh data"
                >
                  <RefreshIcon />
                </button>
              ))}
          </div>

          {!collapsed && (
            <div className="admin-theme-switch" role="group" aria-label="Colour theme">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`admin-theme-btn${theme === opt.value ? " admin-theme-btn--active" : ""}`}
                  onClick={() => onThemeChange(opt.value)}
                  aria-pressed={theme === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
