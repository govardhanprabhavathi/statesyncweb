"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripHorizontal, Maximize2, SlidersHorizontal, Trash2 } from "lucide-react";
import { WidgetRenderer } from "@/components/editor/WidgetRenderer";
import { cn } from "@/lib/utils";
import type { WidgetItem } from "@/types/workspace";

interface SortableWidgetCardProps {
  widget: WidgetItem;
  isSelected: boolean;
  readOnly?: boolean;
  onSelect: () => void;
  onConfigure?: () => void;
  onUpdateConfig: (patchConfig: Record<string, unknown>) => void;
  onCycleSpan: () => void;
  onRemove: () => void;
}

const TYPE_LABELS: Record<WidgetItem["type"], string> = {
  text: "NOTE",
  bar: "BAR CHART",
  line: "LINE CHART",
  pie: "PIE CHART",
  table: "TABLE",
  calculator: "CALCULATOR",
  task: "CHECKLIST",
};

export function SortableWidgetCard({
  widget,
  isSelected,
  readOnly = false,
  onSelect,
  onConfigure,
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
        "rounded-2xl border bg-[#080a0f]/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors duration-200 flex flex-col gap-3",
        spanClass,
        isDragging && "opacity-60 border-white z-20",
        isSelected
          ? "border-[#3b82f6]"
          : "border-white/[0.1] hover:border-white/[0.16]"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {!readOnly && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag ${widget.title}`}
              className="rounded-lg p-1 text-[#6e6e73] hover:bg-[#1f1f1f] hover:text-white cursor-grab active:cursor-grabbing"
            >
              <GripHorizontal className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-white truncate">
              {widget.title}
            </h3>
            <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#6e6e73] tabular-nums">
              {TYPE_LABELS[widget.type]} &middot; {widget.colSpan} COL
            </span>
          </div>
        </div>

        {!readOnly && (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {onConfigure && (
              <button
                type="button"
                onClick={onConfigure}
                title="Edit widget properties"
                aria-label={`Configure ${widget.title}`}
                className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#1f1f1f] hover:text-white cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              onClick={onCycleSpan}
              title="Resize width"
              aria-label={`Resize ${widget.title}`}
              className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#1f1f1f] hover:text-white cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onRemove}
              title="Delete widget"
              aria-label={`Delete ${widget.title}`}
              className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#e5484d]/10 hover:text-[#e5484d] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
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
