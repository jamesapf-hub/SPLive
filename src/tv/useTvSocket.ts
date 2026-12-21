import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientToServerMsg, ServerToClientMsg, TvRole } from "./protocol";

export type SocketStatus = "idle" | "connecting" | "open" | "closed";

interface UseTvSocketOptions {
  code: string | null;
  role: TvRole;
  onMessage?: (msg: ServerToClientMsg) => void;
}

export function useTvSocket({ code, role, onMessage }: UseTvSocketOptions) {
  const [status, setStatus] = useState<SocketStatus>(code ? "connecting" : "idle");
  const [tvConnected, setTvConnected] = useState(role === "tv");
  const [phoneConnected, setPhoneConnected] = useState(role === "phone");

  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const manualCloseRef = useRef(false);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const clearTimers = () => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingTimerRef.current !== null) {
      window.clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
  };

  useEffect(() => {
    setTvConnected(role === "tv");
    setPhoneConnected(role === "phone");
    if (!code) {
      clearTimers();
      setStatus("idle");
      return undefined;
    }

    manualCloseRef.current = false;
    let attempt = 0;

    const connect = () => {
      if (manualCloseRef.current) return;
      setStatus("connecting");

      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${proto}//${window.location.host}/ws/tv/${code}?role=${role}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.addEventListener("open", () => {
        attempt = 0;
        setStatus("open");
        if (pingTimerRef.current !== null) {
          window.clearInterval(pingTimerRef.current);
        }
        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 45000);
      });

      ws.addEventListener("message", (event) => {
        if (typeof event.data !== "string") return;
        let parsed: ServerToClientMsg;
        try {
          parsed = JSON.parse(event.data) as ServerToClientMsg;
        } catch {
          return;
        }
        if (parsed.type === "presence") {
          setTvConnected(parsed.tvConnected);
          setPhoneConnected(parsed.phoneConnected);
        }
        onMessageRef.current?.(parsed);
      });

      ws.addEventListener("close", () => {
        clearTimers();
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        setTvConnected(role === "tv");
        setPhoneConnected(role === "phone");
        if (manualCloseRef.current) {
          setStatus("closed");
          return;
        }
        setStatus("connecting");
        const delay = Math.min(4000, 600 + attempt * 600);
        attempt += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      });

      ws.addEventListener("error", () => {
        try {
          ws.close();
        } catch {
          // Ignore close errors.
        }
      });
    };

    connect();

    return () => {
      manualCloseRef.current = true;
      clearTimers();
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        try {
          ws.close(1000, "Unmount");
        } catch {
          // Ignore close errors.
        }
      }
    };
  }, [code, role]);

  const send = useCallback((msg: ClientToServerMsg) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }, []);

  const disconnect = useCallback(() => {
    manualCloseRef.current = true;
    clearTimers();
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        ws.close(1000, "User disconnect");
      } catch {
        // Ignore close errors.
      }
    }
    setTvConnected(role === "tv");
    setPhoneConnected(role === "phone");
    setStatus("closed");
  }, [role]);

  return { status, tvConnected, phoneConnected, send, disconnect };
}
