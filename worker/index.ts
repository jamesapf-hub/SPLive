import { isValidRoomCode, normalizeRoomCode } from "../src/tv/protocol";
import { PublicMetricsDO } from "./PublicMetricsDO";
import { TvRelayDO, type TvEnv } from "./TvRelayDO";

export { PublicMetricsDO, TvRelayDO };

interface LearnEnv extends TvEnv {
  PUBLIC_METRICS: DurableObjectNamespace;
}

function randomFourDigitCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const num = 1000 + (buf[0] % 9000);
  return String(num);
}

export default {
  async fetch(request: Request, env: LearnEnv): Promise<Response> {
    const url = new URL(request.url);

    // Anonymous zero-cookie public metrics (never exposes /internal/metrics).
    if (
      request.method === "POST" &&
      (url.pathname === "/api/public/ping" ||
        url.pathname === "/api/public/bye" ||
        url.pathname === "/api/public/round")
    ) {
      const subPath = url.pathname.slice("/api/public".length);
      const stub = env.PUBLIC_METRICS.get(env.PUBLIC_METRICS.idFromName("global"));
      const body = await request.arrayBuffer();
      return stub.fetch(`https://metrics${subPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    }

    if (url.pathname.startsWith("/api/public/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    // Allocate a collision-free 4-digit TV pairing code.
    if (url.pathname === "/api/tv/room" && request.method === "POST") {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const code = randomFourDigitCode();
        const stub = env.TV_ROOMS.get(env.TV_ROOMS.idFromName(code));
        const res = await stub.fetch("https://tv-relay/status");
        const data = (await res.json()) as { active?: boolean };
        if (!data.active) {
          return Response.json(
            { code },
            {
              headers: {
                "Cache-Control": "no-store",
              },
            }
          );
        }
      }
      return Response.json(
        { error: "Unable to allocate TV code. Please try again." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Upgrade WebSocket connection for TV Display or Phone Remote.
    const wsMatch = /^\/ws\/tv\/(\d{4})$/.exec(url.pathname);
    if (wsMatch) {
      const code = normalizeRoomCode(wsMatch[1]);
      if (!isValidRoomCode(code)) {
        return new Response("Invalid TV code", { status: 400 });
      }
      const role = url.searchParams.get("role");
      if (role !== "tv" && role !== "phone") {
        return new Response("Invalid role", { status: 400 });
      }
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426 });
      }
      const stub = env.TV_ROOMS.get(env.TV_ROOMS.idFromName(code));
      return stub.fetch(request);
    }

    if (url.pathname.startsWith("/api/tv/") || url.pathname.startsWith("/ws/tv/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    if (
      url.pathname === "/staff" ||
      url.pathname.startsWith("/staff/") ||
      url.pathname === "/farm" ||
      url.pathname.startsWith("/farm/") ||
      url.pathname.startsWith("/api/school/")
    ) {
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<LearnEnv>;
