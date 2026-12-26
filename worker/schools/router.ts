import {
  parseFeatureFlagsJson,
} from "../../src/school/featureFlags";
import {
  ALL_STAFF_AUTH_MODES,
  isAuthBrokerHost,
  isLocalHost,
  isValidSchoolCode,
  normalizeAuthModes,
  parseSchoolCodeFromHost,
  type StaffAuthMode,
} from "../../src/school/tenantHost";
import { handleAuthBrokerRequest, handleSsoRequest } from "./sso";
import type { RegistrySchoolRow, SchoolsRouterEnv } from "./types";

function parseRegistryAuthModes(raw: string): StaffAuthMode[] {
  try {
    const parsed = normalizeAuthModes(JSON.parse(raw));
    return parsed.length > 0 ? parsed : [...ALL_STAFF_AUTH_MODES];
  } catch {
    return [...ALL_STAFF_AUTH_MODES];
  }
}

function noStoreText(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function noStoreJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function withSchoolHeaders(response: Response, schoolCode: string): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-SPLive-School", schoolCode);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function handleSchoolsRequest(
  request: Request,
  env: SchoolsRouterEnv
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname.startsWith("/internal/")) {
    return noStoreJson({ error: "Forbidden" }, 403);
  }

  if (isAuthBrokerHost(url.hostname)) {
    return handleAuthBrokerRequest(request, url, env);
  }

  let code = parseSchoolCodeFromHost(url.hostname);
  if (!code && isLocalHost(url.hostname)) {
    const devHeader = request.headers.get("X-School-Code")?.trim() ?? "";
    if (isValidSchoolCode(devHeader)) {
      code = devHeader;
    }
  }

  if (!code) {
    return noStoreText("School portal not found.", 404);
  }

  const row = await env.SCHOOLS_REGISTRY.prepare(
    "SELECT code, status, auth_modes_json, max_pupils, dpa_version, dpa_accepted_at, feature_flags_json FROM schools WHERE code = ?"
  )
    .bind(code)
    .first<
      Pick<
        RegistrySchoolRow,
        | "code"
        | "status"
        | "auth_modes_json"
        | "max_pupils"
        | "dpa_version"
        | "dpa_accepted_at"
        | "feature_flags_json"
      >
    >();

  if (!row) {
    return noStoreText("School portal not found.", 404);
  }

  if (row.status === "suspended") {
    return noStoreText(
      "This school portal is currently paused. Contact your school administrator.",
      403
    );
  }

  if (row.status === "pending_delete") {
    return noStoreText("This school portal has been closed.", 410);
  }

  const authModes = parseRegistryAuthModes(row.auth_modes_json);
  const featureFlags = parseFeatureFlagsJson(row.feature_flags_json);

  if (url.pathname === "/api/school/health" && request.method === "GET") {
    return noStoreJson({
      ok: true,
      code: row.code,
      status: row.status,
      authModes,
      featureFlags,
    });
  }

  if (url.pathname === "/api/school/status" && request.method === "GET") {
    const stub = env.getTenantStub(row.code);
    const tenantRes = await stub.fetch("https://tenant/api/school/status");
    const tenantData = (await tenantRes.json()) as Record<string, unknown>;
    return noStoreJson({
      ...tenantData,
      code: row.code,
      status: row.status,
      authModes,
      featureFlags,
    });
  }

  if (url.pathname === "/api/school/logo" && request.method === "GET") {
    const stub = env.getTenantStub(row.code);
    const tenantRes = await stub.fetch("https://tenant/api/school/logo");
    return withSchoolHeaders(tenantRes, row.code);
  }

  const ssoRes = await handleSsoRequest(request, url, row.code, authModes, env);
  if (ssoRes) return ssoRes;

  if (
    url.pathname.startsWith("/api/school/staff/") ||
    url.pathname.startsWith("/api/school/pupil/")
  ) {
    const stub = env.getTenantStub(row.code);
    const forwardedHeaders = new Headers(request.headers);
    forwardedHeaders.set("X-School-Code", row.code);
    forwardedHeaders.set("X-School-Max-Pupils", String(row.max_pupils));
    forwardedHeaders.set("X-School-Auth-Modes", JSON.stringify(authModes));
    forwardedHeaders.set("X-School-Feature-Flags", JSON.stringify(featureFlags));
    forwardedHeaders.set("X-Forwarded-Proto", url.protocol.replace(":", ""));

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const bodyBytes = hasBody ? await request.arrayBuffer() : undefined;
    const forwarded = new Request(`https://tenant${url.pathname}${url.search}`, {
      method: request.method,
      headers: forwardedHeaders,
      ...(hasBody ? { body: bodyBytes } : {}),
    });

    const tenantRes = await stub.fetch(forwarded);
    const dpaSync = tenantRes.headers.get("X-SPLive-Dpa-Accepted");
    if (dpaSync) {
      const [acceptedBy, acceptedAtRaw, version] = dpaSync.split("|");
      const acceptedAt = Number(acceptedAtRaw);
      if (acceptedBy && Number.isFinite(acceptedAt) && version) {
        await env.SCHOOLS_REGISTRY.prepare(
          "UPDATE schools SET dpa_version = ?, dpa_accepted_at = ?, dpa_accepted_by = ?, updated_at = ? WHERE code = ?"
        )
          .bind(version, acceptedAt, acceptedBy, acceptedAt, row.code)
          .run();
      }
    }

    const wipedSync = tenantRes.headers.get("X-SPLive-School-Wiped");
    if (wipedSync) {
      const [wipedCode, actorEmail] = wipedSync.split("|");
      if (wipedCode === row.code) {
        await env.SCHOOLS_REGISTRY.prepare("DELETE FROM schools WHERE code = ?")
          .bind(row.code)
          .run();
        await env.SCHOOLS_REGISTRY.prepare(
          "INSERT INTO admin_audit_log (id, actor_email, action, school_code, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        )
          .bind(
            crypto.randomUUID(),
            actorEmail || "school-admin",
            "school_self_wipe",
            row.code,
            JSON.stringify({ wiped: true }),
            Date.now()
          )
          .run();
      }
    }

    const outHeaders = new Headers(tenantRes.headers);
    outHeaders.delete("X-SPLive-Dpa-Accepted");
    outHeaders.delete("X-SPLive-School-Wiped");
    outHeaders.set("Cache-Control", "no-store");
    outHeaders.set("X-Content-Type-Options", "nosniff");
    outHeaders.set("Referrer-Policy", "no-referrer");
    outHeaders.set("X-SPLive-School", row.code);
    return new Response(tenantRes.body, {
      status: tenantRes.status,
      statusText: tenantRes.statusText,
      headers: outHeaders,
    });
  }

  if (url.pathname.startsWith("/api/school/")) {
    return noStoreJson({ error: "Not found" }, 404);
  }

  if (
    url.pathname === "/staff" ||
    url.pathname === "/staff/" ||
    url.pathname === "/staff/setup" ||
    url.pathname === "/staff/setup/"
  ) {
    const staffAssetReq = new Request(new URL("/staff/index.html", url.origin), {
      method: request.method,
      headers: request.headers,
    });
    const assetRes = await env.ASSETS.fetch(staffAssetReq);
    return withSchoolHeaders(assetRes, row.code);
  }

  if (url.pathname === "/farm" || url.pathname === "/farm/") {
    const farmAssetReq = new Request(new URL("/farm/index.html", url.origin), {
      method: request.method,
      headers: request.headers,
    });
    const assetRes = await env.ASSETS.fetch(farmAssetReq);
    return withSchoolHeaders(assetRes, row.code);
  }

  const assetRes = await env.ASSETS.fetch(request);
  return withSchoolHeaders(assetRes, row.code);
}
