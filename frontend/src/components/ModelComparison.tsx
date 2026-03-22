"use client";

import React from "react";
import { ModelResult } from "@/lib/types";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";

interface ModelComparisonProps {
  models: Record<string, ModelResult>;
}

/**
 * ModelComparison — Side-by-side table comparing the baseline RNN vs.
 * the improved GRU on key metrics: RMSE, MAE, parameter count,
 * architecture details, and training time.
 */
export default function ModelComparison({ models }: ModelComparisonProps) {
  const entries = Object.entries(models);
  if (entries.length < 2) return null;

  const [baselineName, baseline] = entries[0];
  const [improvedName, improved] = entries[1];

  // Compute % improvement for RMSE and MAE
  const rmseDelta = ((baseline.rmse - improved.rmse) / baseline.rmse) * 100;
  const maeDelta = ((baseline.mae - improved.mae) / baseline.mae) * 100;

  const rows: {
    label: string;
    baseline: string;
    improved: string;
    delta?: number; // positive = improved is better
    unit?: string;
  }[] = [
    {
      label: "Architecture",
      baseline: baseline.config.model_type,
      improved: improved.config.model_type,
    },
    {
      label: "Hidden Size",
      baseline: String(baseline.config.hidden_size),
      improved: String(improved.config.hidden_size),
    },
    {
      label: "Layers",
      baseline: String(baseline.config.num_layers),
      improved: String(improved.config.num_layers),
    },
    {
      label: "Dropout",
      baseline: String(baseline.config.dropout),
      improved: String(improved.config.dropout),
    },
    {
      label: "Learning Rate",
      baseline: String(baseline.config.learning_rate),
      improved: String(improved.config.learning_rate),
    },
    {
      label: "Epochs",
      baseline: String(baseline.config.epochs),
      improved: String(improved.config.epochs),
    },
    {
      label: "Parameters",
      baseline: baseline.param_count.toLocaleString(),
      improved: improved.param_count.toLocaleString(),
    },
    {
      label: "RMSE",
      baseline: `${baseline.rmse.toFixed(4)}°C`,
      improved: `${improved.rmse.toFixed(4)}°C`,
      delta: rmseDelta,
      unit: "%",
    },
    {
      label: "MAE",
      baseline: `${baseline.mae.toFixed(4)}°C`,
      improved: `${improved.mae.toFixed(4)}°C`,
      delta: maeDelta,
      unit: "%",
    },
    {
      label: "Train Time",
      baseline: `${baseline.total_train_time.toFixed(1)}s`,
      improved: `${improved.total_train_time.toFixed(1)}s`,
    },
  ];

  return (
    <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm overflow-hidden">
      {/* Table header */}
      <div className="grid grid-cols-4 gap-px bg-surface-3/30">
        <div className="bg-surface-1 p-4 text-xs font-medium uppercase tracking-widest text-accent-muted">
          Metric
        </div>
        <div className="bg-surface-1 p-4 text-xs font-medium uppercase tracking-widest text-accent-warm text-center">
          Baseline RNN
        </div>
        <div className="bg-surface-1 p-4 text-xs font-medium uppercase tracking-widest text-accent-cool text-center">
          Improved GRU
        </div>
        <div className="bg-surface-1 p-4 text-xs font-medium uppercase tracking-widest text-accent-muted text-center">
          Change
        </div>
      </div>

      {/* Table rows */}
      {rows.map((row, i) => (
        <div
          key={row.label}
          className={`grid grid-cols-4 gap-px ${
            i % 2 === 0 ? "bg-surface-3/10" : "bg-transparent"
          }`}
        >
          <div className="p-3 px-4 text-sm text-accent-muted font-medium">
            {row.label}
          </div>
          <div className="p-3 text-sm font-mono text-white/80 text-center">
            {row.baseline}
          </div>
          <div className="p-3 text-sm font-mono text-white/80 text-center">
            {row.improved}
          </div>
          <div className="p-3 text-sm font-mono text-center flex items-center justify-center gap-1">
            {row.delta !== undefined ? (
              <>
                {row.delta > 1 ? (
                  <ArrowDown size={12} className="text-accent-green" />
                ) : row.delta < -1 ? (
                  <ArrowUp size={12} className="text-accent-warm" />
                ) : (
                  <Minus size={12} className="text-accent-muted" />
                )}
                <span
                  className={
                    row.delta > 1
                      ? "text-accent-green"
                      : row.delta < -1
                      ? "text-accent-warm"
                      : "text-accent-muted"
                  }
                >
                  {Math.abs(row.delta).toFixed(1)}%
                </span>
              </>
            ) : (
              <span className="text-accent-muted">—</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
