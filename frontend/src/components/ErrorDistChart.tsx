"use client";

import React, { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { ModelResult } from "@/lib/types";

interface ErrorDistProps {
  models: Record<string, ModelResult>;
}

/**
 * ErrorDistChart — Histogram of prediction residuals (predicted - actual)
 * for the improved GRU model. Shows error distribution shape — a tight,
 * centered bell curve indicates good model calibration.
 */
export default function ErrorDistChart({ models }: ErrorDistProps) {
  const improved = models["improved_gru"] ?? Object.values(models)[0];
  if (!improved) return null;

  // Compute residuals and bin them into a histogram
  const histogram = useMemo(() => {
    const residuals = improved.predictions.map(
      (p, i) => p - improved.actuals[i]
    );

    const binCount = 40;
    const min = Math.min(...residuals);
    const max = Math.max(...residuals);
    const binWidth = (max - min) / binCount;

    const bins = Array.from({ length: binCount }, (_, i) => ({
      center: parseFloat((min + binWidth * (i + 0.5)).toFixed(2)),
      range: `${(min + binWidth * i).toFixed(1)} to ${(min + binWidth * (i + 1)).toFixed(1)}`,
      count: 0,
    }));

    for (const r of residuals) {
      const idx = Math.min(
        Math.floor((r - min) / binWidth),
        binCount - 1
      );
      bins[idx].count++;
    }

    return bins;
  }, [improved]);

  return (
    <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-3 w-3 rounded-full bg-accent-cool/80" />
        <span className="text-xs font-medium uppercase tracking-widest text-accent-muted">
          Residual Distribution — {improved.config.model_type}
        </span>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={histogram}
          margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
        >
          <CartesianGrid stroke="#1f2533" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="center"
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={{ stroke: "#1f2533" }}
            tickFormatter={(v: number) => `${v}°`}
            interval={Math.floor(histogram.length / 8)}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "#181c26",
              border: "1px solid #1f2533",
              borderRadius: 8,
              fontSize: 12,
              color: "#e4e8f0",
            }}
            formatter={(val: number) => [val, "Count"]}
            labelFormatter={(l: number) => `Error: ${l}°C`}
          />
          <Bar dataKey="count" radius={[3, 3, 0, 0]}>
            {histogram.map((entry) => (
              <Cell
                key={entry.center}
                fill={
                  Math.abs(entry.center) < 1
                    ? "#4ae87a"
                    : Math.abs(entry.center) < 3
                    ? "#4a9ee8"
                    : "#e8734a"
                }
                fillOpacity={0.7}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-3 flex gap-4 text-xs text-accent-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-accent-green/70" />
          {"< 1°C"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-accent-cool/70" />
          {"1–3°C"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-accent-warm/70" />
          {"> 3°C"}
        </span>
      </div>
    </div>
  );
}
