import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type WorkspaceTemplate = "blank" | "analytics" | "operations";

export interface IWorkspace extends Document {
  ownerId: Types.ObjectId;
  name: string;
  description: string;
  template: WorkspaceTemplate;
  currentRevision: number;
  widgetCount: number;
  lastOpenedAt: Date;
  lastModifiedByDeviceId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Workspace name is required"],
      trim: true,
      minlength: [1, "Workspace name cannot be empty"],
      maxlength: [100, "Workspace name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    template: {
      type: String,
      enum: ["blank", "analytics", "operations"],
      default: "blank",
    },
    currentRevision: {
      type: Number,
      default: 1,
      min: 1,
    },
    widgetCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastOpenedAt: {
      type: Date,
      default: Date.now,
    },
    lastModifiedByDeviceId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

workspaceSchema.index({ ownerId: 1, updatedAt: -1 });

export const Workspace: Model<IWorkspace> =
  mongoose.models.Workspace ??
  mongoose.model<IWorkspace>("Workspace", workspaceSchema);
