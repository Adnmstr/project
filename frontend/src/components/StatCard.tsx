"use client";

import React from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accentClass?: string;
  delay?: string;
}

/**
 * StatCard — Displays a single key metric in a compact card.
 * Used in the dashboard header row to surface RMSE, MAE, dataset size, etc.
 */
export default function StatCard({
  label,
  value,
  sub,
  icon,
  accentClass = "text-accent-cool",
  delay = "delay-100",
}: StatCardProps) {
  return (
    <div
      className={`animate-fade-up ${delay} rounded-xl border border-surface-3/60
        bg-surface-1/80 backdrop-blur-sm p-5 flex flex-col gap-3
        hover:border-surface-3 transition-colors duration-300`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-widest text-accent-muted">
          {label}
        </span>
        <span className={`${accentClass} opacity-60`}>{icon}</span>
      </div>
      <div>
        <span className={`font-display text-3xl ${accentClass}`}>{value}</span>
        {sub && (
          <span className="ml-2 text-sm text-accent-muted font-light">
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}
