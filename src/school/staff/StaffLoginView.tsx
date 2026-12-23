import { useEffect, useState, type FormEvent } from "react";
import type { StaffAuthMode } from "../tenantHost";
import { staffApi } from "./api";

interface StaffLoginViewProps {
  schoolCode: string;
  schoolName?: string;
  logoUrl?: string | null;
  authModes: StaffAuthMode[];
  onSignedIn: () => void;
}

export function StaffLoginView({
  schoolCode,
  schoolName,
  logoUrl,
  authModes,
  onSignedIn,
}: StaffLoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ssoError = params.get("ssoError");
    if (!ssoError) return;
    if (ssoError === "not_invited") {
      setError(
        "Your account is not listed as an active staff member for this school. Ask your School Admin to add your email."
      );
    } else if (ssoError === "domain_not_allowed") {
      setError(
        "Your email domain is not allowed for this school portal. Sign in with your school account."
      );
    } else if (ssoError === "tenant_mismatch") {
      setError(
        "Your Microsoft 365 account belongs to a different organisation than this school portal."
      );
    } else if (ssoError === "cancelled") {
      setError("SSO sign-in was cancelled.");
    } else {
      setError("SSO sign-in failed. Please try again.");
    }
    params.delete("ssoError");
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`
    );
  }, []);

  const hasLocal = authModes.includes("local");
  const hasMicrosoft = authModes.includes("microsoft");
  const hasGoogle = authModes.includes("google");

  async function handleLocalLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.login({
        email: email.trim(),
        password,
        ...(mfaRequired ? { totpCode: totpCode.trim() } : {}),
      });
      if (res.mfaRequired) {
        setMfaRequired(true);
        return;
      }
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSsoClick(provider: "microsoft" | "google") {
    setError("");
    try {
      const res = await fetch(`/api/school/staff/sso/${provider}`, { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? `SSO provider (${provider}) is not configured yet.`);
        return;
      }
      window.location.assign(`/api/school/staff/sso/${provider}`);
    } catch {
      setError(`Unable to reach ${provider} SSO endpoint.`);
    }
  }

  return (
    <div className="staff-center">
      <div className="auth-card">
        <div>
          {logoUrl && (
            <img
              src={logoUrl}
              alt={schoolName ? `${schoolName} logo` : "School logo"}
              style={{
                maxHeight: 52,
                maxWidth: 180,
                objectFit: "contain",
                marginBottom: 8,
                display: "block",
              }}
            />
          )}
          <h1>{schoolName ? schoolName : "Staff Portal Sign In"}</h1>
          <p>
            {schoolName ? "Staff Portal Sign In · " : ""}
            {schoolCode ? `School ${schoolCode}` : "School Portal"} · Dedicated isolated staff access
          </p>
        </div>

        {error && (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        )}

        {hasLocal && (
          <form className="form-stack" onSubmit={(e) => void handleLocalLogin(e)}>
            <label className="field">
              <span>Staff email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                readOnly={mfaRequired}
                autoComplete="email"
              />
            </label>

            {!mfaRequired ? (
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </label>
            ) : (
              <label className="field">
                <span>6-digit authenticator code (2FA)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="123456"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                />
              </label>
            )}

            <button type="submit" className="btn btn--primary" disabled={loading}>
              {loading
                ? "Signing in…"
                : mfaRequired
                  ? "Verify Code & Sign In"
                  : "Sign In"}
            </button>

            {mfaRequired && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setMfaRequired(false);
                  setTotpCode("");
                  setError("");
                }}
              >
                Use a different account
              </button>
            )}
          </form>
        )}

        {(hasMicrosoft || hasGoogle) && hasLocal && <div className="divider">or</div>}

        {(hasMicrosoft || hasGoogle) && (
          <div className="form-stack">
            {hasMicrosoft && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleSsoClick("microsoft")}
              >
                Sign in with Microsoft 365
              </button>
            )}
            {hasGoogle && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleSsoClick("google")}
              >
                Sign in with Google Workspace
              </button>
            )}
          </div>
        )}
        <nav className="legal-links" aria-label="Legal and compliance documents">
          <a href="/legal/privacy/" target="_blank" rel="noreferrer">Privacy</a>
          <a href="/legal/dpa/" target="_blank" rel="noreferrer">DPA</a>
          <a href="/legal/dpia/" target="_blank" rel="noreferrer">DPIA Pack</a>
          <a href="/legal/subprocessors/" target="_blank" rel="noreferrer">Sub-processors</a>
          <a href="/accessibility/" target="_blank" rel="noreferrer">Accessibility</a>
        </nav>
      </div>
    </div>
  );
}
