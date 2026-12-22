import type { StaffAuthMode } from "../../src/school/tenantHost";
import { randomTokenHex, timingSafeEqual } from "./crypto";
import { isHttpsRequest, noStoreJson, parseCookie } from "./tenantSchema";
import type { SchoolsRouterEnv } from "./types";

export type SsoProvider = "microsoft" | "google";

const SSO_STATE_COOKIE = "splive_sso_state";
const SSO_STATE_MAX_AGE_SEC = 600;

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

async function pkceChallengeS256(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

function buildStateCookie(
  value: { state: string; codeVerifier: string; provider: SsoProvider },
  isSecure: boolean
): string {
  const secure = isSecure ? "; Secure" : "";
  const encoded = encodeURIComponent(JSON.stringify(value));
  return `${SSO_STATE_COOKIE}=${encoded}; HttpOnly; SameSite=Lax; Path=/api/school/staff/sso/; Max-Age=${SSO_STATE_MAX_AGE_SEC}${secure}`;
}

function clearStateCookie(isSecure: boolean): string {
  const secure = isSecure ? "; Secure" : "";
  return `${SSO_STATE_COOKIE}=; HttpOnly; SameSite=Lax; Path=/api/school/staff/sso/; Max-Age=0${secure}`;
}

function redirectWithCookies(location: string, cookies: string[]): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  for (const c of cookies) {
    headers.append("Set-Cookie", c);
  }
  return new Response(null, { status: 302, headers });
}

export async function handleSsoRequest(
  request: Request,
  url: URL,
  schoolCode: string,
  authModes: StaffAuthMode[],
  env: SchoolsRouterEnv
): Promise<Response | null> {
  if (request.method !== "GET") return null;

  const startMatch = /^\/api\/school\/staff\/sso\/(microsoft|google)$/.exec(url.pathname);
  const callbackMatch = /^\/api\/school\/staff\/sso\/callback\/(microsoft|google)$/.exec(
    url.pathname
  );
  if (!startMatch && !callbackMatch) return null;

  const provider = (startMatch ? startMatch[1] : callbackMatch![1]) as SsoProvider;
  const isSecure = isHttpsRequest(request);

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

  const redirectUri = `${url.origin}/api/school/staff/sso/callback/${provider}`;

  if (startMatch) {
    const state = randomTokenHex(24);
    const codeVerifier = randomTokenHex(32);
    const codeChallenge = await pkceChallengeS256(codeVerifier);

    const authUrl = new URL(config.authorizeUrl);
    authUrl.searchParams.set("client_id", config.clientId);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("prompt", "select_account");

    return redirectWithCookies(authUrl.toString(), [
      buildStateCookie({ state, codeVerifier, provider }, isSecure),
    ]);
  }

  // --- OAuth Callback ---
  const clearCookie = clearStateCookie(isSecure);
  if (url.searchParams.get("error")) {
    return redirectWithCookies("/staff/?ssoError=cancelled", [clearCookie]);
  }

  const code = url.searchParams.get("code")?.trim() ?? "";
  const stateParam = url.searchParams.get("state")?.trim() ?? "";
  const rawStateCookie = parseCookie(request, SSO_STATE_COOKIE);
  if (!code || !stateParam || !rawStateCookie) {
    return noStoreJson({ error: "Invalid or expired SSO state." }, 400, {
      "Set-Cookie": clearCookie,
    });
  }

  let parsedState: { state?: string; codeVerifier?: string; provider?: string };
  try {
    parsedState = JSON.parse(rawStateCookie) as typeof parsedState;
  } catch {
    return noStoreJson({ error: "Invalid or expired SSO state." }, 400, {
      "Set-Cookie": clearCookie,
    });
  }

  if (
    parsedState.provider !== provider ||
    typeof parsedState.state !== "string" ||
    typeof parsedState.codeVerifier !== "string" ||
    !timingSafeEqual(parsedState.state, stateParam)
  ) {
    return noStoreJson({ error: "Invalid or expired SSO state." }, 400, {
      "Set-Cookie": clearCookie,
    });
  }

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
        code_verifier: parsedState.codeVerifier,
      }).toString(),
    });
    if (!tokenRes.ok) {
      return redirectWithCookies("/staff/?ssoError=failed", [clearCookie]);
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return redirectWithCookies("/staff/?ssoError=failed", [clearCookie]);
    }

    const userRes = await fetchFn(config.userinfoUrl, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      return redirectWithCookies("/staff/?ssoError=failed", [clearCookie]);
    }
    const userInfo = (await userRes.json()) as {
      email?: unknown;
      email_verified?: unknown;
    };
    const email = typeof userInfo.email === "string" ? userInfo.email.trim().toLowerCase() : "";
    if (!email || userInfo.email_verified === false) {
      return redirectWithCookies("/staff/?ssoError=failed", [clearCookie]);
    }

    const tenantRes = await env.getTenantStub(schoolCode).fetch("https://tenant/internal/sso-login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-Proto": isSecure ? "https" : "http",
        "X-School-Auth-Modes": JSON.stringify(authModes),
      },
      body: JSON.stringify({ email, provider }),
    });

    if (!tenantRes.ok) {
      return redirectWithCookies("/staff/?ssoError=not_invited", [clearCookie]);
    }

    const sessionCookie = tenantRes.headers.get("Set-Cookie");
    const cookies = sessionCookie ? [clearCookie, sessionCookie] : [clearCookie];
    return redirectWithCookies("/staff/", cookies);
  } catch {
    return redirectWithCookies("/staff/?ssoError=failed", [clearCookie]);
  }
}
