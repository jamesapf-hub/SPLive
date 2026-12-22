import {
  ALL_STAFF_AUTH_MODES,
  AUTH_BROKER_ORIGIN,
  buildSchoolOrigin,
  isValidSchoolCode,
  normalizeAuthModes,
  type StaffAuthMode,
} from "../../src/school/tenantHost";
import { randomTokenHex } from "./crypto";
import { noStoreJson } from "./tenantSchema";
import type { RegistrySchoolRow, SchoolsRouterEnv } from "./types";

export type SsoProvider = "microsoft" | "google";

interface ProviderConfig {
  clientId?: string;
  clientSecret?: string;
  authorizeUrl: string;
  tokenUrl: string;
  userinfoUrl: string;
}

function getProviderConfig(provider: SsoProvider, env: SchoolsRouterEnv): ProviderConfig {
  if (provider === "microsoft") {
    return {
      clientId: env.MS_CLIENT_ID?.trim(),
      clientSecret: env.MS_CLIENT_SECRET?.trim(),
      authorizeUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
      tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
      userinfoUrl: "https://graph.microsoft.com/oidc/userinfo",
    };
  }
  return {
    clientId: env.GOOGLE_CLIENT_ID?.trim(),
    clientSecret: env.GOOGLE_CLIENT_SECRET?.trim(),
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userinfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const json = atob(padded + "=".repeat(padLen));
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function pkceChallengeS256(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

function redirectResponse(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function parseRegistryAuthModes(raw: string): StaffAuthMode[] {
  try {
    const parsed = normalizeAuthModes(JSON.parse(raw));
    return parsed.length > 0 ? parsed : [...ALL_STAFF_AUTH_MODES];
  } catch {
    return [...ALL_STAFF_AUTH_MODES];
  }
}

/**
 * Starts OAuth2 + PKCE SSO from a school portal (`learn-<URN>.splive.uk`).
 * Stores the single-use `codeVerifier` inside that school's own isolated DO
 * and always uses the single central `https://auth.splive.uk/sso/callback/*` URI.
 */
export async function handleSsoRequest(
  request: Request,
  url: URL,
  schoolCode: string,
  authModes: StaffAuthMode[],
  env: SchoolsRouterEnv
): Promise<Response | null> {
  if (request.method !== "GET") return null;

  const startMatch = /^\/api\/school\/staff\/sso\/(microsoft|google)$/.exec(url.pathname);
  if (!startMatch) return null;

  const provider = startMatch[1] as SsoProvider;
  if (!authModes.includes(provider)) {
    return noStoreJson({ error: `${provider} SSO is disabled for this school.` }, 403);
  }

  const config = getProviderConfig(provider, env);
  if (!config.clientId || !config.clientSecret) {
    return noStoreJson(
      {
        error:
          "SSO provider OAuth credentials are not configured on this environment yet. Use Dedicated School User List sign-in.",
      },
      501
    );
  }

  const codeVerifier = randomTokenHex(32);
  const codeChallenge = await pkceChallengeS256(codeVerifier);
  const stateRes = await env.getTenantStub(schoolCode).fetch("https://tenant/internal/sso-state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider, codeVerifier }),
  });
  if (!stateRes.ok) {
    return noStoreJson({ error: "Unable to initiate SSO session." }, 502);
  }
  const { stateToken } = (await stateRes.json()) as { stateToken: string };
  const state = `${schoolCode}.${stateToken}`;

  const callbackBase = (env.AUTH_BROKER_ORIGIN ?? AUTH_BROKER_ORIGIN).replace(/\/+$/, "");
  const redirectUri = `${callbackBase}/sso/callback/${provider}`;

  const authUrl = new URL(config.authorizeUrl);
  authUrl.searchParams.set("client_id", config.clientId);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  return redirectResponse(authUrl.toString());
}

/**
 * Central OAuth callback broker running on `https://auth.splive.uk`.
 * One single redirect URI registered in Microsoft Entra & Google works for
 * all 20,000+ `learn-<URN>.splive.uk` schools without wildcard redirect URIs.
 */
export async function handleAuthBrokerRequest(
  request: Request,
  url: URL,
  env: SchoolsRouterEnv
): Promise<Response> {
  if (request.method !== "GET") {
    return noStoreJson({ error: "Method not allowed" }, 405);
  }

  const match = /^\/sso\/callback\/(microsoft|google)$/.exec(url.pathname);
  if (!match) {
    return noStoreJson({ error: "Auth broker endpoint not found." }, 404);
  }
  const provider = match[1] as SsoProvider;
  const config = getProviderConfig(provider, env);
  if (!config.clientId || !config.clientSecret) {
    return noStoreJson({ error: "SSO provider OAuth credentials are not configured." }, 501);
  }

  const stateParam = url.searchParams.get("state")?.trim() ?? "";
  const dotIdx = stateParam.indexOf(".");
  const schoolCode = dotIdx > 0 ? stateParam.slice(0, dotIdx) : "";
  const stateToken = dotIdx > 0 ? stateParam.slice(dotIdx + 1) : "";
  if (!isValidSchoolCode(schoolCode) || !stateToken) {
    return noStoreJson({ error: "Invalid or expired SSO state." }, 400);
  }

  const schoolOrigin = buildSchoolOrigin(schoolCode);
  if (url.searchParams.get("error")) {
    return redirectResponse(`${schoolOrigin}/staff/?ssoError=cancelled`);
  }

  const row = await env.SCHOOLS_REGISTRY.prepare(
    "SELECT code, status, auth_modes_json FROM schools WHERE code = ?"
  )
    .bind(schoolCode)
    .first<Pick<RegistrySchoolRow, "code" | "status" | "auth_modes_json">>();
  if (!row || row.status === "suspended" || row.status === "pending_delete") {
    return noStoreJson({ error: "School portal is unavailable." }, 404);
  }

  const authModes = parseRegistryAuthModes(row.auth_modes_json);
  if (!authModes.includes(provider)) {
    return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
  }

  const code = url.searchParams.get("code")?.trim() ?? "";
  if (!code) {
    return noStoreJson({ error: "Missing authorization code." }, 400);
  }

  const stub = env.getTenantStub(schoolCode);
  const consumeRes = await stub.fetch("https://tenant/internal/sso-consume-state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stateToken, provider }),
  });
  if (!consumeRes.ok) {
    return noStoreJson({ error: "Invalid or expired SSO state." }, 400);
  }
  const { codeVerifier } = (await consumeRes.json()) as { codeVerifier: string };

  const callbackBase = (env.AUTH_BROKER_ORIGIN ?? AUTH_BROKER_ORIGIN).replace(/\/+$/, "");
  const redirectUri = `${callbackBase}/sso/callback/${provider}`;
  const fetchFn = env.SSO_FETCH ?? fetch;

  try {
    const tokenRes = await fetchFn(config.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: redirectUri,
        code,
        code_verifier: codeVerifier,
      }).toString(),
    });
    if (!tokenRes.ok) {
      return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
    }
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      id_token?: string;
    };
    if (!tokenData.access_token) {
      return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
    }

    const idClaims = tokenData.id_token ? decodeJwtPayload(tokenData.id_token) : null;
    const tid = typeof idClaims?.tid === "string" ? idClaims.tid : undefined;
    const hd = typeof idClaims?.hd === "string" ? idClaims.hd : undefined;
    const groups = Array.isArray(idClaims?.groups)
      ? idClaims.groups.filter((g): g is string => typeof g === "string")
      : undefined;

    const userRes = await fetchFn(config.userinfoUrl, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
    }
    const userInfo = (await userRes.json()) as { email?: unknown; email_verified?: unknown };
    const email = typeof userInfo.email === "string" ? userInfo.email.trim().toLowerCase() : "";
    if (!email || userInfo.email_verified === false) {
      return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
    }

    const issueRes = await stub.fetch("https://tenant/internal/sso-issue-ticket", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-School-Auth-Modes": JSON.stringify(authModes),
      },
      body: JSON.stringify({ email, provider, tid, hd, groups }),
    });

    if (!issueRes.ok) {
      const errBody = (await issueRes.json().catch(() => null)) as { error?: string } | null;
      const errCode =
        errBody?.error === "domain_not_allowed" || errBody?.error === "tenant_mismatch"
          ? errBody.error
          : "not_invited";
      return redirectResponse(`${schoolOrigin}/staff/?ssoError=${errCode}`);
    }

    const { ticket } = (await issueRes.json()) as { ticket: string };
    return redirectResponse(
      `${schoolOrigin}/api/school/staff/sso/finish?ticket=${encodeURIComponent(ticket)}`
    );
  } catch {
    return redirectResponse(`${schoolOrigin}/staff/?ssoError=failed`);
  }
}
