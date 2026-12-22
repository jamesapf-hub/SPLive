import { SchoolTenantDO, type SchoolsEnv } from "./SchoolTenantDO";
import { handleSchoolsRequest } from "./router";

export { SchoolTenantDO, type SchoolsEnv };

export default {
  async fetch(request: Request, env: SchoolsEnv): Promise<Response> {
    return handleSchoolsRequest(request, {
      ASSETS: env.ASSETS,
      SCHOOLS_REGISTRY: env.SCHOOLS_REGISTRY,
      MS_CLIENT_ID: env.MS_CLIENT_ID,
      MS_CLIENT_SECRET: env.MS_CLIENT_SECRET,
      GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: env.GOOGLE_CLIENT_SECRET,
      getTenantStub: (code: string) => {
        const eu = env.SCHOOL_TENANTS.jurisdiction("eu");
        return eu.get(eu.idFromName(code));
      },
    });
  },
} satisfies ExportedHandler<SchoolsEnv>;
