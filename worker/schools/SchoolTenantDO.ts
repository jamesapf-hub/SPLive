import { DurableObject } from "cloudflare:workers";
import { handleTenantRequest } from "./tenantLogic";
import type { SqlAdapter } from "./tenantSchema";

export interface SchoolsEnv {
  ASSETS: Fetcher;
  SCHOOLS_REGISTRY: D1Database;
  SCHOOL_TENANTS: DurableObjectNamespace;
  MS_CLIENT_ID?: string;
  MS_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

/**
 * Physically isolated per-school SQLite Durable Object (EU jurisdiction).
 * Stores zero plaintext pupil names — only generated handles, hashed PINs,
 * aggregate learning data, staff RBAC users, and the opaque E2EE roster vault.
 */
export class SchoolTenantDO extends DurableObject<SchoolsEnv> {
  private readonly sqlAdapter: SqlAdapter;

  constructor(ctx: DurableObjectState, env: SchoolsEnv) {
    super(ctx, env);
    this.sqlAdapter = {
      exec: <T extends Record<string, unknown> = Record<string, unknown>>(
        query: string,
        ...bindings: unknown[]
      ) => {
        const cursor = this.ctx.storage.sql.exec<Record<string, SqlStorageValue>>(
          query,
          ...bindings
        );
        return { toArray: () => cursor.toArray() as T[] };
      },
      deleteAll: () => this.ctx.storage.deleteAll(),
    };
  }

  override async fetch(request: Request): Promise<Response> {
    return handleTenantRequest(request, this.sqlAdapter);
  }
}
