import {
  mergeFeatureFlags,
  parseFeatureFlagsJson,
  type FeatureFlags,
} from "../../src/school/featureFlags";
import type {
  MatRow,
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolTenantStub,
  TenantDiagnostics,
} from "../schools/types";

export interface MatsEnv {
  SCHOOLS_REGISTRY: SchoolRegistryDB;
  getTenantStub(code: string): SchoolTenantStub;
}

export interface SerializedMat {
  id: string;
  name: string;
  notes: string | null;
  schoolCount: number;
  createdAt: number;
  updatedAt: number;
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

function slugMatId(): string {
  return `mat_${crypto.randomUUID().slice(0, 8)}`;
}

export async function listSerializedMats(db: SchoolRegistryDB): Promise<SerializedMat[]> {
  const [matsRes, countsRes] = await Promise.all([
    db
      .prepare("SELECT id, name, notes, created_at, updated_at FROM mats ORDER BY name ASC")
      .all<MatRow>(),
    db
      .prepare("SELECT mat_id, COUNT(*) AS cnt FROM schools WHERE mat_id IS NOT NULL GROUP BY mat_id")
      .all<{ mat_id: string; cnt: number }>(),
  ]);
  const counts = new Map<string, number>();
  for (const row of countsRes.results) {
    counts.set(row.mat_id, Number(row.cnt));
  }
  return matsRes.results.map((m) => ({
    id: m.id,
    name: m.name,
    notes: m.notes,
    schoolCount: counts.get(m.id) ?? 0,
    createdAt: m.created_at,
    updatedAt: m.updated_at,
  }));
}

export async function handleMatsAndDiagnostics(
  request: Request,
  apiPath: string,
  actorEmail: string,
  env: MatsEnv,
  writeAudit: (
    actor: string,
    action: string,
    schoolCode: string,
    details?: Record<string, unknown>
  ) => Promise<void>
): Promise<Response | null> {
  if (apiPath === "/api/admin/mats" && request.method === "GET") {
    const mats = await listSerializedMats(env.SCHOOLS_REGISTRY);
    return noStoreJson({ mats });
  }

  if (apiPath === "/api/admin/mats" && request.method === "POST") {
    let body: { name?: unknown; notes?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 100) {
      return noStoreJson({ error: "MAT name must be 2 to 100 characters." }, 400);
    }
    const notes =
      typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 400) : null;
    const id = slugMatId();
    const now = Date.now();
    await env.SCHOOLS_REGISTRY.prepare(
      "INSERT INTO mats (id, name, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, name, notes, now, now)
      .run();
    await writeAudit(actorEmail, "create_mat", id, { name });
    const mat: SerializedMat = {
      id,
      name,
      notes,
      schoolCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    return noStoreJson({ mat }, 201);
  }

  const matBulkMatch = /^\/api\/admin\/mats\/(mat_[a-z0-9-]+)\/bulk$/.exec(apiPath);
  if (matBulkMatch && request.method === "POST") {
    const matId = matBulkMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT id, name FROM mats WHERE id = ?")
      .bind(matId)
      .first<{ id: string; name: string }>();
    if (!existing) return noStoreJson({ error: "MAT not found." }, 404);

    let body: { featureFlags?: unknown; pilotExpiresAt?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }

    const schoolsRes = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT code, feature_flags_json, pilot_expires_at FROM schools WHERE mat_id = ?"
    )
      .bind(matId)
      .all<Pick<RegistrySchoolRow, "code" | "feature_flags_json" | "pilot_expires_at">>();

    const hasFlags = body.featureFlags && typeof body.featureFlags === "object";
    const hasExpiry = body.pilotExpiresAt !== undefined;
    let parsedExpiry: number | null | undefined;
    if (hasExpiry) {
      if (body.pilotExpiresAt === null || body.pilotExpiresAt === "") {
        parsedExpiry = null;
      } else {
        const n = Number(body.pilotExpiresAt);
        if (!Number.isFinite(n) || n < 0) {
          return noStoreJson({ error: "Invalid pilotExpiresAt timestamp." }, 400);
        }
        parsedExpiry = Math.trunc(n);
      }
    }

    const now = Date.now();
    let updatedCount = 0;
    for (const row of schoolsRes.results) {
      const nextFlags: FeatureFlags = hasFlags
        ? mergeFeatureFlags(parseFeatureFlagsJson(row.feature_flags_json), body.featureFlags)
        : parseFeatureFlagsJson(row.feature_flags_json);
      const nextExpiry = parsedExpiry !== undefined ? parsedExpiry : (row.pilot_expires_at ?? null);
      await env.SCHOOLS_REGISTRY.prepare(
        "UPDATE schools SET feature_flags_json = ?, pilot_expires_at = ?, updated_at = ? WHERE code = ?"
      )
        .bind(JSON.stringify(nextFlags), nextExpiry, now, row.code)
        .run();
      if (hasFlags) {
        await env
          .getTenantStub(row.code)
          .fetch("https://tenant/internal/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ featureFlags: nextFlags }),
          })
          .catch(() => null);
      }
      updatedCount += 1;
    }

    await writeAudit(actorEmail, "mat_bulk_update", matId, {
      updatedCount,
      updatedFlags: hasFlags ? body.featureFlags : undefined,
      updatedExpiry: hasExpiry ? parsedExpiry : undefined,
    });
    return noStoreJson({ ok: true, matId, updatedCount });
  }

  const matMatch = /^\/api\/admin\/mats\/(mat_[a-z0-9-]+)$/.exec(apiPath);
  if (matMatch && request.method === "PATCH") {
    const matId = matMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT id, name, notes, created_at, updated_at FROM mats WHERE id = ?"
    )
      .bind(matId)
      .first<MatRow>();
    if (!existing) return noStoreJson({ error: "MAT not found." }, 404);

    let body: { name?: unknown; notes?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }

    const nextName =
      body.name === undefined
        ? existing.name
        : typeof body.name === "string"
          ? body.name.trim()
          : "";
    if (nextName.length < 2 || nextName.length > 100) {
      return noStoreJson({ error: "MAT name must be 2 to 100 characters." }, 400);
    }
    const nextNotes =
      body.notes === undefined
        ? existing.notes
        : typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim().slice(0, 400)
          : null;
    const now = Date.now();
    await env.SCHOOLS_REGISTRY.prepare(
      "UPDATE mats SET name = ?, notes = ?, updated_at = ? WHERE id = ?"
    )
      .bind(nextName, nextNotes, now, matId)
      .run();
    await writeAudit(actorEmail, "update_mat", matId, { name: nextName });
    const list = await listSerializedMats(env.SCHOOLS_REGISTRY);
    return noStoreJson({ mat: list.find((m) => m.id === matId) ?? null });
  }

  if (matMatch && request.method === "DELETE") {
    const matId = matMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT id, name FROM mats WHERE id = ?")
      .bind(matId)
      .first<{ id: string; name: string }>();
    if (!existing) return noStoreJson({ error: "MAT not found." }, 404);
    await env.SCHOOLS_REGISTRY.prepare("UPDATE schools SET mat_id = NULL WHERE mat_id = ?")
      .bind(matId)
      .run();
    await env.SCHOOLS_REGISTRY.prepare("DELETE FROM mats WHERE id = ?").bind(matId).run();
    await writeAudit(actorEmail, "delete_mat", matId, { name: existing.name });
    return noStoreJson({ deleted: true, id: matId });
  }

  const diagMatch = /^\/api\/admin\/schools\/(\d{4,7})\/diagnostics$/.exec(apiPath);
  if (diagMatch && request.method === "GET") {
    const code = diagMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT code, feature_flags_json, auth_modes_json FROM schools WHERE code = ?"
    )
      .bind(code)
      .first<Pick<RegistrySchoolRow, "code" | "feature_flags_json" | "auth_modes_json">>();
    if (!existing) return noStoreJson({ error: "School not found." }, 404);

    const startedAt = Date.now();
    const res = await env.getTenantStub(code).fetch("https://tenant/internal/diagnostics", {
      headers: {
        "X-School-Feature-Flags": JSON.stringify(
          parseFeatureFlagsJson(existing.feature_flags_json)
        ),
        "X-School-Auth-Modes": existing.auth_modes_json,
      },
    });
    const latencyMs = Math.max(0, Date.now() - startedAt);
    if (!res.ok) {
      return noStoreJson(
        { error: "Unable to read tenant diagnostics.", latencyMs },
        502
      );
    }
    const diagnostics = (await res.json()) as TenantDiagnostics;
    return noStoreJson({ ...diagnostics, latencyMs });
  }

  return null;
}
