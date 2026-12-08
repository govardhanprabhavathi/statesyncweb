"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WidgetItem } from "@/types/workspace";

/** Safe arithmetic evaluator without eval() */
function evaluateArithmetic(rawExpr: string): string {
  const cleaned = rawExpr.replace(/\s+/g, "");
  if (!cleaned || !/^[0-9+\-*/().]+$/.test(cleaned)) {
    return "Invalid";
  }

  let pos = 0;

  function parseExpression(): number {
    let val = parseTerm();
    while (
      pos < cleaned.length &&
      (cleaned[pos] === "+" || cleaned[pos] === "-")
    ) {
      const op = cleaned[pos++];
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (
      pos < cleaned.length &&
      (cleaned[pos] === "*" || cleaned[pos] === "/")
    ) {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (op === "/") {
        if (right === 0) throw new Error("Div0");
        val /= right;
      } else {
        val *= right;
      }
    }
    return val;
  }

  function parseFactor(): number {
    if (cleaned[pos] === "+") {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === "-") {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === "(") {
      pos++;
      const val = parseExpression();
      if (cleaned[pos] !== ")") throw new Error("Paren");
      pos++;
      return val;
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) {
      pos++;
    }
    if (start === pos) throw new Error("Num");
    const num = Number(cleaned.slice(start, pos));
    if (Number.isNaN(num)) throw new Error("NaN");
    return num;
  }

  try {
    const res = parseExpression();
    if (pos !== cleaned.length || !Number.isFinite(res)) return "Error";
    return Number.isInteger(res)
      ? String(res)
      : res.toFixed(4).replace(/\.?0+$/, "");
  } catch {
    return "Error";
  }
}

interface WidgetRendererProps {
  widget: WidgetItem;
  onUpdateConfig: (patchConfig: Record<string, unknown>) => void;
  readOnly?: boolean;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "#161616",
  borderColor: "#2a2a2a",
  borderRadius: "12px",
  color: "#ffffff",
  fontSize: "12px",
};

export function WidgetRenderer({
  widget,
  onUpdateConfig,
  readOnly = false,
}: WidgetRendererProps) {
  const [newTaskText, setNewTaskText] = useState("");
  const config = widget.config ?? {};

  const chartHeightClass =
    widget.height === "lg"
      ? "h-80"
      : widget.height === "sm"
        ? "h-44"
        : "h-64";

  if (widget.type === "text") {
    const content = String(config.content ?? "");
    return (
      <div className={cn("flex flex-col", chartHeightClass)}>
        <textarea
          value={content}
          readOnly={readOnly}
          onChange={(e) => onUpdateConfig({ content: e.target.value })}
          placeholder="Write notes or status summaries"
          aria-label={`${widget.title} text content`}
          className={cn(
            "flex-1 w-full resize-none rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3 text-sm leading-relaxed text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]",
            readOnly && "cursor-default opacity-80"
          )}
        />
      </div>
    );
  }

  if (widget.type === "bar") {
    const data = Array.isArray(config.data)
      ? (config.data as Array<Record<string, unknown>>)
      : [];
    const xKey = String(config.xKey ?? "label");
    const seriesKey = String(config.seriesKey ?? "value");
    const secondaryKey = config.secondaryKey ? String(config.secondaryKey) : null;
    const color = String(config.color ?? "#3b82f6");

    return (
      <div className={cn("w-full", chartHeightClass)}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis dataKey={xKey} stroke="#6e6e73" fontSize={12} tickLine={false} />
            <YAxis stroke="#6e6e73" fontSize={12} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "12px", color: "#a8a8a8" }} />
            <Bar dataKey={seriesKey} fill={color} radius={[4, 4, 0, 0]} />
            {secondaryKey && (
              <Bar dataKey={secondaryKey} fill="#3a3a3c" radius={[4, 4, 0, 0]} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (widget.type === "line") {
    const data = Array.isArray(config.data)
      ? (config.data as Array<Record<string, unknown>>)
      : [];
    const xKey = String(config.xKey ?? "label");
    const seriesKey = String(config.seriesKey ?? "value");
    const color = String(config.color ?? "#3b82f6");
    const smooth = Boolean(config.smooth ?? true);

    return (
      <div className={cn("w-full", chartHeightClass)}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis dataKey={xKey} stroke="#6e6e73" fontSize={12} tickLine={false} />
            <YAxis stroke="#6e6e73" fontSize={12} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line
              type={smooth ? "monotone" : "linear"}
              dataKey={seriesKey}
              stroke={color}
              strokeWidth={2}
              dot={{ r: 3, fill: color }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (widget.type === "pie") {
    const data = Array.isArray(config.data)
      ? (config.data as Array<{ name: string; value: number; color?: string }>)
      : [];
    const donut = Boolean(config.donut ?? true);
    const palette = ["#3b82f6", "#7c7c80", "#4b4b4f", "#3a3a3c", "#2a2a2a"];

    return (
      <div className={cn("w-full", chartHeightClass)}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={donut ? "52%" : 0}
              outerRadius="78%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry, idx) => (
                <Cell
                  key={`${entry.name}-${idx}`}
                  fill={palette[idx % palette.length]}
                />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "12px", color: "#a8a8a8" }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (widget.type === "table") {
    const columns = Array.isArray(config.columns)
      ? (config.columns as string[])
      : ["Column 1", "Column 2"];
    const rows = Array.isArray(config.rows)
      ? (config.rows as string[][])
      : [];

    const updateColumn = (colIdx: number, value: string) => {
      const nextCols = columns.map((c, idx) => (idx === colIdx ? value : c));
      onUpdateConfig({ columns: nextCols });
    };

    const updateCell = (rowIdx: number, colIdx: number, value: string) => {
      const nextRows = rows.map((r, rI) =>
        rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? value : c)) : r
      );
      onUpdateConfig({ rows: nextRows });
    };

    const addRow = () => {
      const nextRow = columns.map(() => "");
      onUpdateConfig({ rows: [...rows, nextRow] });
    };

    const removeRow = (rowIdx: number) => {
      onUpdateConfig({ rows: rows.filter((_, rI) => rI !== rowIdx) });
    };

    return (
      <div className={cn("flex flex-col overflow-hidden", chartHeightClass)}>
        <div className="flex-1 overflow-auto rounded-xl border border-[#2a2a2a] bg-[#0a0a0a]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#2a2a2a] bg-[#161616] text-[#6e6e73]">
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx} className="px-2 py-1.5 font-medium">
                    <input
                      type="text"
                      readOnly={readOnly}
                      value={col}
                      onChange={(e) => updateColumn(idx, e.target.value)}
                      aria-label={`Column ${idx + 1} header`}
                      className={cn(
                        "w-full rounded-lg bg-transparent px-2 py-1 font-medium text-[#a8a8a8] focus:bg-[#1f1f1f] focus:text-white focus:outline-none",
                        readOnly && "cursor-default"
                      )}
                    />
                  </th>
                ))}
                {!readOnly && <th className="w-8 px-1 py-1.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2a2a]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#1f1f1f]/60">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-2 py-1.5">
                      <input
                        type="text"
                        readOnly={readOnly}
                        value={row[cIdx] ?? ""}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        aria-label={`Row ${rIdx + 1} ${columns[cIdx]}`}
                        className={cn(
                          "w-full rounded-lg bg-transparent px-2 py-1 text-white focus:bg-[#1f1f1f] focus:outline-none",
                          readOnly && "cursor-default opacity-85"
                        )}
                      />
                    </td>
                  ))}
                  {!readOnly && (
                    <td className="px-1.5 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(rIdx)}
                        aria-label={`Delete row ${rIdx + 1}`}
                        className="rounded-md p-1 text-[#6e6e73] hover:text-[#e5484d] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={addRow}
            className="mt-2 inline-flex h-7 items-center gap-1 self-start rounded-full border border-[#2a2a2a] bg-[#1f1f1f] px-3 text-xs font-medium text-[#a8a8a8] hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            Add row
          </button>
        )}
      </div>
    );
  }

  if (widget.type === "calculator") {
    const expression = String(config.expression ?? "");
    const result = String(config.result ?? "");
    const history = Array.isArray(config.history)
      ? (config.history as string[])
      : [];

    const compute = () => {
      const computed = evaluateArithmetic(expression);
      const nextHistory =
        computed !== "Error" && computed !== "Invalid"
          ? [`${expression} = ${computed}`, ...history].slice(0, 5)
          : history;
      onUpdateConfig({ result: computed, history: nextHistory });
    };

    const appendToken = (token: string) => {
      onUpdateConfig({ expression: `${expression}${token}` });
    };

    return (
      <div className={cn("flex flex-col justify-between gap-2", chartHeightClass)}>
        <div className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly={readOnly}
              value={expression}
              onChange={(e) => onUpdateConfig({ expression: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !readOnly) {
                  e.preventDefault();
                  compute();
                }
              }}
              placeholder="(1200 * 0.15) + 400"
              aria-label="Calculator expression"
              className={cn(
                "flex-1 bg-transparent font-mono text-sm text-white focus:outline-none",
                readOnly && "cursor-default opacity-85"
              )}
            />
            {!readOnly && (
              <button
                type="button"
                onClick={compute}
                className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#0a0a0a] hover:bg-[#ededed] cursor-pointer"
              >
                =
              </button>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-[#2a2a2a] pt-1.5">
            <span className="text-xs text-[#6e6e73]">Result</span>
            <span className="font-mono text-base font-medium text-[#3b82f6] tabular-nums">
              {result || "0"}
            </span>
          </div>
        </div>

        {!readOnly && (
          <div className="grid grid-cols-5 gap-1.5 text-xs font-mono">
            {["7", "8", "9", "/", "("].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendToken(k)}
                className="rounded-lg border border-[#2a2a2a] bg-[#1f1f1f] py-1 text-white hover:border-[#3a3a3c] cursor-pointer"
              >
                {k}
              </button>
            ))}
            {["4", "5", "6", "*", ")"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendToken(k)}
                className="rounded-lg border border-[#2a2a2a] bg-[#1f1f1f] py-1 text-white hover:border-[#3a3a3c] cursor-pointer"
              >
                {k}
              </button>
            ))}
            {["1", "2", "3", "-", "+"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendToken(k)}
                className="rounded-lg border border-[#2a2a2a] bg-[#1f1f1f] py-1 text-white hover:border-[#3a3a3c] cursor-pointer"
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {history.length > 0 && (
          <div className="text-xs font-mono text-[#6e6e73] truncate tabular-nums">
            Last: {history[0]}
          </div>
        )}
      </div>
    );
  }

  // Task widget
  const tasks = Array.isArray(config.tasks)
    ? (config.tasks as Array<{ id: string; text: string; done: boolean }>)
    : [];
  const completedCount = tasks.filter((t) => t.done).length;
  const pct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const toggleTask = (taskId: string) => {
    if (readOnly) return;
    onUpdateConfig({
      tasks: tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    });
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !newTaskText.trim()) return;
    onUpdateConfig({
      tasks: [
        ...tasks,
        { id: `t-${Date.now()}`, text: newTaskText.trim(), done: false },
      ],
    });
    setNewTaskText("");
  };

  const deleteTask = (taskId: string) => {
    if (readOnly) return;
    onUpdateConfig({ tasks: tasks.filter((t) => t.id !== taskId) });
  };

  return (
    <div className={cn("flex flex-col gap-3", chartHeightClass)}>
      <div className="flex items-center justify-between text-xs text-[#6e6e73] tabular-nums">
        <span>
          {completedCount} of {tasks.length} completed
        </span>
        <span className="font-mono text-[#a8a8a8]">{pct}%</span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#2a2a2a] overflow-hidden">
        <div
          className="h-full bg-white transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="flex-1 overflow-auto space-y-1.5 pr-1">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3 py-2 text-xs"
          >
            <button
              type="button"
              onClick={() => toggleTask(task.id)}
              className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                  task.done
                    ? "border-white bg-white text-[#0a0a0a]"
                    : "border-[#3a3a3c] bg-transparent"
                )}
              >
                {task.done && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
              </span>
              <span
                className={cn(
                  "truncate",
                  task.done ? "line-through text-[#6e6e73]" : "text-white"
                )}
              >
                {task.text}
              </span>
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                aria-label={`Delete task ${task.text}`}
                className="text-[#6e6e73] hover:text-[#e5484d] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {!readOnly && (
        <form onSubmit={addTask} className="flex gap-2">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="Add task"
            aria-label="New task text"
            className="h-8 min-w-0 flex-1 rounded-full border border-[#2a2a2a] bg-[#0a0a0a] px-3 text-xs text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
          />
          <button
            type="submit"
            className="h-8 whitespace-nowrap shrink-0 rounded-full border border-[#2a2a2a] bg-[#1f1f1f] px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium text-white hover:border-[#3a3a3c] cursor-pointer"
          >
            Add
          </button>
        </form>
      )}
    </div>
  );
}
