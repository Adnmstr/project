/**
 * Type definitions for the PyTorch backend's exported results.json
 *
 * The backend (train_rnn.py) trains two models — a baseline vanilla RNN
 * and an improved GRU — then serializes all metrics, predictions, and
 * dataset metadata into a single JSON file consumed by this frontend.
 */

/** Top-level shape of results.json */
export interface ResultsData {
  dataset_info: DatasetInfo;
  models: Record<string, ModelResult>;
  full_temperature: TimeSeries;
}

/** Metadata about the Jena Climate dataset and preprocessing choices */
export interface DatasetInfo {
  total_raw_rows: number;      // 420,551 raw 10-min interval rows
  hourly_rows: number;         // After subsampling every 6th row
  features: number;            // 14 weather features in the original CSV
  date_range: string;          // Human-readable date span
  temp_min_degc: number;       // Min temperature in °C (used for normalization)
  temp_max_degc: number;       // Max temperature in °C
  temp_mean_degc: number;      // Mean temperature across the dataset
  sequence_length: number;     // Sliding window size (e.g. 72 hours = 3 days)
  train_samples: number;       // Number of training sequences
  test_samples: number;        // Number of test sequences
  subsample_rate: number;      // Raw rows skipped (6 = hourly)
}

/** Hyperparameter configuration for a single model */
export interface ModelConfig {
  model_type: "RNN" | "GRU";
  hidden_size: number;
  num_layers: number;
  learning_rate: number;
  epochs: number;
  dropout: number;
}

/** All outputs for a single trained model */
export interface ModelResult {
  config: ModelConfig;
  param_count: number;          // Total trainable parameters
  rmse: number;                 // Root Mean Square Error on test set (°C)
  mae: number;                  // Mean Absolute Error on test set (°C)
  train_losses: number[];       // Per-epoch training loss (MSE, normalized)
  test_losses: number[];        // Per-epoch validation/test loss
  predictions: number[];        // Model predictions in °C (subsampled)
  actuals: number[];            // Ground truth in °C (subsampled)
  dates: string[];              // Date strings for the test period
  total_train_time: number;     // Total training wall-clock time in seconds
}

/** A simple date→value time series for the overview chart */
export interface TimeSeries {
  dates: string[];
  values: number[];
}
