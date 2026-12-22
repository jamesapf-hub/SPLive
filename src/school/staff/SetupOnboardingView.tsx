import { useEffect, useState, type FormEvent } from "react";
import { staffApi, type InviteInfo } from "./api";

interface SetupOnboardingViewProps {
  token: string;
  onComplete: () => void;
}

export function SetupOnboardingView({ token, onComplete }: SetupOnboardingViewProps) {
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptDpa, setAcceptDpa] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    staffApi
      .getInvite(token)
      .then((info) => {
        if (!active) return;
        setInvite(info);
        if (info.email) setEmail(info.email);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Invite link is invalid or has expired.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!invite) return;
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!invite.dpaAccepted && !acceptDpa) {
      setError("Please confirm acceptance of the UK GDPR Data Processing Agreement.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await staffApi.completeSetup({
        token,
        email: email.trim(),
        password,
        acceptDpa: invite.dpaAccepted ? undefined : acceptDpa,
      });
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="staff-center">
      <div className="auth-card">
        <h1>School Staff Account Setup</h1>
        {loading ? (
          <p>Validating invite link…</p>
        ) : !invite ? (
          <div className="banner banner--error" role="alert">
            {error || "Invite link is invalid or has expired."}
          </div>
        ) : (
          <form className="form-stack" onSubmit={(e) => void handleSubmit(e)}>
            <p>
              School <strong>{invite.code || "portal"}</strong> · Role:{" "}
              <span className="badge badge--role">{invite.role}</span>
            </p>

            {error && (
              <div className="banner banner--error" role="alert">
                {error}
              </div>
            )}

            {!invite.dpaAccepted && (
              <>
                <div className="dpa-box">
                  <strong>UK GDPR Data Processing Summary ({invite.dpaVersion})</strong>
                  <ul>
                    <li>Your school remains Data Controller; SPLive acts strictly as Data Processor.</li>
                    <li>Storage runs in Cloudflare EU-jurisdiction isolated SQLite storage.</li>
                    <li>No plaintext pupil names are stored on SPLive servers (client-side E2EE vault).</li>
                    <li>Zero ads, zero pupil tracking cookies, zero AI training on pupil data.</li>
                  </ul>
                  <p style={{ marginTop: 8, marginBottom: 0 }}>
                    <a href="/legal/dpa/" target="_blank" rel="noreferrer">Read full DPA</a> ·{" "}
                    <a href="/legal/dpia/" target="_blank" rel="noreferrer">Open printable School DPIA Pack</a>
                  </p>
                </div>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={acceptDpa}
                    onChange={(e) => setAcceptDpa(e.target.checked)}
                    required
                  />
                  <span>
                    I am authorised by the school to accept the UK GDPR Article 28 Data Processing
                    Agreement ({invite.dpaVersion}).
                  </span>
                </label>
              </>
            )}

            <label className="field">
              <span>Staff email address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={Boolean(invite.email)}
                required
                autoComplete="email"
              />
            </label>

            <label className="field">
              <span>Create password (10+ characters)</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={10}
                required
                autoComplete="new-password"
              />
            </label>

            <label className="field">
              <span>Confirm password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={10}
                required
                autoComplete="new-password"
              />
            </label>

            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? "Activating account…" : "Complete Setup & Sign In"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
