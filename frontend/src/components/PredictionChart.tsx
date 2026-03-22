"use client";

import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
  Brush,
} from "recharts";
import { ModelResult } from "@/lib/types";

interface PredictionChartProps {
  models: Record<string, ModelResult>;
}

/**
 * PredictionChart — Actual vs. predicted temperatures on the test set.
 * Includes a model selector and a brush slider for zooming into specific
 * date ranges. The residual error band is shown via the tooltip.
 */
export default function PredictionChart({ models }: PredictionChartProps) {
  const modelNames = Object.keys(models);
  const [activeModel, setActiveModel] = useState(modelNames[1] ?? modelNames[0]);
  const model = models[activeModel];

  // Build chart data with residual error
  const data = useMemo(() => {
    if (!model) return [];
    return model.dates.map((d, i) => {
      const actual = model.actuals[i];
      const pred = model.predictions[i];
      return {
        date: d,
        label: formatDateShort(d),
        actual: parseFloat(actual.toFixed(2)),
        predicted: parseFloat(pred.toFixed(2)),
        error: parseFloat((pred - actual).toFixed(2)),
      };
    });
  }, [model]);

  if (!model) return null;

  return (
    <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm p-5">
      {/* Header with model toggle */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-accent-green/80" />
          <span className="text-xs font-medium uppercase tracking-widest text-accent-muted">
            Actual vs. Predicted — Test Set
          </span>
        </div>
        <div className="flex gap-2">
          {modelNames.map((name) => (
            <button
              key={name}
              onClick={() => setActiveModel(name)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors
                ${activeModel === name
                  ? "bg-surface-3 text-white"
                  : "bg-surface-2 text-accent-muted hover:text-white"
                }`}
            >
              {models[name].config.model_type}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="#1f2533" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={{ stroke: "#1f2533" }}
            interval={Math.floor(data.length / 8)}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}°`}
          />
          <Tooltip
            contentStyle={{
              background: "#181c26",
              border: "1px solid #1f2533",
              borderRadius: 8,
              fontSize: 12,
              color: "#e4e8f0",
            }}
            formatter={(val: number, name: string) => [
              `${val.toFixed(2)}°C`,
              name.charAt(0).toUpperCase() + name.slice(1),
            ]}
            labelFormatter={(l: string) => l}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "#8892a6" }}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#8892a6"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#4ae87a"
            strokeWidth={1.8}
            dot={false}
            isAnimationActive={false}
          />
          {/* Brush for zooming into date ranges */}
          <Brush
            dataKey="label"
            height={28}
            stroke="#1f2533"
            fill="#11141b"
            travellerWidth={8}
            startIndex={0}
            endIndex={Math.min(data.length - 1, 400)}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Quick stats for selected model */}
      <div className="mt-4 flex flex-wrap gap-6 text-xs text-accent-muted">
        <span>
          RMSE:{" "}
          <span className="text-white font-mono">{model.rmse.toFixed(4)}°C</span>
        </span>
        <span>
          MAE:{" "}
          <span className="text-white font-mono">{model.mae.toFixed(4)}°C</span>
        </span>
        <span>
          Test samples:{" "}
          <span className="text-white font-mono">
            {model.dates.length.toLocaleString()}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Convert "05.07.2015 18:00:00" → "Jul 5 '15" */
function formatDateShort(raw: string): string {
  const parts = raw.split(" ")[0].split(".");
  if (parts.length < 3) return raw;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const y = parts[2].slice(2);
  return `${months[m]} ${d} '${y}`;
}
