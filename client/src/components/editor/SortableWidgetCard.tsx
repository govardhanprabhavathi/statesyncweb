"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Maximize2, Trash2 } from "lucide-react";
import { WidgetRenderer } from "@/components/editor/WidgetRenderer";
import { cn } from "@/lib/utils";
import type { WidgetItem } from "@/types/workspace";

interface SortableWidgetCardProps {
  widget: WidgetItem;
  isSelected: boolean;
  readOnly?: boolean;
  onSelect: () => void;
  onUpdateConfig: (patchConfig: Record<string, unknown>) => void;
  onCycleSpan: () => void;
  onRemove: () => void;
}

export function SortableWidgetCard({
  widget,
  isSelected,
  readOnly = false,
  onSelect,
  onUpdateConfig,
  onCycleSpan,
  onRemove,
}: SortableWidgetCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: widget.id, disabled: readOnly });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const spanClass =
    widget.colSpan === 3
      ? "md:col-span-2 xl:col-span-3"
      : widget.colSpan === 2
        ? "md:col-span-2 xl:col-span-2"
        : "col-span-1";

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        "rounded-xl border bg-[#0b111d] p-4 transition-colors flex flex-col gap-3",
        spanClass,
        isDragging && "opacity-60 ring-2 ring-blue-500 z-20",
        isSelected
          ? "border-blue-500/70 ring-1 ring-blue-500/30"
          : "border-slate-800/80 hover:border-slate-700"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {!readOnly && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag ${widget.title}`}
              className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">
              {widget.title}
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              {widget.type} &middot; {widget.colSpan} col
            </span>
          </div>
        </div>

        {!readOnly && (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onCycleSpan}
              title="Resize width"
              aria-label={`Resize ${widget.title}`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRemove}
              title="Delete widget"
              aria-label={`Delete ${widget.title}`}
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <WidgetRenderer
        widget={widget}
        onUpdateConfig={onUpdateConfig}
        readOnly={readOnly}
      />
    </div>
  );
}
