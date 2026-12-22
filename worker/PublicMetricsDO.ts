import { DurableObject } from "cloudflare:workers";
import {
  handlePublicMetricsRequest,
  type LiveTabEntry,
  type MetricsSqlAdapter,
} from "./publicMetricsLogic";

type PublicMetricsEnv = Record<string, never>;

/**
 * Anonymous, zero-cookie, zero-IP aggregate counter for learn.splive.uk.
 * Tracks ephemeral 90-second live tab counts in RAM and daily aggregate totals in SQLite.
 */
export class PublicMetricsDO extends DurableObject<PublicMetricsEnv> {
  private readonly liveMap = new Map<string, LiveTabEntry>();
  private readonly seenInitSet = new Set<string>();
  private readonly sqlAdapter: MetricsSqlAdapter;

  constructor(ctx: DurableObjectState, env: PublicMetricsEnv) {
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
    };
  }

  override async fetch(request: Request): Promise<Response> {
    return handlePublicMetricsRequest(
      request,
      this.sqlAdapter,
      this.liveMap,
      this.seenInitSet
    );
  }
}
