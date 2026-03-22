"use client";

import React, { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { ModelResult } from "@/lib/types";

interface LossChartProps {
  models: Record<string, ModelResult>;
}

/**
 * LossChart — Plots training and validation loss per epoch for both models.
 * Users can toggle between train-only, test-only, or both loss curves.
 * Demonstrates convergence speed and potential overfitting.
 */
export default function LossChart({ models }: LossChartProps) {
  const [showTrain, setShowTrain] = useState(true);
  const [showTest, setShowTest] = useState(true);

  const entries = Object.entries(models);

  // Build unified epoch-indexed data — pad shorter model with nulls
  const maxEpochs = Math.max(...entries.map(([, m]) => m.config.epochs));
  const data = Array.from({ length: maxEpochs }, (_, i) => {
    const row: Record<string, number | null> = { epoch: i + 1 };
    for (const [name, model] of entries) {
      row[`${name}_train`] = model.train_losses[i] ?? null;
      row[`${name}_test`] = model.test_losses[i] ?? null;
    }
    return row;
  });

  const colors: Record<string, { train: string; test: string }> = {
    baseline_rnn: { train: "#e8734a", test: "#e8734a" },
    improved_gru: { train: "#4a9ee8", test: "#4a9ee8" },
  };

  return (
    <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm p-5">
      {/* Header + toggle buttons */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-3 w-3 rounded-full bg-accent-warm/80" />
          <span className="text-xs font-medium uppercase tracking-widest text-accent-muted">
            Loss Over Epochs
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowTrain(!showTrain)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors
              ${showTrain
                ? "bg-surface-3 text-white"
                : "bg-surface-2 text-accent-muted hover:text-white"
              }`}
          >
            Train
          </button>
          <button
            onClick={() => setShowTest(!showTest)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors
              ${showTest
                ? "bg-surface-3 text-white"
                : "bg-surface-2 text-accent-muted hover:text-white"
              }`}
          >
            Test
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="#1f2533" strokeDasharray="3 3" />
          <XAxis
            dataKey="epoch"
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={{ stroke: "#1f2533" }}
            label={{
              value: "Epoch",
              position: "insideBottomRight",
              offset: -4,
              fill: "#8892a6",
              fontSize: 10,
            }}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#8892a6" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => v.toFixed(3)}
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
              val.toFixed(6),
              name.replace("_", " ").replace("baseline rnn", "RNN").replace("improved gru", "GRU"),
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "#8892a6" }}
            formatter={(val: string) =>
              val
                .replace("baseline_rnn_train", "RNN Train")
                .replace("baseline_rnn_test", "RNN Test")
                .replace("improved_gru_train", "GRU Train")
                .replace("improved_gru_test", "GRU Test")
            }
          />
          {entries.map(([name]) => {
            const c = colors[name] ?? { train: "#aaa", test: "#aaa" };
            return (
              <React.Fragment key={name}>
                {showTrain && (
                  <Line
                    type="monotone"
                    dataKey={`${name}_train`}
                    stroke={c.train}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                )}
                {showTest && (
                  <Line
                    type="monotone"
                    dataKey={`${name}_test`}
                    stroke={c.test}
                    strokeWidth={2}
                    strokeDasharray="6 3"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                )}
              </React.Fragment>
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
