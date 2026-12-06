import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { WidgetItem, WorkspaceUiState } from "./WorkspaceState";

export type ConflictResolutionStrategy =
  | "keep_local"
  | "keep_server"
  | "field_merge";

export interface IConflictRecord extends Document {
  workspaceId: Types.ObjectId;
  ownerId: Types.ObjectId;
  deviceId: string;
  deviceName: string;
  baseRevision: number;
  serverRevision: number;
  conflictingFields: string[];
  autoMergedFields: string[];
  localState: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  serverState: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  status: "open" | "resolved";
  resolutionStrategy: ConflictResolutionStrategy | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const conflictRecordSchema = new Schema<IConflictRecord>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    deviceId: {
      type: String,
      required: true,
    },
    deviceName: {
      type: String,
      default: "Unknown Device",
    },
    baseRevision: {
      type: Number,
      required: true,
    },
    serverRevision: {
      type: Number,
      required: true,
    },
    conflictingFields: {
      type: [String],
      default: [],
    },
    autoMergedFields: {
      type: [String],
      default: [],
    },
    localState: {
      type: Schema.Types.Mixed,
      required: true,
    },
    serverState: {
      type: Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      index: true,
    },
    resolutionStrategy: {
      type: String,
      enum: ["keep_local", "keep_server", "field_merge", null],
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

conflictRecordSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

export const ConflictRecord: Model<IConflictRecord> =
  mongoose.models.ConflictRecord ??
  mongoose.model<IConflictRecord>("ConflictRecord", conflictRecordSchema);
