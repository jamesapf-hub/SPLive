import { handleAdminRequest } from "./router";

export interface AdminEnv {
  ASSETS: Fetcher;
  SCHOOLS_REGISTRY: D1Database;
  SCHOOL_TENANTS: DurableObjectNamespace;
  ADMIN_ALLOWED_EMAILS?: string;
  LOCAL_DEV_ADMIN_EMAIL?: string;
  BREAKGLASS_PASSWORD_HASH?: string;
  BREAKGLASS_TOTP_SECRET?: string;
}

export default {
  async fetch(request: Request, env: AdminEnv): Promise<Response> {
    return handleAdminRequest(request, {
      ASSETS: env.ASSETS,
      SCHOOLS_REGISTRY: env.SCHOOLS_REGISTRY,
      ADMIN_ALLOWED_EMAILS: env.ADMIN_ALLOWED_EMAILS,
      LOCAL_DEV_ADMIN_EMAIL: env.LOCAL_DEV_ADMIN_EMAIL,
      BREAKGLASS_PASSWORD_HASH: env.BREAKGLASS_PASSWORD_HASH,
      BREAKGLASS_TOTP_SECRET: env.BREAKGLASS_TOTP_SECRET,
      getTenantStub: (code: string) => {
        const eu = env.SCHOOL_TENANTS.jurisdiction("eu");
        return eu.get(eu.idFromName(code));
      },
    });
  },
} satisfies ExportedHandler<AdminEnv>;
