import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type SyncOperationType =
  | "PATCH_STATE"
  | "REPLACE_STATE"
  | "RESTORE_SNAPSHOT"
  | "RESOLVE_CONFLICT";

export type SyncOperationStatus =
  | "applied"
  | "auto_merged"
  | "conflict"
  | "duplicate_ignored";

export interface ISyncOperation extends Document {
  operationId: string;
  workspaceId: Types.ObjectId;
  ownerId: Types.ObjectId;
  deviceId: string;
  baseRevision: number;
  resultingRevision: number;
  opType: SyncOperationType;
  changedKeys: string[];
  payload: Record<string, unknown>;
  status: SyncOperationStatus;
  createdAt: Date;
}

const syncOperationSchema = new Schema<ISyncOperation>(
  {
    operationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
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
    baseRevision: {
      type: Number,
      required: true,
    },
    resultingRevision: {
      type: Number,
      required: true,
    },
    opType: {
      type: String,
      enum: [
        "PATCH_STATE",
        "REPLACE_STATE",
        "RESTORE_SNAPSHOT",
        "RESOLVE_CONFLICT",
      ],
      default: "PATCH_STATE",
    },
    changedKeys: {
      type: [String],
      default: [],
    },
    payload: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ["applied", "auto_merged", "conflict", "duplicate_ignored"],
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

syncOperationSchema.index({ workspaceId: 1, resultingRevision: 1 });

export const SyncOperation: Model<ISyncOperation> =
  mongoose.models.SyncOperation ??
  mongoose.model<ISyncOperation>("SyncOperation", syncOperationSchema);
