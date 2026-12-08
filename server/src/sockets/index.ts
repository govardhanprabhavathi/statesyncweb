import http from "http";
import { Server, Socket } from "socket.io";
import { isDatabaseConnected } from "../config/database";
import { env } from "../config/environment";
import { getFormattedUserDevices } from "../controllers/deviceController";
import { Device } from "../models/Device";
import { User, PublicUser } from "../models/User";
import { Workspace } from "../models/Workspace";
import { applySyncOperation, ClientStatePayload } from "../services/syncService";
import {
  AUTH_COOKIE_NAME,
  extractBearerToken,
  verifyAuthToken,
} from "../utils/token";
import { emitWorkspacesUpdated, setSocketServer } from "./ioRegistry";

interface AuthenticatedSocket extends Socket {
  data: {
    user: PublicUser;
    deviceKey?: string;
    deviceName?: string;
  };
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const parsed: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = decodeURIComponent(part.slice(eqIndex + 1).trim());
    if (key) parsed[key] = val;
  }
  return parsed;
}

export function initializeSocketServer(httpServer: http.Server): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  setSocketServer(io);

  io.use(async (socket, next) => {
    try {
      const rawCookies = parseCookies(socket.handshake.headers.cookie);
      const authToken =
        typeof socket.handshake.auth?.token === "string"
          ? socket.handshake.auth.token.trim()
          : null;
      const bearerToken = extractBearerToken(
        typeof socket.handshake.headers.authorization === "string"
          ? socket.handshake.headers.authorization
          : undefined
      );
      const token = rawCookies[AUTH_COOKIE_NAME] || authToken || bearerToken;
      if (!token) {
        return next(new Error("Unauthorized: Missing authentication token"));
      }

      const payload = verifyAuthToken(token);
      if (!isDatabaseConnected()) {
        return next(new Error("Service unavailable: Database disconnected"));
      }

      const user = await User.findById(payload.userId);
      if (!user) {
        return next(new Error("Unauthorized: User not found"));
      }

      socket.data.user = user.toPublicJSON();
      next();
    } catch {
      next(new Error("Unauthorized: Invalid session token"));
    }
  });

  io.on("connection", (rawSocket: Socket) => {
    const socket = rawSocket as AuthenticatedSocket;
    const user = socket.data.user;
    const userRoom = `user:${user.id}`;
    void socket.join(userRoom);

    socket.on(
      "device:register",
      async (
        payload: {
          deviceKey?: string;
          name?: string;
          platform?: string;
          activeWorkspaceId?: string | null;
        },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        try {
          const deviceKey = String(payload?.deviceKey ?? "").trim();
          const name = String(payload?.name ?? "Web Browser").trim().slice(0, 120);
          const platform = String(payload?.platform ?? "Web").trim().slice(0, 80);
          if (!deviceKey) {
            ack?.({ ok: false, error: "deviceKey is required" });
            return;
          }

          socket.data.deviceKey = deviceKey;
          socket.data.deviceName = name;

          const activeWsId = payload?.activeWorkspaceId ?? null;
          let verifiedWorkspaceId = null;
          if (activeWsId) {
            const ws = await Workspace.findOne({
              _id: activeWsId,
              ownerId: user.id,
            }).select("_id");
            if (ws) verifiedWorkspaceId = ws._id;
          }

          await Device.findOneAndUpdate(
            { userId: user.id, deviceKey },
            {
              userId: user.id,
              deviceKey,
              name,
              platform,
              userAgent: String(socket.handshake.headers["user-agent"] ?? "").slice(
                0,
                400
              ),
              status: "online",
              socketId: socket.id,
              activeWorkspaceId: verifiedWorkspaceId,
              lastSeenAt: new Date(),
            },
            { upsert: true, returnDocument: "after" }
          );

          const devices = await getFormattedUserDevices(user.id);
          io.to(userRoom).emit("devices:updated", { devices });
          ack?.({ ok: true });
        } catch (error) {
          ack?.({
            ok: false,
            error: error instanceof Error ? error.message : "Device registration failed",
          });
        }
      }
    );

    socket.on(
      "workspace:join",
      async (
        payload: { workspaceId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        try {
          const workspaceId = String(payload?.workspaceId ?? "");
          const workspace = await Workspace.findOne({
            _id: workspaceId,
            ownerId: user.id,
          }).select("_id");

          if (!workspace) {
            ack?.({ ok: false, error: "Workspace not found or unauthorized" });
            return;
          }

          void socket.join(`workspace:${workspaceId}`);

          if (socket.data.deviceKey) {
            await Device.findOneAndUpdate(
              { userId: user.id, deviceKey: socket.data.deviceKey },
              {
                activeWorkspaceId: workspace._id,
                lastSeenAt: new Date(),
                status: "online",
              }
            );
            const devices = await getFormattedUserDevices(user.id);
            io.to(userRoom).emit("devices:updated", { devices });
          }

          ack?.({ ok: true });
        } catch (error) {
          ack?.({
            ok: false,
            error: error instanceof Error ? error.message : "Unable to join workspace",
          });
        }
      }
    );

    socket.on("workspace:leave", async (payload: { workspaceId: string }) => {
      const workspaceId = String(payload?.workspaceId ?? "");
      if (workspaceId) {
        void socket.leave(`workspace:${workspaceId}`);
      }
    });

    socket.on(
      "workspace:live_patch",
      async (payload: {
        workspaceId: string;
        widgets: ClientStatePayload["widgets"];
        uiState: ClientStatePayload["uiState"];
        changedKeys?: string[];
        sourceDeviceId?: string;
        sourceTabId?: string;
        liveSeq?: number;
      }) => {
        try {
          const workspaceId = String(payload?.workspaceId ?? "");
          if (!workspaceId) return;

          const roomName = `workspace:${workspaceId}`;
          if (!socket.rooms.has(roomName)) {
            const workspace = await Workspace.findOne({
              _id: workspaceId,
              ownerId: user.id,
            }).select("_id");
            if (!workspace) return;
            await socket.join(roomName);
          }

          socket.to(roomName).emit("workspace:live_patch", {
            workspaceId,
            widgets: Array.isArray(payload.widgets) ? payload.widgets : [],
            uiState: payload.uiState,
            changedKeys: Array.isArray(payload.changedKeys)
              ? payload.changedKeys
              : [],
            sourceDeviceId: payload.sourceDeviceId ?? socket.data.deviceKey ?? null,
            sourceTabId: payload.sourceTabId ?? null,
            liveSeq: typeof payload.liveSeq === "number" ? payload.liveSeq : null,
            sentAt: Date.now(),
          });
        } catch {
          // Ignore transient live relay errors
        }
      }
    );

    socket.on(
      "sync:push",
      async (
        payload: {
          operationId: string;
          workspaceId: string;
          deviceId: string;
          deviceName?: string;
          sourceTabId?: string;
          liveSeq?: number;
          baseRevision: number;
          clientState: ClientStatePayload;
          changedKeys?: string[];
        },
        ack?: (res: Record<string, unknown>) => void
      ) => {
        try {
          const result = await applySyncOperation({
            ownerId: user.id,
            workspaceId: payload.workspaceId,
            operationId: payload.operationId,
            deviceId: payload.deviceId,
            deviceName: payload.deviceName ?? socket.data.deviceName ?? "Browser",
            baseRevision: payload.baseRevision,
            clientState: payload.clientState,
            changedKeys: payload.changedKeys ?? [],
          });

          if (result.outcome === "conflict") {
            io.to(userRoom).emit("sync:conflict", {
              workspaceId: payload.workspaceId,
              conflict: result.conflict,
            });
            ack?.({
              ok: false,
              outcome: "conflict",
              conflict: result.conflict,
              serverState: result.serverState,
            });
            return;
          }

          if (result.outcome !== "duplicate") {
            socket.to(`workspace:${payload.workspaceId}`).emit("workspace:state_updated", {
              workspaceId: payload.workspaceId,
              state: result.state,
              sourceDeviceId: payload.deviceId,
              sourceTabId: payload.sourceTabId ?? null,
              operationId: payload.operationId,
              liveSeq: payload.liveSeq ?? null,
              outcome: result.outcome,
              autoMergedFields: result.autoMergedFields,
            });
            emitWorkspacesUpdated(user.id, "updated", payload.workspaceId);
          }

          ack?.({
            ok: true,
            outcome: result.outcome,
            state: result.state,
            autoMergedFields:
              result.outcome === "duplicate" ? [] : result.autoMergedFields,
          });
        } catch (error) {
          ack?.({
            ok: false,
            outcome: "error",
            error: error instanceof Error ? error.message : "Sync failed",
          });
        }
      }
    );

    socket.on("disconnect", async () => {
      try {
        if (socket.data.deviceKey && isDatabaseConnected()) {
          await Device.findOneAndUpdate(
            {
              userId: user.id,
              deviceKey: socket.data.deviceKey,
              socketId: socket.id,
            },
            {
              status: "offline",
              socketId: null,
              lastSeenAt: new Date(),
            }
          );
          const devices = await getFormattedUserDevices(user.id);
          io.to(userRoom).emit("devices:updated", { devices });
        }
      } catch {
        // Ignore disconnect cleanup error
      }
    });
  });

  return io;
}
