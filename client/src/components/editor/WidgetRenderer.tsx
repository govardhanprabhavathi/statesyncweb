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
    while (pos < cleaned.length && (cleaned[pos] === "+" || cleaned[pos] === "-")) {
      const op = cleaned[pos++];
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === "*" || cleaned[pos] === "/")) {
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
    return Number.isInteger(res) ? String(res) : res.toFixed(4).replace(/\.?0+$/, "");
  } catch {
    return "Error";
  }
}

interface WidgetRendererProps {
  widget: WidgetItem;
  onUpdateConfig: (patchConfig: Record<string, unknown>) => void;
  readOnly?: boolean;
}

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
          placeholder="Write notes, action items, or status summaries..."
          aria-label={`${widget.title} text content`}
          className="flex-1 w-full resize-none rounded-lg border border-slate-800 bg-[#080c14] p-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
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
    const secondaryColor = String(config.secondaryColor ?? "#10b981");

    return (
      <div className={cn("w-full", chartHeightClass)}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey={seriesKey} fill={color} radius={[4, 4, 0, 0]} />
            {secondaryKey && (
              <Bar
                dataKey={secondaryKey}
                fill={secondaryColor}
                radius={[4, 4, 0, 0]}
              />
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
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey={xKey} stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
            />
            <Line
              type={smooth ? "monotone" : "linear"}
              dataKey={seriesKey}
              stroke={color}
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: color }}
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
    const palette = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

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
              innerRadius={donut ? "48%" : 0}
              outerRadius="78%"
              paddingAngle={2}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={`${entry.name}-${idx}`}
                  fill={entry.color || palette[idx % palette.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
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

    return (
      <div className={cn("flex flex-col overflow-hidden", chartHeightClass)}>
        <div className="flex-1 overflow-auto rounded-lg border border-slate-800 bg-[#080c14]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/90 text-slate-300">
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx} className="px-3 py-2 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-900/40">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-2 py-1.5">
                      <input
                        type="text"
                        readOnly={readOnly}
                        value={row[cIdx] ?? ""}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        aria-label={`Row ${rIdx + 1} ${columns[cIdx]}`}
                        className="w-full rounded bg-transparent px-1.5 py-1 text-slate-200 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={addRow}
            className="mt-2 inline-flex items-center gap-1 self-start rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-blue-500/40 hover:text-white cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Add Row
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
        <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly={readOnly}
              value={expression}
              onChange={(e) => onUpdateConfig({ expression: e.target.value })}
              placeholder="e.g. (1200 * 0.15) + 400"
              aria-label="Calculator expression"
              className="flex-1 bg-transparent font-mono text-sm text-slate-200 focus:outline-none"
            />
            {!readOnly && (
              <button
                type="button"
                onClick={compute}
                className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                =
              </button>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-800/80 pt-1.5">
            <span className="text-[11px] text-slate-500">Result</span>
            <span className="font-mono text-base font-bold text-blue-400">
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
                className="rounded border border-slate-800 bg-slate-900 py-1 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {k}
              </button>
            ))}
            {["4", "5", "6", "*", ")"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendToken(k)}
                className="rounded border border-slate-800 bg-slate-900 py-1 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {k}
              </button>
            ))}
            {["1", "2", "3", "-", "+"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendToken(k)}
                className="rounded border border-slate-800 bg-slate-900 py-1 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {history.length > 0 && (
          <div className="text-[11px] font-mono text-slate-500 truncate">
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
    <div className={cn("flex flex-col gap-2.5", chartHeightClass)}>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          {completedCount} of {tasks.length} completed
        </span>
        <span className="font-mono text-blue-400">
          {tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0}%
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-blue-500 transition-all"
          style={{
            width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%`,
          }}
        />
      </div>

      <ul className="flex-1 overflow-auto space-y-1.5 pr-1">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#080c14] px-2.5 py-1.5 text-xs"
          >
            <button
              type="button"
              onClick={() => toggleTask(task.id)}
              className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                  task.done
                    ? "border-blue-500 bg-blue-600 text-white"
                    : "border-slate-600 bg-transparent"
                )}
              >
                {task.done && <Check className="h-3 w-3" />}
              </span>
              <span
                className={cn(
                  "truncate",
                  task.done ? "line-through text-slate-500" : "text-slate-200"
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
                className="text-slate-500 hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {!readOnly && (
        <form onSubmit={addTask} className="flex gap-1.5">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="Add task..."
            aria-label="New task text"
            className="flex-1 rounded-lg border border-slate-800 bg-[#080c14] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
          >
            Add
          </button>
        </form>
      )}
    </div>
  );
}
