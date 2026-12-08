"use client";

import React from "react";
import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Stepper } from "@/components/ui/Stepper";
import { Switch } from "@/components/ui/Switch";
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
    <aside className="rounded-2xl border border-[#2a2a2a] bg-[#161616] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] space-y-5">
      <div className="flex items-center gap-2 border-b border-[#2a2a2a] pb-3">
        <SlidersHorizontal className="h-4 w-4 text-[#6e6e73]" strokeWidth={1.5} />
        <h2 className="text-sm font-medium text-white">Properties and state</h2>
      </div>

      <div className="space-y-2">
        <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#6e6e73]">
          Workflow stage
        </span>
        <SegmentedControl
          surface="dark"
          value={uiState.workflowStage}
          onChange={onSetWorkflowStage}
          options={[
            { value: "draft", label: "Draft" },
            { value: "building", label: "Build" },
            { value: "review", label: "Review" },
            { value: "ready", label: "Ready" },
          ]}
          className="w-full justify-between"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="session-scratchpad"
          className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#6e6e73]"
        >
          Session draft scratchpad
        </label>
        <textarea
          id="session-scratchpad"
          rows={3}
          value={scratchpadValue}
          onChange={(e) => onSetUnsavedInput("scratchpad", e.target.value)}
          placeholder="Partial notes preserved across reloads"
          className="w-full rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3 py-2.5 text-xs text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
        />
      </div>

      {!widget ? (
        <div className="rounded-xl border border-dashed border-[#2a2a2a] bg-[#0a0a0a] p-4 text-center text-xs text-[#6e6e73]">
          Select any widget on the canvas to configure its layout and data
        </div>
      ) : (
        <div className="space-y-4 border-t border-[#2a2a2a] pt-4">
          <div className="space-y-1.5">
            <label
              htmlFor="widget-title-input"
              className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#6e6e73]"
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
              className="h-9 w-full rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3 text-xs text-white focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#a8a8a8]">Columns</span>
            <Stepper
              surface="dark"
              value={widget.colSpan}
              min={1}
              max={3}
              onChange={(next) =>
                onUpdateWidget(widget.id, { colSpan: next as 1 | 2 | 3 })
              }
              formatValue={(v) => `${v} col`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#a8a8a8]">Height</span>
            <SegmentedControl
              surface="dark"
              value={widget.height}
              onChange={(h) => onUpdateWidget(widget.id, { height: h })}
              options={[
                { value: "sm", label: "S" },
                { value: "md", label: "M" },
                { value: "lg", label: "L" },
              ]}
            />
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
    <div className="space-y-3 border-t border-[#2a2a2a] pt-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#a8a8a8]">Series accent</span>
        <input
          type="color"
          value={color}
          aria-label="Chart primary color"
          onChange={(e) =>
            onUpdateWidget(widget.id, { config: { color: e.target.value } })
          }
          className="h-6 w-8 rounded-md border border-[#2a2a2a] bg-transparent cursor-pointer"
        />
      </div>

      {widget.type === "line" && (
        <Switch
          surface="dark"
          checked={Boolean(widget.config.smooth ?? true)}
          onChange={(checked) =>
            onUpdateWidget(widget.id, { config: { smooth: checked } })
          }
          label="Smooth curve"
          className="w-full"
        />
      )}

      <div className="space-y-1.5 max-h-48 overflow-auto pr-1">
        {data.map((point, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={String(point[xKey] ?? "")}
              onChange={(e) => updatePoint(idx, xKey, e.target.value)}
              aria-label={`Point ${idx + 1} label`}
              className="h-8 w-20 rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] px-2 text-xs text-white"
            />
            <input
              type="number"
              value={Number(point[seriesKey] ?? 0)}
              onChange={(e) => updatePoint(idx, seriesKey, e.target.value)}
              aria-label={`Point ${idx + 1} value`}
              className="h-8 flex-1 rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] px-2 text-xs text-white font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={() => removePoint(idx)}
              aria-label="Remove data point"
              className="p-1 text-[#6e6e73] hover:text-[#e5484d] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addPoint}
        className="inline-flex h-7 items-center gap-1 rounded-full border border-[#2a2a2a] bg-[#1f1f1f] px-3 text-xs text-[#a8a8a8] hover:text-white cursor-pointer"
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
    <div className="space-y-3 border-t border-[#2a2a2a] pt-3">
      <Switch
        surface="dark"
        checked={Boolean(widget.config.donut ?? true)}
        onChange={(checked) =>
          onUpdateWidget(widget.id, { config: { donut: checked } })
        }
        label="Donut ring"
        className="w-full"
      />

      <div className="space-y-1.5">
        {data.map((slice, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              value={slice.name}
              onChange={(e) => updateSlice(idx, "name", e.target.value)}
              className="h-8 w-24 rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] px-2 text-xs text-white"
            />
            <input
              type="number"
              value={slice.value}
              onChange={(e) => updateSlice(idx, "value", e.target.value)}
              className="h-8 flex-1 rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] px-2 text-xs text-white font-mono tabular-nums"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
