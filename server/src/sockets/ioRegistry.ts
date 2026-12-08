import type { Server } from "socket.io";

let ioInstance: Server | null = null;

export function setSocketServer(io: Server): void {
  ioInstance = io;
}

export function getSocketServer(): Server | null {
  return ioInstance;
}

export function emitWorkspacesUpdated(
  userId: string,
  action: "created" | "updated" | "deleted",
  workspaceId: string
): void {
  ioInstance?.to(`user:${userId}`).emit("workspaces:updated", {
    action,
    workspaceId,
  });
}
