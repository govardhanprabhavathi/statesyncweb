import Dexie, { type Table } from "dexie";
import type {
  WidgetItem,
  WorkspaceSessionMeta,
  WorkspaceUiState,
} from "@/types/workspace";

export interface LocalWorkspaceStateRow {
  workspaceId: string;
  ownerId: string;
  revision: number;
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
  sessionMeta: WorkspaceSessionMeta;
  dirty: boolean;
  updatedAt: string;
}

export interface LocalSyncQueueRow {
  id?: number;
  operationId: string;
  workspaceId: string;
  ownerId: string;
  deviceId: string;
  deviceName: string;
  baseRevision: number;
  clientState: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  changedKeys: string[];
  mutationSeq?: number;
  liveSeq?: number;
  sourceTabId?: string;
  status: "pending" | "syncing" | "conflict";
  createdAt: string;
}

export interface LocalSnapshotRow {
  id?: number;
  workspaceId: string;
  ownerId: string;
  revision: number;
  label: string;
  statePayload: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  createdAt: string;
}

export interface DeviceMetaRow {
  key: string;
  value: string;
}

class StateSyncDatabase extends Dexie {
  workspaceStates!: Table<LocalWorkspaceStateRow, string>;
  syncQueue!: Table<LocalSyncQueueRow, number>;
  localSnapshots!: Table<LocalSnapshotRow, number>;
  deviceMeta!: Table<DeviceMetaRow, string>;

  constructor() {
    super("statesync_studio_db");
    this.version(1).stores({
      workspaceStates: "workspaceId, ownerId, revision, updatedAt",
      syncQueue: "++id, operationId, workspaceId, ownerId, status, createdAt",
      localSnapshots: "++id, workspaceId, ownerId, revision, createdAt",
      deviceMeta: "key",
    });
  }
}

export const db =
  typeof window !== "undefined" ? new StateSyncDatabase() : null;

function detectBrowserName(): string {
  if (typeof navigator === "undefined") return "Browser";
  const ua = navigator.userAgent;
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("Chrome/")) return "Chrome";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("Safari/")) return "Safari";
  return "Web Browser";
}

function detectPlatformName(): string {
  if (typeof navigator === "undefined") return "Web";
  const ua = navigator.userAgent;
  if (
    ua.includes("iPad") ||
    (ua.includes("Macintosh") &&
      typeof navigator.maxTouchPoints === "number" &&
      navigator.maxTouchPoints > 1)
  ) {
    return "iPadOS";
  }
  if (ua.includes("iPhone")) return "iOS";
  if (ua.includes("Android")) return "Android";
  if (ua.includes("Windows")) return "Windows";
  if (ua.includes("Mac OS")) return "macOS";
  if (ua.includes("Linux")) return "Linux";
  return "Web";
}

export interface LocalDeviceIdentity {
  deviceKey: string;
  name: string;
  platform: string;
}

export async function getOrCreateLocalDevice(): Promise<LocalDeviceIdentity> {
  const browser = detectBrowserName();
  const platform = detectPlatformName();
  const defaultName = `${browser} on ${platform}`;

  if (!db) {
    return {
      deviceKey: "ssr-device",
      name: defaultName,
      platform,
    };
  }

  const existingKey = await db.deviceMeta.get("deviceKey");
  const existingName = await db.deviceMeta.get("deviceName");

  if (existingKey?.value) {
    const resolvedName =
      platform === "iPadOS" &&
      existingName?.value &&
      existingName.value.endsWith(" on macOS")
        ? defaultName
        : existingName?.value || defaultName;
    if (resolvedName !== existingName?.value) {
      await db.deviceMeta.put({ key: "deviceName", value: resolvedName });
    }
    return {
      deviceKey: existingKey.value,
      name: resolvedName,
      platform,
    };
  }

  const generatedKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `dev-${crypto.randomUUID()}`
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  await db.deviceMeta.bulkPut([
    { key: "deviceKey", value: generatedKey },
    { key: "deviceName", value: defaultName },
  ]);

  return {
    deviceKey: generatedKey,
    name: defaultName,
    platform,
  };
}
