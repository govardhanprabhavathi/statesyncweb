import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type WidgetType =
  | "text"
  | "bar"
  | "line"
  | "pie"
  | "table"
  | "calculator"
  | "task";

export type WorkflowStage = "draft" | "building" | "review" | "ready";
export type EditorTab = "canvas" | "preview" | "data" | "history";

export interface WidgetItem {
  id: string;
  type: WidgetType;
  title: string;
  colSpan: 1 | 2 | 3;
  height: "sm" | "md" | "lg";
  order: number;
  config: Record<string, unknown>;
  updatedAt: string;
}

export interface WorkspaceUiState {
  activeTab: EditorTab;
  selectedWidgetId: string | null;
  scrollY: number;
  openPanels: {
    palette: boolean;
    inspector: boolean;
    activity: boolean;
  };
  workflowStage: WorkflowStage;
  unsavedInputs: Record<string, unknown>;
}

export interface WorkspaceSessionMeta {
  lastDeviceId: string | null;
  lastDeviceName: string | null;
  isDirty: boolean;
  interrupted: boolean;
  lastCapturedAt: Date;
}

export interface IWorkspaceState extends Document {
  workspaceId: Types.ObjectId;
  ownerId: Types.ObjectId;
  revision: number;
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
  sessionMeta: WorkspaceSessionMeta;
  createdAt: Date;
  updatedAt: Date;
}

const widgetSchema = new Schema<WidgetItem>(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ["text", "bar", "line", "pie", "table", "calculator", "task"],
      required: true,
    },
    title: { type: String, required: true, maxlength: 120 },
    colSpan: { type: Number, enum: [1, 2, 3], default: 1 },
    height: { type: String, enum: ["sm", "md", "lg"], default: "md" },
    order: { type: Number, required: true, default: 0 },
    config: { type: Schema.Types.Mixed, default: {} },
    updatedAt: { type: String, required: true },
  },
  { _id: false }
);

const workspaceStateSchema = new Schema<IWorkspaceState>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      unique: true,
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
      default: 1,
      min: 1,
    },
    widgets: {
      type: [widgetSchema],
      default: [],
    },
    uiState: {
      activeTab: {
        type: String,
        enum: ["canvas", "preview", "data", "history"],
        default: "canvas",
      },
      selectedWidgetId: { type: String, default: null },
      scrollY: { type: Number, default: 0, min: 0 },
      openPanels: {
        palette: { type: Boolean, default: true },
        inspector: { type: Boolean, default: true },
        activity: { type: Boolean, default: false },
      },
      workflowStage: {
        type: String,
        enum: ["draft", "building", "review", "ready"],
        default: "building",
      },
      unsavedInputs: {
        type: Schema.Types.Mixed,
        default: {},
      },
    },
    sessionMeta: {
      lastDeviceId: { type: String, default: null },
      lastDeviceName: { type: String, default: null },
      isDirty: { type: Boolean, default: false },
      interrupted: { type: Boolean, default: false },
      lastCapturedAt: { type: Date, default: Date.now },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

workspaceStateSchema.index({ ownerId: 1, workspaceId: 1 });

export const WorkspaceState: Model<IWorkspaceState> =
  mongoose.models.WorkspaceState ??
  mongoose.model<IWorkspaceState>("WorkspaceState", workspaceStateSchema);
