import { WorkspaceTemplate } from "../models/Workspace";
import { WidgetItem, WorkspaceUiState } from "../models/WorkspaceState";

export function createInitialWorkspaceState(template: WorkspaceTemplate): {
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
} {
  const now = new Date().toISOString();

  const baseUiState: WorkspaceUiState = {
    activeTab: "canvas",
    selectedWidgetId: null,
    scrollY: 0,
    openPanels: {
      palette: true,
      inspector: true,
      activity: false,
    },
    workflowStage: "building",
    unsavedInputs: {},
  };

  if (template === "analytics") {
    const widgets: WidgetItem[] = [
      {
        id: "w-notes-1",
        type: "text",
        title: "Executive Summary",
        colSpan: 2,
        height: "sm",
        order: 0,
        updatedAt: now,
        config: {
          content:
            "Q4 workspace metrics are tracking 18% above target. Edit any widget, adjust layout, or switch tabs — StateSync captures your exact context.",
        },
      },
      {
        id: "w-calc-1",
        type: "calculator",
        title: "Margin Calculator",
        colSpan: 1,
        height: "sm",
        order: 1,
        updatedAt: now,
        config: {
          expression: "125000 * 0.24",
          result: "30000",
          history: ["125000 * 0.24 = 30000"],
        },
      },
      {
        id: "w-bar-1",
        type: "bar",
        title: "Monthly Revenue vs Target",
        colSpan: 2,
        height: "md",
        order: 2,
        updatedAt: now,
        config: {
          xKey: "month",
          seriesKey: "revenue",
          secondaryKey: "target",
          color: "#3b82f6",
          secondaryColor: "#10b981",
          data: [
            { month: "Jul", revenue: 42, target: 38 },
            { month: "Aug", revenue: 48, target: 42 },
            { month: "Sep", revenue: 51, target: 46 },
            { month: "Oct", revenue: 58, target: 50 },
            { month: "Nov", revenue: 64, target: 55 },
            { month: "Dec", revenue: 72, target: 62 },
          ],
        },
      },
      {
        id: "w-pie-1",
        type: "pie",
        title: "Traffic Channels",
        colSpan: 1,
        height: "md",
        order: 3,
        updatedAt: now,
        config: {
          donut: true,
          data: [
            { name: "Direct", value: 42, color: "#3b82f6" },
            { name: "Organic", value: 31, color: "#10b981" },
            { name: "Referral", value: 17, color: "#f59e0b" },
            { name: "Partner", value: 10, color: "#8b5cf6" },
          ],
        },
      },
    ];
    return {
      widgets,
      uiState: { ...baseUiState, selectedWidgetId: widgets[0].id },
    };
  }

  if (template === "operations") {
    const widgets: WidgetItem[] = [
      {
        id: "w-task-1",
        type: "task",
        title: "Release Checklist",
        colSpan: 1,
        height: "md",
        order: 0,
        updatedAt: now,
        config: {
          tasks: [
            { id: "t1", text: "Verify MongoDB index health", done: true },
            { id: "t2", text: "Test offline operation replay", done: false },
            { id: "t3", text: "Review multi-device conflict merge", done: false },
          ],
        },
      },
      {
        id: "w-line-1",
        type: "line",
        title: "Sync Latency Trend (ms)",
        colSpan: 2,
        height: "md",
        order: 1,
        updatedAt: now,
        config: {
          xKey: "window",
          seriesKey: "latency",
          color: "#3b82f6",
          smooth: true,
          data: [
            { window: "09:00", latency: 48 },
            { window: "10:00", latency: 42 },
            { window: "11:00", latency: 39 },
            { window: "12:00", latency: 45 },
            { window: "13:00", latency: 36 },
            { window: "14:00", latency: 34 },
          ],
        },
      },
      {
        id: "w-table-1",
        type: "table",
        title: "Regional Nodes",
        colSpan: 3,
        height: "md",
        order: 2,
        updatedAt: now,
        config: {
          columns: ["Region", "Status", "Throughput", "Owner"],
          rows: [
            ["us-east-1", "Healthy", "1,420 ops/s", "Core Sync"],
            ["eu-west-1", "Healthy", "980 ops/s", "Edge Relay"],
            ["ap-south-1", "Monitoring", "760 ops/s", "Atlas Cluster"],
          ],
        },
      },
    ];
    return {
      widgets,
      uiState: { ...baseUiState, selectedWidgetId: widgets[0].id },
    };
  }

  return { widgets: [], uiState: baseUiState };
}
