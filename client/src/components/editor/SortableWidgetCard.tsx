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

const TYPE_LABELS: Record<WidgetItem["type"], string> = {
  text: "Text note",
  bar: "Bar chart",
  line: "Line chart",
  pie: "Pie chart",
  table: "Data table",
  calculator: "Calculator",
  task: "Checklist",
};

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
        "rounded-xl border bg-[#19191b] p-5 transition-colors duration-150 flex flex-col gap-3",
        spanClass,
        isDragging && "opacity-60 border-[#3b82f6] z-20",
        isSelected
          ? "border-[#3b82f6]"
          : "border-white/[0.08] hover:border-white/[0.14]"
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
              className="rounded-md p-1 text-[#85858b] hover:bg-[#232325] hover:text-[#ededed] cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-[#ededed] truncate">
              {widget.title}
            </h3>
            <span className="text-xs text-[#85858b] tabular-nums">
              {TYPE_LABELS[widget.type]} &middot; {widget.colSpan} col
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
              className="rounded-lg p-1.5 text-[#85858b] hover:bg-[#232325] hover:text-[#ededed] cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onRemove}
              title="Delete widget"
              aria-label={`Delete ${widget.title}`}
              className="rounded-lg p-1.5 text-[#85858b] hover:bg-[#e5484d]/10 hover:text-[#e5484d] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
