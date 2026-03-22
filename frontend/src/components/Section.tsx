"use client";

import React from "react";

interface SectionProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  delay?: string;
  id?: string;
}

/**
 * Section — Wraps each dashboard block with a consistent heading style.
 * Provides staggered fade-up animations and an optional anchor id.
 */
export default function Section({
  title,
  subtitle,
  children,
  delay = "delay-200",
  id,
}: SectionProps) {
  return (
    <section id={id} className={`animate-fade-up ${delay}`}>
      <div className="mb-6">
        <h2 className="font-display text-2xl text-white/90">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-accent-muted font-light leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
