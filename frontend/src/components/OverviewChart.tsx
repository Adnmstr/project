"use client";

import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { TimeSeries, DatasetInfo } from "@/lib/types";

interface OverviewChartProps {
  series: TimeSeries;
  info: DatasetInfo;
}

/**
 * OverviewChart — Full 2009-2016 temperature time series.
 * Shows the complete dataset with a gradient area fill, the mean
 * temperature as a reference line, and the train/test split boundary.
 */
export default function OverviewChart({ series, info }: OverviewChartProps) {
  // Build chart data — parse the date string for display
  const data = series.dates.map((d, i) => ({
    date: d,
    // Show abbreviated date label: "Jan 2010"
    label: formatDate(d),
    temp: parseFloat(series.values[i].toFixed(1)),
  }));

  // Approximate where the 80/20 train-test split falls in the overview
  const splitIndex = Math.floor(data.length * 0.8);
  const splitLabel = data[splitIndex]?.label ?? "";

  return (
    <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-3 w-3 rounded-full bg-accent-cool/80" />
        <span className="text-xs font-medium uppercase tracking-widest text-accent-muted">
          Temperature — Full Dataset (Daily)
        </span>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4a9ee8" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#4a9ee8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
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
            domain={["dataMin - 2", "dataMax + 2"]}
          />
          <Tooltip
            contentStyle={{
              background: "#181c26",
              border: "1px solid #1f2533",
              borderRadius: 8,
              fontSize: 12,
              color: "#e4e8f0",
            }}
            formatter={(val: number) => [`${val.toFixed(1)}°C`, "Temperature"]}
            labelFormatter={(l: string) => l}
          />
          {/* Mean reference line */}
          <ReferenceLine
            y={info.temp_mean_degc}
            stroke="#8892a6"
            strokeDasharray="4 4"
            strokeOpacity={0.5}
            label={{
              value: `μ = ${info.temp_mean_degc.toFixed(1)}°C`,
              position: "right",
              fill: "#8892a6",
              fontSize: 10,
            }}
          />
          {/* Train/test split vertical line */}
          <ReferenceLine
            x={splitLabel}
            stroke="#e8734a"
            strokeDasharray="4 4"
            strokeOpacity={0.6}
            label={{
              value: "Train | Test →",
              position: "top",
              fill: "#e8734a",
              fontSize: 10,
            }}
          />
          <Area
            type="monotone"
            dataKey="temp"
            stroke="#4a9ee8"
            strokeWidth={1.2}
            fill="url(#tempGrad)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-accent-muted">
        <span>
          Range: {info.temp_min_degc.toFixed(1)}°C to {info.temp_max_degc.toFixed(1)}°C
        </span>
        <span>·</span>
        <span>{info.hourly_rows.toLocaleString()} hourly samples</span>
        <span>·</span>
        <span>{info.features} weather features</span>
      </div>
    </div>
  );
}

/** Convert "01.01.2009 00:10:00" → "Jan 2009" */
function formatDate(raw: string): string {
  const parts = raw.split(" ")[0].split(".");
  if (parts.length < 3) return raw;
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const m = parseInt(parts[1], 10) - 1;
  return `${months[m] ?? "?"} ${parts[2]}`;
}
