"use client";

import React from "react";
import { ResultsData } from "@/lib/types";
import StatCard from "@/components/StatCard";
import Section from "@/components/Section";
import OverviewChart from "@/components/OverviewChart";
import LossChart from "@/components/LossChart";
import PredictionChart from "@/components/PredictionChart";
import ModelComparison from "@/components/ModelComparison";
import ErrorDistChart from "@/components/ErrorDistChart";
import {
  Thermometer,
  Database,
  Brain,
  Timer,
  TrendingDown,
  Layers,
} from "lucide-react";

interface Props {
  data: ResultsData;
}

/**
 * DashboardClient — Main interactive dashboard.
 *
 * Layout:
 *   1. Hero header with project title and description
 *   2. Key metrics row (stat cards)
 *   3. Full dataset overview chart
 *   4. Training loss comparison
 *   5. Actual vs. predicted chart with model selector
 *   6. Side-by-side model comparison table
 *   7. Residual error distribution
 *   8. Methodology / report section
 */
export default function DashboardClient({ data }: Props) {
  const { dataset_info: info, models, full_temperature } = data;
  const improved = models["improved_gru"] ?? Object.values(models)[0];
  const baseline = models["baseline_rnn"] ?? Object.values(models)[0];

  return (
    <div className="min-h-screen">
      {/* ── Ambient background glow ──────────────────────────────── */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/3 -left-1/4 w-[800px] h-[800px] rounded-full bg-accent-cool/[0.03] blur-[120px]" />
        <div className="absolute -bottom-1/3 -right-1/4 w-[600px] h-[600px] rounded-full bg-accent-warm/[0.03] blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* ── Hero Header ────────────────────────────────────────── */}
        <header className="animate-fade-up space-y-4 pb-4 border-b border-surface-3/40">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-accent-cool/10 border border-accent-cool/20">
              <Thermometer size={20} className="text-accent-cool" />
            </div>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
                Jena Climate RNN
              </h1>
              <p className="text-sm text-accent-muted font-light">
                PyTorch Temperature Forecasting — 2009 to 2016
              </p>
            </div>
          </div>
          <p className="text-sm text-accent-muted/80 font-light leading-relaxed max-w-3xl">
            A recurrent neural network trained on the Max Planck Institute&apos;s Jena
            Climate dataset to forecast hourly temperature. This dashboard compares
            a baseline vanilla RNN against an improved GRU architecture, visualizing
            training convergence, prediction accuracy, and error distributions.
          </p>

          {/* Nav pills */}
          <nav className="flex flex-wrap gap-2 pt-2">
            {["overview", "training", "predictions", "comparison", "report"].map(
              (s) => (
                <a
                  key={s}
                  href={`#${s}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-2 text-accent-muted
                    hover:bg-surface-3 hover:text-white transition-colors capitalize"
                >
                  {s}
                </a>
              )
            )}
          </nav>
        </header>

        {/* ── Stat Cards Row ─────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Best RMSE"
            value={`${improved.rmse.toFixed(2)}°C`}
            sub="GRU"
            icon={<TrendingDown size={18} />}
            accentClass="text-accent-green"
            delay="delay-100"
          />
          <StatCard
            label="Dataset Size"
            value={info.total_raw_rows.toLocaleString()}
            sub="rows"
            icon={<Database size={18} />}
            accentClass="text-accent-cool"
            delay="delay-200"
          />
          <StatCard
            label="GRU Params"
            value={improved.param_count.toLocaleString()}
            icon={<Brain size={18} />}
            accentClass="text-accent-warm"
            delay="delay-300"
          />
          <StatCard
            label="Sequence"
            value={`${info.sequence_length}h`}
            sub={`${(info.sequence_length / 24).toFixed(0)} days`}
            icon={<Timer size={18} />}
            accentClass="text-accent-muted"
            delay="delay-400"
          />
        </div>

        {/* ── Dataset Overview ────────────────────────────────────── */}
        <Section
          id="overview"
          title="Dataset Overview"
          subtitle="Complete temperature time series from the Jena Climate dataset, 
            subsampled to daily resolution. The vertical line marks the 80/20 
            train-test split boundary."
          delay="delay-200"
        >
          <OverviewChart series={full_temperature} info={info} />
        </Section>

        {/* ── Training Loss ──────────────────────────────────────── */}
        <Section
          id="training"
          title="Training Convergence"
          subtitle="Per-epoch MSE loss for both models. Solid lines show training loss; 
            dashed lines show test/validation loss. The GRU model converges to a 
            lower loss floor, indicating better capacity for temporal patterns."
          delay="delay-300"
        >
          <LossChart models={models} />
        </Section>

        {/* ── Predictions ────────────────────────────────────────── */}
        <Section
          id="predictions"
          title="Temperature Predictions"
          subtitle="Actual vs. predicted temperature on the held-out test set. Use the 
            model toggle to switch between architectures, and the brush slider 
            to zoom into specific date ranges."
          delay="delay-300"
        >
          <PredictionChart models={models} />
        </Section>

        {/* ── Model Comparison + Error Dist ───────────────────────── */}
        <Section
          id="comparison"
          title="Model Comparison"
          subtitle="Side-by-side comparison of architecture choices, hyperparameters, 
            and evaluation metrics between the baseline RNN and improved GRU."
          delay="delay-400"
        >
          <div className="space-y-6">
            <ModelComparison models={models} />
            <ErrorDistChart models={models} />
          </div>
        </Section>

        {/* ── Report / Methodology ───────────────────────────────── */}
        <Section
          id="report"
          title="Methodology Report"
          subtitle="Detailed documentation of the data pipeline, model architecture, 
            training procedure, and key observations."
          delay="delay-500"
        >
          <div className="rounded-xl border border-surface-3/60 bg-surface-1/80 backdrop-blur-sm p-6 sm:p-8">
            <div className="prose-custom space-y-8 text-sm text-accent-muted/90 leading-relaxed">
              {/* 1. Data Preprocessing */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-accent-cool" />
                  1. Data Preprocessing
                </h3>
                <p>
                  The Jena Climate dataset contains {info.total_raw_rows.toLocaleString()} observations
                  recorded every 10 minutes from 2009 to 2016 at the Max Planck Institute
                  for Biogeochemistry. It includes 14 weather features: air temperature,
                  atmospheric pressure, humidity, wind speed and direction, among others.
                </p>
                <p className="mt-2">
                  For this forecasting task we focused exclusively on the temperature
                  column (<code className="text-accent-cool font-mono text-xs">T (degC)</code>).
                  The data was subsampled by a factor of {info.subsample_rate} (every{" "}
                  {info.subsample_rate * 10} minutes → hourly), yielding{" "}
                  {info.hourly_rows.toLocaleString()} hourly observations. Temperature
                  values were Min-Max normalized to [0, 1] using the training set
                  statistics (min: {info.temp_min_degc.toFixed(1)}°C, max:{" "}
                  {info.temp_max_degc.toFixed(1)}°C).
                </p>
              </div>

              {/* 2. Sequence Creation */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-accent-warm" />
                  2. Sequence Creation
                </h3>
                <p>
                  Input sequences were created using a sliding window of{" "}
                  {info.sequence_length} hourly observations (
                  {(info.sequence_length / 24).toFixed(0)} days). Each window
                  serves as the input <code className="text-accent-cool font-mono text-xs">X</code>,
                  and the single temperature value immediately following the window
                  is the target <code className="text-accent-cool font-mono text-xs">y</code>.
                  This produces {(info.train_samples + info.test_samples).toLocaleString()} total
                  sequences.
                </p>
              </div>

              {/* 3. Train/Test Split */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-accent-green" />
                  3. Train/Test Split
                </h3>
                <p>
                  The data was split chronologically — the first 80% ({info.train_samples.toLocaleString()} sequences)
                  for training and the remaining 20% ({info.test_samples.toLocaleString()} sequences)
                  for testing. Chronological splitting prevents data leakage, since
                  shuffling would let future observations inform past predictions.
                </p>
              </div>

              {/* 4. Model Architecture */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Brain size={16} className="text-accent-cool" />
                  4. Model Architecture
                </h3>
                <p>
                  <strong className="text-white/80">Baseline RNN:</strong> A single-layer
                  vanilla RNN with {baseline.config.hidden_size} hidden units, no dropout,
                  and a linear output head. Total parameters: {baseline.param_count.toLocaleString()}.
                  Vanilla RNNs are prone to vanishing gradients on long sequences but
                  serve as a useful performance floor.
                </p>
                <p className="mt-2">
                  <strong className="text-white/80">Improved GRU:</strong> A 2-layer
                  Gated Recurrent Unit with {improved.config.hidden_size} hidden units,
                  20% dropout between layers, and a linear output head. Total
                  parameters: {improved.param_count.toLocaleString()}. The GRU&apos;s reset
                  and update gates help it selectively retain relevant information
                  across long time horizons — critical for multi-day weather patterns.
                </p>
              </div>

              {/* 5. Training */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-accent-warm" />
                  5. Training Procedure
                </h3>
                <p>
                  Both models were trained with the Adam optimizer and MSE loss.
                  Gradient clipping (max norm 1.0) was applied to prevent exploding
                  gradients — a known issue with recurrent architectures. The GRU
                  model used a ReduceLROnPlateau scheduler (factor 0.5, patience 5)
                  to adaptively lower the learning rate when validation loss plateaued.
                </p>
                <p className="mt-2">
                  The baseline trained for {baseline.config.epochs} epochs at lr={baseline.config.learning_rate};
                  the GRU trained for {improved.config.epochs} epochs at lr={improved.config.learning_rate}.
                  Training was conducted on CPU via PyTorch.
                </p>
              </div>

              {/* 6. Results */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <TrendingDown size={16} className="text-accent-green" />
                  6. Results &amp; Observations
                </h3>
                <p>
                  The GRU achieves an RMSE of{" "}
                  <span className="text-accent-green font-mono">
                    {improved.rmse.toFixed(4)}°C
                  </span>{" "}
                  compared to the baseline RNN&apos;s{" "}
                  <span className="text-accent-warm font-mono">
                    {baseline.rmse.toFixed(4)}°C
                  </span>
                  , representing a{" "}
                  {(
                    ((baseline.rmse - improved.rmse) / baseline.rmse) *
                    100
                  ).toFixed(1)}
                  % improvement. Key observations:
                </p>
                <ul className="mt-2 ml-4 space-y-1 list-disc list-outside marker:text-accent-muted/50">
                  <li>
                    The GRU converges to a lower loss floor and generalizes better
                    to the test set, confirming the gating mechanism&apos;s advantage
                    for multi-day temporal dependencies.
                  </li>
                  <li>
                    Residual errors are approximately normally distributed around
                    zero, indicating the model is well-calibrated without systematic bias.
                  </li>
                  <li>
                    The largest prediction errors occur during rapid temperature
                    transitions (weather fronts), where even the GRU lags the
                    ground truth by several hours.
                  </li>
                  <li>
                    Dropout regularization (0.2) in the GRU helped narrow the gap
                    between training and test loss, reducing overfitting.
                  </li>
                </ul>
              </div>

              {/* 7. Future Work */}
              <div>
                <h3 className="font-display text-lg text-white/90 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-accent-muted" />
                  7. Potential Improvements
                </h3>
                <ul className="ml-4 space-y-1 list-disc list-outside marker:text-accent-muted/50">
                  <li>
                    Multivariate input — include pressure, humidity, and wind
                    features alongside temperature for richer context.
                  </li>
                  <li>
                    LSTM or Transformer architectures for longer-range dependencies.
                  </li>
                  <li>
                    Multi-step forecasting (predict next 24h instead of next 1h).
                  </li>
                  <li>
                    Bayesian approaches or ensemble methods for uncertainty
                    quantification in the predictions.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </Section>

        {/* ── Footer ─────────────────────────────────────────────── */}
        <footer className="animate-fade-up delay-600 text-center py-8 border-t border-surface-3/40">
          <p className="text-xs text-accent-muted/60 font-light">
            Jena Climate RNN — Grand Canyon University · PyTorch + Next.js + Vercel
          </p>
          <p className="text-xs text-accent-muted/40 font-light mt-1">
            Dataset: Max Planck Institute for Biogeochemistry, Jena, Germany
          </p>
        </footer>
      </div>
    </div>
  );
}
