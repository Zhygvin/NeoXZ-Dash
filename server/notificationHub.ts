import crypto from "crypto";
import type { Server as HttpServer, IncomingMessage } from "http";
import { WebSocketServer, WebSocket } from "ws";
import {
  AUTHORIZED_SOVEREIGN_PRINCIPAL,
  sanitizeAndInspectObject,
  verifySovereignToken,
  type SovereignTokenPayload,
} from "./securityMiddleware";

export type NotificationCategory = "important_event" | "new_feature" | "recommendation";

export interface ServerNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  timestamp: string;
  linkTab?: string;
  actionLabel?: string;
  source?: string;
}

export interface ServerNotificationInput {
  id?: string;
  userId?: string;
  title: string;
  message: string;
  category: NotificationCategory;
  linkTab?: string;
  actionLabel?: string;
  source?: string;
}

interface AuthenticatedWsClient {
  ws: WebSocket;
  id: string;
  principal: SovereignTokenPayload;
  connectedAt: string;
  isAlive: boolean;
}

const VALID_CATEGORIES = new Set<NotificationCategory>([
  "important_event",
  "new_feature",
  "recommendation",
]);

const MAX_NOTIFICATIONS = 150;
const AUTH_TIMEOUT_MS = 5000;
const WS_HEARTBEAT_INTERVAL_MS = 30000;

const SEED_SERVER_NOTIFICATIONS: ServerNotification[] = [
  {
    id: "notif-srv-seed-1",
    userId: "sovereign-node-neilbalog07",
    title: "Real-Time WebSocket Notification Hub Online",
    message:
      "Authenticated WebSocket channel (/ws/notifications) bound to port 3000 HTTP server with live Sovereign push delivery.",
    category: "important_event",
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    linkTab: "dashboard",
    actionLabel: "View Telemetry",
    source: "notification-hub",
  },
  {
    id: "notif-srv-seed-2",
    userId: "sovereign-node-neilbalog07",
    title: "IBM Quantum Hardware Bound",
    message:
      "IBM Quantum Cloud CRN node registered. Eagle (127Q) and Heron (133Q) processors are ready for Qiskit runtime jobs.",
    category: "new_feature",
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    linkTab: "quantum",
    actionLabel: "Explore Quantum",
    source: "quantum-registry",
  },
  {
    id: "notif-srv-seed-3",
    userId: "sovereign-node-neilbalog07",
    title: "Transpiler Optimization Suggestion",
    message:
      "Optimization level 3 is recommended for quantum circuits on ibm_sherbrooke to reduce CNOT depth and improve fidelity.",
    category: "recommendation",
    read: true,
    timestamp: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
    linkTab: "quantum",
    actionLabel: "Tune Transpiler",
    source: "qiskit-advisor",
  },
];

let notificationStore: ServerNotification[] = [...SEED_SERVER_NOTIFICATIONS];
let lastBroadcastAt: string | null = null;
const connectedClients = new Set<AuthenticatedWsClient>();
let wssInstance: WebSocketServer | null = null;
let heartbeatTimer: NodeJS.Timeout | null = null;

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function normalizeCategory(raw: unknown): NotificationCategory {
  if (typeof raw === "string" && VALID_CATEGORIES.has(raw as NotificationCategory)) {
    return raw as NotificationCategory;
  }
  return "important_event";
}

function computeUnreadCount(): number {
  return notificationStore.reduce((acc, item) => (item.read ? acc : acc + 1), 0);
}

function safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Socket may have closed concurrently
  }
}

function broadcastEvent(
  payload: Record<string, unknown>,
  excludeClientId?: string
): void {
  lastBroadcastAt = new Date().toISOString();
  const message = JSON.stringify({
    ...payload,
    activeClients: connectedClients.size,
    unreadCount: computeUnreadCount(),
    serverTime: lastBroadcastAt,
  });

  for (const client of connectedClients) {
    if (excludeClientId && client.id === excludeClientId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(message);
      } catch {
        // Ignore broken sockets; heartbeat/close handler will prune
      }
    }
  }
}

export function listServerNotifications(): ServerNotification[] {
  return [...notificationStore];
}

export function getNotificationHubStatus() {
  return {
    wsPath: "/ws/notifications",
    initialized: wssInstance !== null,
    activeClients: connectedClients.size,
    totalNotifications: notificationStore.length,
    unreadCount: computeUnreadCount(),
    lastBroadcastAt,
    principal: AUTHORIZED_SOVEREIGN_PRINCIPAL.email,
  };
}

export function emitServerNotification(
  input: ServerNotificationInput
): ServerNotification {
  const title = clampString(input.title, 256) || "System Notification";
  const message = clampString(input.message, 1024) || "Update recorded.";
  const category = normalizeCategory(input.category);
  const linkTab = clampString(input.linkTab, 64) || undefined;
  const actionLabel = clampString(input.actionLabel, 128) || undefined;
  const source = clampString(input.source, 64) || undefined;
  const userId =
    clampString(input.userId, 128) || "sovereign-node-neilbalog07";
  const id =
    clampString(input.id, 128) ||
    `notif-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;

  const existing = notificationStore.find((n) => n.id === id);
  if (existing) {
    return existing;
  }

  const created: ServerNotification = {
    id,
    userId,
    title,
    message,
    category,
    read: false,
    timestamp: new Date().toISOString(),
    ...(linkTab ? { linkTab } : {}),
    ...(actionLabel ? { actionLabel } : {}),
    ...(source ? { source } : {}),
  };

  notificationStore = [created, ...notificationStore].slice(0, MAX_NOTIFICATIONS);

  broadcastEvent({
    event: "notification:created",
    notification: created,
  });

  return created;
}

export function markServerNotificationRead(
  id: string
): ServerNotification | null {
  const cleanId = clampString(id, 128);
  if (!cleanId) return null;

  let updatedItem: ServerNotification | null = null;
  notificationStore = notificationStore.map((item) => {
    if (item.id !== cleanId) return item;
    updatedItem = item.read ? item : { ...item, read: true };
    return updatedItem;
  });

  if (updatedItem) {
    broadcastEvent({
      event: "notification:updated",
      notification: updatedItem,
    });
  }

  return updatedItem;
}

export function markAllServerNotificationsRead(): number {
  let updatedCount = 0;
  notificationStore = notificationStore.map((item) => {
    if (item.read) return item;
    updatedCount++;
    return { ...item, read: true };
  });

  if (updatedCount > 0) {
    broadcastEvent({
      event: "notifications:read_all",
      updatedCount,
    });
  }

  return updatedCount;
}

export function deleteServerNotification(id: string): boolean {
  const cleanId = clampString(id, 128);
  if (!cleanId) return false;

  const prevLen = notificationStore.length;
  notificationStore = notificationStore.filter((item) => item.id !== cleanId);
  const removed = notificationStore.length < prevLen;

  if (removed) {
    broadcastEvent({
      event: "notification:deleted",
      id: cleanId,
    });
  }

  return removed;
}

export function clearServerNotifications(): number {
  const clearedCount = notificationStore.length;
  notificationStore = [];

  broadcastEvent({
    event: "notifications:cleared",
    clearedCount,
  });

  return clearedCount;
}

function isAllowedUpgradeOrigin(req: IncomingMessage): boolean {
  const originHeader = req.headers.origin;
  const hostHeader = req.headers.host;

  // Non-browser native/CLI WS clients may omit Origin when authenticating with HMAC token
  if (!originHeader) return true;
  if (!hostHeader) return false;

  try {
    const parsedOrigin = new URL(originHeader);
    return parsedOrigin.host === hostHeader;
  } catch {
    return false;
  }
}

export function initNotificationWebSocketServer(httpServer: HttpServer): WebSocketServer {
  if (wssInstance) {
    return wssInstance;
  }

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 64 * 1024,
  });
  wssInstance = wss;

  httpServer.on("upgrade", (req, socket, head) => {
    let pathname = "/";
    try {
      pathname = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
    } catch {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
      socket.destroy();
      return;
    }

    if (pathname !== "/ws/notifications") {
      return;
    }

    if (!isAllowedUpgradeOrigin(req)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    let clientRecord: AuthenticatedWsClient | null = null;

    const authTimeout = setTimeout(() => {
      if (!clientRecord) {
        safeSend(ws, {
          event: "auth:error",
          message: "WebSocket authentication timeout (5s).",
        });
        ws.close(4001, "Authentication timeout");
      }
    }, AUTH_TIMEOUT_MS);

    ws.on("pong", () => {
      if (clientRecord) {
        clientRecord.isAlive = true;
      }
    });

    ws.on("message", (rawData) => {
      let parsed: any;
      try {
        parsed = JSON.parse(rawData.toString("utf8"));
      } catch {
        safeSend(ws, { event: "error", message: "Malformed JSON WebSocket frame." });
        return;
      }

      const check = sanitizeAndInspectObject(parsed, "/ws/notifications");
      if (check.violation) {
        safeSend(ws, {
          event: "error",
          error: "NEOXZ_FIREWALL_BLOCKED",
          message: check.violation.reason,
        });
        if (!clientRecord) {
          ws.close(4003, "Security policy violation");
        }
        return;
      }

      const msg = (check.sanitized || {}) as Record<string, any>;

      if (!clientRecord) {
        if (msg.type !== "auth" || typeof msg.token !== "string") {
          safeSend(ws, {
            event: "auth:error",
            message: "First WebSocket frame must be an authenticated Sovereign handshake.",
          });
          ws.close(4001, "Authentication required");
          return;
        }

        const verified = verifySovereignToken(msg.token);
        if (!verified) {
          safeSend(ws, {
            event: "auth:error",
            message: "Invalid or expired Sovereign Session token.",
          });
          ws.close(4001, "Unauthorized");
          return;
        }

        clearTimeout(authTimeout);
        clientRecord = {
          ws,
          id: `ws-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`,
          principal: verified,
          connectedAt: new Date().toISOString(),
          isAlive: true,
        };
        connectedClients.add(clientRecord);

        safeSend(ws, {
          event: "notifications:init",
          notifications: listServerNotifications(),
          unreadCount: computeUnreadCount(),
          activeClients: connectedClients.size,
          clientId: clientRecord.id,
          principal: verified.sub,
          serverTime: new Date().toISOString(),
        });

        broadcastEvent(
          {
            event: "notification:presence",
          },
          clientRecord.id
        );
        return;
      }

      // Authenticated commands
      switch (msg.type) {
        case "ping":
          safeSend(ws, {
            event: "pong",
            activeClients: connectedClients.size,
            unreadCount: computeUnreadCount(),
            serverTime: new Date().toISOString(),
          });
          break;
        case "notification:mark_read":
          if (typeof msg.id === "string") {
            markServerNotificationRead(msg.id);
          }
          break;
        case "notification:mark_all_read":
          markAllServerNotificationsRead();
          break;
        case "notification:delete":
          if (typeof msg.id === "string") {
            deleteServerNotification(msg.id);
          }
          break;
        case "notifications:clear":
          clearServerNotifications();
          break;
        case "notification:dispatch":
          if (typeof msg.title === "string" && typeof msg.message === "string") {
            emitServerNotification({
              id: typeof msg.id === "string" ? msg.id : undefined,
              userId: typeof msg.userId === "string" ? msg.userId : undefined,
              title: msg.title,
              message: msg.message,
              category: normalizeCategory(msg.category),
              linkTab: typeof msg.linkTab === "string" ? msg.linkTab : undefined,
              actionLabel: typeof msg.actionLabel === "string" ? msg.actionLabel : undefined,
              source: typeof msg.source === "string" ? msg.source : "ws-client",
            });
          }
          break;
        default:
          safeSend(ws, {
            event: "error",
            message: `Unsupported WebSocket command '${String(msg.type || "")}'.`,
          });
      }
    });

    const cleanup = () => {
      clearTimeout(authTimeout);
      if (clientRecord) {
        connectedClients.delete(clientRecord);
        clientRecord = null;
        broadcastEvent({ event: "notification:presence" });
      }
    };

    ws.on("close", cleanup);
    ws.on("error", cleanup);
  });

  heartbeatTimer = setInterval(() => {
    for (const client of connectedClients) {
      if (!client.isAlive) {
        connectedClients.delete(client);
        try {
          client.ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      client.isAlive = false;
      try {
        client.ws.ping();
      } catch {
        connectedClients.delete(client);
      }
    }
  }, WS_HEARTBEAT_INTERVAL_MS);

  wss.on("close", () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    connectedClients.clear();
    wssInstance = null;
  });

  console.log("[WS-NOTIFICATIONS] WebSocket server attached on /ws/notifications");
  return wss;
}
