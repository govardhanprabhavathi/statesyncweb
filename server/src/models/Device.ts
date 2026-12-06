import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IDevice extends Document {
  userId: Types.ObjectId;
  deviceKey: string;
  name: string;
  platform: string;
  userAgent: string;
  status: "online" | "offline";
  activeWorkspaceId?: Types.ObjectId | null;
  socketId?: string | null;
  lastSeenAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const deviceSchema = new Schema<IDevice>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    deviceKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    platform: {
      type: String,
      default: "Web Browser",
      trim: true,
      maxlength: 80,
    },
    userAgent: {
      type: String,
      default: "",
      maxlength: 400,
    },
    status: {
      type: String,
      enum: ["online", "offline"],
      default: "online",
    },
    activeWorkspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
    },
    socketId: {
      type: String,
      default: null,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

deviceSchema.index({ userId: 1, deviceKey: 1 }, { unique: true });

export const Device: Model<IDevice> =
  mongoose.models.Device ?? mongoose.model<IDevice>("Device", deviceSchema);
