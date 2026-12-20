import { DurableObject } from "cloudflare:workers";
import {
  TV_IDLE_TTL_MS,
  TV_MAX_PAYLOAD_BYTES,
  type ClientToServerMsg,
  type ServerToClientMsg,
  type TvRole,
} from "../src/tv/protocol";

export interface TvEnv {
  ASSETS: Fetcher;
  TV_ROOMS: DurableObjectNamespace<TvRelayDO>;
}

const STATE_KEY = "latest_state";

/**
 * Lightweight 1-to-1 relay Durable Object (TV Display <-> Phone Remote)
 * using WebSocket Hibernation + SQLite storage so idle rooms cost zero compute.
 */
export class TvRelayDO extends DurableObject<TvEnv> {
  private async refreshIdleAlarm(): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + TV_IDLE_TTL_MS);
  }

  private getPresence(): { tvConnected: boolean; phoneConnected: boolean } {
    return {
      tvConnected: this.ctx.getWebSockets("tv").length > 0,
      phoneConnected: this.ctx.getWebSockets("phone").length > 0,
    };
  }

  private sendJson(ws: WebSocket, msg: ServerToClientMsg): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore closed/broken sockets; webSocketClose cleans up.
    }
  }

  private broadcastPresence(): void {
    const msg: ServerToClientMsg = {
      type: "presence",
      ...this.getPresence(),
    };
    const encoded = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(encoded);
      } catch {
        // Ignore closed/broken sockets.
      }
    }
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/status") {
      const active = this.ctx.getWebSockets().length > 0;
      return Response.json({ active }, { headers: { "Cache-Control": "no-store" } });
    }

    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const roleParam = url.searchParams.get("role");
    if (roleParam !== "tv" && roleParam !== "phone") {
      return new Response("Invalid role", { status: 400 });
    }
    const role: TvRole = roleParam;

    // Enforce clean 1-to-1 pairing: replace any stale socket with the same role.
    for (const existing of this.ctx.getWebSockets(role)) {
      try {
        existing.close(1000, "Replaced");
      } catch {
        // Ignore close errors.
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [role]);

    await this.refreshIdleAlarm();

    // Send latest screen state immediately so TV/Phone reconnects recover cleanly.
    const savedState = await this.ctx.storage.get<string>(STATE_KEY);
    if (role === "tv" && savedState) {
      try {
        server.send(savedState);
      } catch {
        // Ignore send errors.
      }
    }

    this.broadcastPresence();

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  override async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return;
    if (message.length > TV_MAX_PAYLOAD_BYTES) {
      this.sendJson(ws, { type: "error", message: "Message too large." });
      return;
    }

    let parsed: ClientToServerMsg;
    try {
      parsed = JSON.parse(message) as ClientToServerMsg;
    } catch {
      return;
    }

    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) return;

    await this.refreshIdleAlarm();

    if (parsed.type === "ping") {
      this.sendJson(ws, { type: "pong" });
      return;
    }

    const tags = this.ctx.getTags(ws);
    if (!tags.includes("phone")) {
      return;
    }

    if (parsed.type === "state" && parsed.state && typeof parsed.state === "object") {
      const relayPayload = JSON.stringify({ type: "state", state: parsed.state });
      await this.ctx.storage.put(STATE_KEY, relayPayload);
      for (const tv of this.ctx.getWebSockets("tv")) {
        try {
          tv.send(relayPayload);
        } catch {
          // Ignore send errors.
        }
      }
      return;
    }

    if (parsed.type === "audio") {
      const validActions = new Set(["word", "slow", "sentence", "dictation", "stop"]);
      if (!validActions.has(parsed.action)) return;
      const relayPayload = JSON.stringify({
        type: "audio",
        action: parsed.action,
        ...(typeof parsed.wordId === "string" ? { wordId: parsed.wordId } : {}),
      });
      for (const tv of this.ctx.getWebSockets("tv")) {
        try {
          tv.send(relayPayload);
        } catch {
          // Ignore send errors.
        }
      }
    }
  }

  override async webSocketClose(): Promise<void> {
    this.broadcastPresence();
  }

  override async webSocketError(): Promise<void> {
    this.broadcastPresence();
  }

  override async alarm(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, "Session expired");
      } catch {
        // Ignore close errors.
      }
    }
    await this.ctx.storage.deleteAll();
  }
}
