import mongoose, { Document, Model, Schema, Types } from "mongoose";
import { WidgetItem, WorkspaceUiState } from "./WorkspaceState";

export type SnapshotType =
  | "auto"
  | "manual"
  | "recovery"
  | "conflict_backup"
  | "merge";

export interface IStateHistory extends Document {
  workspaceId: Types.ObjectId;
  ownerId: Types.ObjectId;
  revision: number;
  snapshotType: SnapshotType;
  label: string;
  deviceId?: string | null;
  deviceName?: string | null;
  statePayload: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  createdAt: Date;
}

const stateHistorySchema = new Schema<IStateHistory>(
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
    revision: {
      type: Number,
      required: true,
    },
    snapshotType: {
      type: String,
      enum: ["auto", "manual", "recovery", "conflict_backup", "merge"],
      default: "auto",
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    deviceId: {
      type: String,
      default: null,
    },
    deviceName: {
      type: String,
      default: null,
    },
    statePayload: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

stateHistorySchema.index({ workspaceId: 1, createdAt: -1 });
stateHistorySchema.index({ ownerId: 1, createdAt: -1 });

export const StateHistory: Model<IStateHistory> =
  mongoose.models.StateHistory ??
  mongoose.model<IStateHistory>("StateHistory", stateHistorySchema);
