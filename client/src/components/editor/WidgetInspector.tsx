"use client";

import React from "react";
import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WidgetItem, WorkflowStage, WorkspaceUiState } from "@/types/workspace";

interface WidgetInspectorProps {
  widget: WidgetItem | null;
  uiState: WorkspaceUiState;
  onUpdateWidget: (
    widgetId: string,
    patch: Partial<Pick<WidgetItem, "title" | "colSpan" | "height" | "config">>
  ) => void;
  onSetWorkflowStage: (stage: WorkflowStage) => void;
  onSetUnsavedInput: (key: string, value: unknown) => void;
}

export function WidgetInspector({
  widget,
  uiState,
  onUpdateWidget,
  onSetWorkflowStage,
  onSetUnsavedInput,
}: WidgetInspectorProps) {
  const scratchpadValue = String(uiState.unsavedInputs?.scratchpad ?? "");

  return (
    <aside className="rounded-xl border border-white/[0.08] bg-[#19191b] p-4 space-y-5">
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
        <SlidersHorizontal className="h-4 w-4 text-[#85858b]" strokeWidth={1.5} />
        <h2 className="text-sm font-medium text-[#ededed]">
          Properties and state
        </h2>
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-[#a1a1a6]">
          Workflow stage
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {(["draft", "building", "review", "ready"] as WorkflowStage[]).map(
            (stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => onSetWorkflowStage(stage)}
                className={cn(
                  "h-8 rounded-lg border px-2.5 text-xs font-medium capitalize transition-colors duration-150 cursor-pointer",
                  uiState.workflowStage === stage
                    ? "border-[#3b82f6] bg-[#232325] text-[#ededed]"
                    : "border-white/[0.08] bg-[#141415] text-[#85858b] hover:text-[#ededed]"
                )}
              >
                {stage}
              </button>
            )
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="session-scratchpad"
          className="block text-xs font-medium text-[#a1a1a6]"
        >
          Session draft scratchpad
        </label>
        <textarea
          id="session-scratchpad"
          rows={3}
          value={scratchpadValue}
          onChange={(e) => onSetUnsavedInput("scratchpad", e.target.value)}
          placeholder="Partial notes preserved across reloads"
          className="w-full rounded-lg border border-white/[0.08] bg-[#141415] px-3 py-2 text-xs text-[#ededed] placeholder:text-[#85858b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
        />
      </div>

      {!widget ? (
        <div className="rounded-lg border border-dashed border-white/[0.08] bg-[#141415] p-4 text-center text-xs text-[#85858b]">
          Select any widget on the canvas to configure its layout and data
        </div>
      ) : (
        <div className="space-y-4 border-t border-white/[0.08] pt-4">
          <div className="space-y-1.5">
            <label
              htmlFor="widget-title-input"
              className="block text-xs font-medium text-[#a1a1a6]"
            >
              Widget title
            </label>
            <input
              id="widget-title-input"
              type="text"
              value={widget.title}
              onChange={(e) =>
                onUpdateWidget(widget.id, { title: e.target.value })
              }
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#141415] px-3 text-xs text-[#ededed] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#a1a1a6]">
                Columns
              </span>
              <div className="flex gap-1">
                {([1, 2, 3] as const).map((span) => (
                  <button
                    key={span}
                    type="button"
                    onClick={() =>
                      onUpdateWidget(widget.id, { colSpan: span })
                    }
                    className={cn(
                      "flex-1 h-8 rounded-md border text-xs font-mono tabular-nums cursor-pointer",
                      widget.colSpan === span
                        ? "border-[#3b82f6] bg-[#232325] text-[#ededed]"
                        : "border-white/[0.08] bg-[#141415] text-[#85858b]"
                    )}
                  >
                    {span}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#a1a1a6]">
                Height
              </span>
              <div className="flex gap-1">
                {(["sm", "md", "lg"] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onUpdateWidget(widget.id, { height: h })}
                    className={cn(
                      "flex-1 h-8 rounded-md border text-xs cursor-pointer",
                      widget.height === h
                        ? "border-[#3b82f6] bg-[#232325] text-[#ededed]"
                        : "border-white/[0.08] bg-[#141415] text-[#85858b]"
                    )}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(widget.type === "bar" || widget.type === "line") && (
            <ChartSeriesEditor widget={widget} onUpdateWidget={onUpdateWidget} />
          )}

          {widget.type === "pie" && (
            <PieDataEditor widget={widget} onUpdateWidget={onUpdateWidget} />
          )}
        </div>
      )}
    </aside>
  );
}

function ChartSeriesEditor({
  widget,
  onUpdateWidget,
}: {
  widget: WidgetItem;
  onUpdateWidget: WidgetInspectorProps["onUpdateWidget"];
}) {
  const xKey = String(widget.config.xKey ?? "label");
  const seriesKey = String(widget.config.seriesKey ?? "value");
  const color = String(widget.config.color ?? "#3b82f6");
  const data = Array.isArray(widget.config.data)
    ? (widget.config.data as Array<Record<string, unknown>>)
    : [];

  const updatePoint = (idx: number, field: string, rawVal: string) => {
    const next = data.map((row, rIdx) => {
      if (rIdx !== idx) return row;
      return {
        ...row,
        [field]: field === xKey ? rawVal : Number(rawVal) || 0,
      };
    });
    onUpdateWidget(widget.id, { config: { data: next } });
  };

  const addPoint = () => {
    const next = [
      ...data,
      { [xKey]: `P${data.length + 1}`, [seriesKey]: 50 },
    ];
    onUpdateWidget(widget.id, { config: { data: next } });
  };

  const removePoint = (idx: number) => {
    onUpdateWidget(widget.id, {
      config: { data: data.filter((_, i) => i !== idx) },
    });
  };

  return (
    <div className="space-y-3 border-t border-white/[0.08] pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#a1a1a6]">
          Series accent and points
        </span>
        <input
          type="color"
          value={color}
          aria-label="Chart primary color"
          onChange={(e) =>
            onUpdateWidget(widget.id, { config: { color: e.target.value } })
          }
          className="h-6 w-8 rounded border border-white/[0.12] bg-transparent cursor-pointer"
        />
      </div>

      {widget.type === "line" && (
        <label className="flex items-center justify-between text-xs text-[#ededed]">
          <span>Smooth curve</span>
          <input
            type="checkbox"
            checked={Boolean(widget.config.smooth ?? true)}
            onChange={(e) =>
              onUpdateWidget(widget.id, {
                config: { smooth: e.target.checked },
              })
            }
            className="accent-[#3b82f6]"
          />
        </label>
      )}

      <div className="space-y-1.5 max-h-48 overflow-auto pr-1">
        {data.map((point, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={String(point[xKey] ?? "")}
              onChange={(e) => updatePoint(idx, xKey, e.target.value)}
              aria-label={`Point ${idx + 1} label`}
              className="h-8 w-20 rounded-md border border-white/[0.08] bg-[#141415] px-2 text-xs text-[#ededed]"
            />
            <input
              type="number"
              value={Number(point[seriesKey] ?? 0)}
              onChange={(e) => updatePoint(idx, seriesKey, e.target.value)}
              aria-label={`Point ${idx + 1} value`}
              className="h-8 flex-1 rounded-md border border-white/[0.08] bg-[#141415] px-2 text-xs text-[#ededed] font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={() => removePoint(idx)}
              aria-label="Remove data point"
              className="p-1 text-[#85858b] hover:text-[#e5484d] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addPoint}
        className="inline-flex h-7 items-center gap-1 rounded-md border border-white/[0.08] bg-[#232325] px-2.5 text-xs text-[#a1a1a6] hover:text-[#ededed] cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
        Add point
      </button>
    </div>
  );
}

function PieDataEditor({
  widget,
  onUpdateWidget,
}: {
  widget: WidgetItem;
  onUpdateWidget: WidgetInspectorProps["onUpdateWidget"];
}) {
  const data = Array.isArray(widget.config.data)
    ? (widget.config.data as Array<{ name: string; value: number; color?: string }>)
    : [];

  const updateSlice = (idx: number, field: "name" | "value", val: string) => {
    const next = data.map((s, i) =>
      i === idx
        ? { ...s, [field]: field === "value" ? Number(val) || 0 : val }
        : s
    );
    onUpdateWidget(widget.id, { config: { data: next } });
  };

  return (
    <div className="space-y-3 border-t border-white/[0.08] pt-3">
      <label className="flex items-center justify-between text-xs text-[#ededed]">
        <span>Donut ring</span>
        <input
          type="checkbox"
          checked={Boolean(widget.config.donut ?? true)}
          onChange={(e) =>
            onUpdateWidget(widget.id, { config: { donut: e.target.checked } })
          }
          className="accent-[#3b82f6]"
        />
      </label>

      <div className="space-y-1.5">
        {data.map((slice, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={slice.name}
              onChange={(e) => updateSlice(idx, "name", e.target.value)}
              className="h-8 w-24 rounded-md border border-white/[0.08] bg-[#141415] px-2 text-xs text-[#ededed]"
            />
            <input
              type="number"
              value={slice.value}
              onChange={(e) => updateSlice(idx, "value", e.target.value)}
              className="h-8 flex-1 rounded-md border border-white/[0.08] bg-[#141415] px-2 text-xs text-[#ededed] font-mono tabular-nums"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
