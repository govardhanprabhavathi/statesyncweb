"use client";

import React from "react";
import { Plus, Sliders, Trash2 } from "lucide-react";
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
    <aside className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-4 space-y-5">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Sliders className="h-4 w-4 text-blue-400" />
        <h2 className="text-sm font-semibold text-white">
          Properties &amp; State
        </h2>
      </div>

      {/* Workflow Stage */}
      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-slate-400">
          Workflow Stage
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {(["draft", "building", "review", "ready"] as WorkflowStage[]).map(
            (stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => onSetWorkflowStage(stage)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                  uiState.workflowStage === stage
                    ? "border-blue-500 bg-blue-600/20 text-blue-300"
                    : "border-slate-800 bg-[#080c14] text-slate-400 hover:text-white"
                )}
              >
                {stage}
              </button>
            )
          )}
        </div>
      </div>

      {/* Unsaved Scratchpad (Demonstrates live form state capture) */}
      <div className="space-y-1.5">
        <label
          htmlFor="session-scratchpad"
          className="block text-xs font-medium text-slate-400"
        >
          Session Draft Scratchpad
        </label>
        <textarea
          id="session-scratchpad"
          rows={3}
          value={scratchpadValue}
          onChange={(e) => onSetUnsavedInput("scratchpad", e.target.value)}
          placeholder="Type partial work or formula notes — preserved across reloads & devices..."
          className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Selected Widget Configuration */}
      {!widget ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-[#080c14]/70 p-4 text-center text-xs text-slate-500">
          Select any widget on the canvas to inspect and configure its layout or
          chart data.
        </div>
      ) : (
        <div className="space-y-4 border-t border-slate-800 pt-4">
          <div className="space-y-1.5">
            <label
              htmlFor="widget-title-input"
              className="block text-xs font-medium text-slate-400"
            >
              Widget Title
            </label>
            <input
              id="widget-title-input"
              type="text"
              value={widget.title}
              onChange={(e) =>
                onUpdateWidget(widget.id, { title: e.target.value })
              }
              className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">
                Width (Cols)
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
                      "flex-1 rounded-md border py-1 text-xs font-mono cursor-pointer",
                      widget.colSpan === span
                        ? "border-blue-500 bg-blue-600/20 text-blue-300"
                        : "border-slate-800 bg-[#080c14] text-slate-400"
                    )}
                  >
                    {span}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-400">
                Height
              </span>
              <div className="flex gap-1">
                {(["sm", "md", "lg"] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onUpdateWidget(widget.id, { height: h })}
                    className={cn(
                      "flex-1 rounded-md border py-1 text-xs uppercase cursor-pointer",
                      widget.height === h
                        ? "border-blue-500 bg-blue-600/20 text-blue-300"
                        : "border-slate-800 bg-[#080c14] text-slate-400"
                    )}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chart Configuration Editors */}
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
    <div className="space-y-3 border-t border-slate-800 pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">
          Series Color &amp; Points
        </span>
        <input
          type="color"
          value={color}
          aria-label="Chart primary color"
          onChange={(e) =>
            onUpdateWidget(widget.id, { config: { color: e.target.value } })
          }
          className="h-6 w-8 rounded border border-slate-700 bg-transparent cursor-pointer"
        />
      </div>

      {widget.type === "line" && (
        <label className="flex items-center justify-between text-xs text-slate-300">
          <span>Smooth curve</span>
          <input
            type="checkbox"
            checked={Boolean(widget.config.smooth ?? true)}
            onChange={(e) =>
              onUpdateWidget(widget.id, {
                config: { smooth: e.target.checked },
              })
            }
            className="accent-blue-600"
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
              className="w-20 rounded border border-slate-800 bg-[#080c14] px-2 py-1 text-xs text-slate-200"
            />
            <input
              type="number"
              value={Number(point[seriesKey] ?? 0)}
              onChange={(e) => updatePoint(idx, seriesKey, e.target.value)}
              aria-label={`Point ${idx + 1} value`}
              className="flex-1 rounded border border-slate-800 bg-[#080c14] px-2 py-1 text-xs text-slate-200 font-mono"
            />
            <button
              type="button"
              onClick={() => removePoint(idx)}
              aria-label="Remove data point"
              className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addPoint}
        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:text-white cursor-pointer"
      >
        <Plus className="h-3 w-3" />
        Add Data Point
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
    <div className="space-y-3 border-t border-slate-800 pt-3">
      <label className="flex items-center justify-between text-xs text-slate-300">
        <span>Donut Ring Style</span>
        <input
          type="checkbox"
          checked={Boolean(widget.config.donut ?? true)}
          onChange={(e) =>
            onUpdateWidget(widget.id, { config: { donut: e.target.checked } })
          }
          className="accent-blue-600"
        />
      </label>

      <div className="space-y-1.5">
        {data.map((slice, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={slice.name}
              onChange={(e) => updateSlice(idx, "name", e.target.value)}
              className="w-24 rounded border border-slate-800 bg-[#080c14] px-2 py-1 text-xs text-slate-200"
            />
            <input
              type="number"
              value={slice.value}
              onChange={(e) => updateSlice(idx, "value", e.target.value)}
              className="flex-1 rounded border border-slate-800 bg-[#080c14] px-2 py-1 text-xs text-slate-200 font-mono"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
