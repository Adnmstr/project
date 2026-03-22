"""
=============================================================================
Jena Climate Temperature Forecasting — PyTorch RNN Backend
=============================================================================
This script implements the complete backend pipeline for temperature
forecasting using the Jena Climate 2009-2016 dataset.

Pipeline Steps:
  1. Data Loading & Preprocessing (pandas, Min-Max normalization)
  2. Sequence Creation (sliding window of 720 observations = 5 days hourly)
  3. Train/Test Split (chronological, last 20% = test)
  4. RNN Model Definition (vanilla RNN → improved GRU)
  5. Training with loss tracking
  6. Evaluation (RMSE on test set)
  7. Export results as JSON for the React frontend

Author: Brogan — GCU Capstone / AIT-204
=============================================================================
"""

import pandas as pd
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
import json
import time
import os
import gc

# ─── Reproducibility ─────────────────────────────────────────────────────────
torch.manual_seed(42)
np.random.seed(42)

# ─── Configuration ────────────────────────────────────────────────────────────
# We subsample every 6 rows (10-min intervals → hourly) to reduce data size
# while retaining long-range temporal patterns. 720 hourly samples = 30 days.
# We also train two models: a baseline vanilla RNN and an improved GRU variant.

SUBSAMPLE_RATE = 6          # Every 6th row → hourly data
SEQUENCE_LENGTH = 120       # 120 hours = 5 days (720 raw 10-min observations / 6)
BATCH_SIZE = 128
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Hyperparameters for both models
CONFIGS = {
    "baseline_rnn": {
        "model_type": "RNN",
        "hidden_size": 32,
        "num_layers": 1,
        "learning_rate": 0.001,
        "epochs": 20,
        "dropout": 0.0,
    },
    "improved_gru": {
        "model_type": "GRU",
        "hidden_size": 64,
        "num_layers": 2,
        "learning_rate": 0.0005,
        "epochs": 30,
        "dropout": 0.2,
    },
}

print(f"Device: {DEVICE}")
print("=" * 60)

# =============================================================================
# STEP 1: Data Loading & Preprocessing
# =============================================================================
print("\n[1/7] Loading Jena Climate dataset...")
df = pd.read_csv("jena_climate_2009_2016.csv")
print(f"  Raw shape: {df.shape} ({df.shape[0]} rows × {df.shape[1]} cols)")

# Subsample to hourly
df = df.iloc[::SUBSAMPLE_RATE].reset_index(drop=True)
print(f"  After hourly subsample: {df.shape[0]} rows")

# Extract date strings and temperature column
dates = df["Date Time"].values
temperature = df["T (degC)"].values.astype(np.float32)

# Free the large dataframe
del df
gc.collect()

# Save overview series for the frontend before any memory cleanup
OVERVIEW_SUBSAMPLE = 48  # ~2-day resolution from hourly, keeps JSON small
overview_dates = dates[::OVERVIEW_SUBSAMPLE].tolist()
overview_temps = [round(float(v), 1) for v in temperature[::OVERVIEW_SUBSAMPLE]]

print(f"  Temperature range: {temperature.min():.2f}°C to {temperature.max():.2f}°C")
print(f"  Date range: {dates[0]} → {dates[-1]}")

# Min-Max Normalization to [0, 1]
# This helps the neural network converge faster and avoid gradient issues.
temp_min = temperature.min()
temp_max = temperature.max()
temp_mean = float(temperature.mean())
hourly_row_count = len(temperature)
temp_normalized = (temperature - temp_min) / (temp_max - temp_min)
print(f"  Normalized range: [{temp_normalized.min():.4f}, {temp_normalized.max():.4f}]")

# Free raw temperature array
del temperature
gc.collect()


# =============================================================================
# STEP 2: Sequence Creation (Sliding Window)
# =============================================================================
print(f"\n[2/7] Creating sequences (window={SEQUENCE_LENGTH})...")

def create_sequences(data, seq_len):
    """
    Create input/target pairs using a sliding window approach.
    Each input is `seq_len` consecutive observations; the target
    is the single observation immediately following the window.
    """
    xs, ys = [], []
    for i in range(len(data) - seq_len):
        xs.append(data[i : i + seq_len])
        ys.append(data[i + seq_len])
    return np.array(xs), np.array(ys)

X, y = create_sequences(temp_normalized, SEQUENCE_LENGTH)
# Reshape X to (samples, seq_len, 1) — single feature (temperature)
X = X.reshape(-1, SEQUENCE_LENGTH, 1)
print(f"  X shape: {X.shape}, y shape: {y.shape}")

# Free memory
del temp_normalized
gc.collect()


# =============================================================================
# STEP 3: Train/Test Split (Chronological)
# =============================================================================
print("\n[3/7] Splitting into train/test (80/20 chronological)...")
split_idx = int(len(X) * 0.8)
X_train, X_test = X[:split_idx], X[split_idx:]
y_train, y_test = y[:split_idx], y[split_idx:]

# Corresponding date indices for plotting (offset by SEQUENCE_LENGTH)
# len(X) = total_hourly_rows - SEQUENCE_LENGTH, so total = len(X) + SEQUENCE_LENGTH
date_indices = np.arange(SEQUENCE_LENGTH, SEQUENCE_LENGTH + len(X))
test_dates = dates[date_indices[split_idx:]]

print(f"  Train: {X_train.shape[0]} samples")
print(f"  Test:  {X_test.shape[0]} samples")
train_count = X_train.shape[0]
test_count = X_test.shape[0]

# Convert to PyTorch tensors and create DataLoaders
train_dataset = TensorDataset(
    torch.tensor(X_train, dtype=torch.float32),
    torch.tensor(y_train, dtype=torch.float32),
)
test_dataset = TensorDataset(
    torch.tensor(X_test, dtype=torch.float32),
    torch.tensor(y_test, dtype=torch.float32),
)

# Free numpy arrays
del X, X_train, X_test, y, y_train, y_test
gc.collect()

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)


# =============================================================================
# STEP 4: Model Definition
# =============================================================================
print("\n[4/7] Defining RNN models...")

class TemperatureRNN(nn.Module):
    """
    Flexible recurrent model for temperature forecasting.
    Supports both vanilla RNN and GRU cell types.
    
    Architecture:
        Input → Recurrent Layer(s) → Dropout → Linear → Output (scalar)
    
    The model takes sequences of shape (batch, seq_len, 1) and outputs
    a single predicted temperature value per sequence.
    """

    def __init__(self, input_size=1, hidden_size=64, num_layers=1,
                 model_type="RNN", dropout=0.0):
        super().__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.model_type = model_type

        # Select recurrent cell type
        rnn_cls = nn.GRU if model_type == "GRU" else nn.RNN
        self.rnn = rnn_cls(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        self.dropout = nn.Dropout(dropout)
        # Fully connected output layer maps hidden state → single scalar
        self.fc = nn.Linear(hidden_size, 1)

    def forward(self, x):
        # x shape: (batch, seq_len, input_size)
        out, _ = self.rnn(x)
        # Take the output from the LAST time step only
        out = out[:, -1, :]           # (batch, hidden_size)
        out = self.dropout(out)
        out = self.fc(out)            # (batch, 1)
        return out.squeeze(-1)        # (batch,)


# =============================================================================
# STEP 5 & 6: Training & Evaluation Functions
# =============================================================================

def train_model(model, train_loader, test_loader, config, temp_min, temp_max):
    """
    Train the model and collect per-epoch metrics.
    Returns loss history, test RMSE, and predictions.
    """
    criterion = nn.MSELoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=config["learning_rate"])
    # Learning rate scheduler for the improved model
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode="min", factor=0.5, patience=5
    )

    train_losses = []
    test_losses = []
    epoch_times = []

    print(f"\n  Training {config['model_type']} "
          f"(hidden={config['hidden_size']}, layers={config['num_layers']}, "
          f"lr={config['learning_rate']}, epochs={config['epochs']})...")

    for epoch in range(config["epochs"]):
        t0 = time.time()
        model.train()
        running_loss = 0.0
        n_batches = 0

        for xb, yb in train_loader:
            xb, yb = xb.to(DEVICE), yb.to(DEVICE)
            optimizer.zero_grad()
            preds = model(xb)
            loss = criterion(preds, yb)
            loss.backward()
            # Gradient clipping to prevent exploding gradients in RNNs
            nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            running_loss += loss.item()
            n_batches += 1

        avg_train_loss = running_loss / n_batches

        # Evaluate on test set
        model.eval()
        test_loss = 0.0
        n_test = 0
        with torch.no_grad():
            for xb, yb in test_loader:
                xb, yb = xb.to(DEVICE), yb.to(DEVICE)
                preds = model(xb)
                test_loss += criterion(preds, yb).item()
                n_test += 1
        avg_test_loss = test_loss / n_test

        scheduler.step(avg_test_loss)

        elapsed = time.time() - t0
        train_losses.append(avg_train_loss)
        test_losses.append(avg_test_loss)
        epoch_times.append(elapsed)

        if (epoch + 1) % 5 == 0 or epoch == 0:
            print(f"    Epoch {epoch+1:3d}/{config['epochs']}  "
                  f"Train Loss: {avg_train_loss:.6f}  "
                  f"Test Loss: {avg_test_loss:.6f}  "
                  f"({elapsed:.1f}s)")

    # ── Final evaluation: gather predictions ──────────────────────────────
    model.eval()
    all_preds = []
    all_actuals = []
    with torch.no_grad():
        for xb, yb in test_loader:
            xb = xb.to(DEVICE)
            preds = model(xb)
            all_preds.append(preds.cpu().numpy())
            all_actuals.append(yb.numpy())

    all_preds = np.concatenate(all_preds)
    all_actuals = np.concatenate(all_actuals)

    # Denormalize back to °C
    preds_degc = all_preds * (temp_max - temp_min) + temp_min
    actuals_degc = all_actuals * (temp_max - temp_min) + temp_min

    # RMSE in actual degrees Celsius
    rmse = np.sqrt(np.mean((preds_degc - actuals_degc) ** 2))
    mae = np.mean(np.abs(preds_degc - actuals_degc))

    print(f"\n  ✓ {config['model_type']} Results:")
    print(f"    RMSE: {rmse:.4f} °C")
    print(f"    MAE:  {mae:.4f} °C")

    return {
        "train_losses": train_losses,
        "test_losses": test_losses,
        "predictions": preds_degc.tolist(),
        "actuals": actuals_degc.tolist(),
        "rmse": float(rmse),
        "mae": float(mae),
        "epoch_times": epoch_times,
    }


# =============================================================================
# STEP 5-6: Train Both Models
# =============================================================================
results = {}

for name, config in CONFIGS.items():
    print(f"\n{'='*60}")
    print(f"  Model: {name}")
    print(f"{'='*60}")

    model = TemperatureRNN(
        input_size=1,
        hidden_size=config["hidden_size"],
        num_layers=config["num_layers"],
        model_type=config["model_type"],
        dropout=config["dropout"],
    ).to(DEVICE)

    param_count = sum(p.numel() for p in model.parameters())
    print(f"  Parameters: {param_count:,}")

    res = train_model(model, train_loader, test_loader, config, temp_min, temp_max)
    res["config"] = config
    res["param_count"] = param_count
    results[name] = res

# =============================================================================
# STEP 7: Export Everything as JSON for the Frontend
# =============================================================================
print("\n[7/7] Exporting results to JSON...")

# Downsample predictions for frontend (every 12th point for chart performance)
CHART_SUBSAMPLE = 12

# Build a date list for the test period
test_date_list = test_dates.tolist()

export_data = {
    "dataset_info": {
        "total_raw_rows": 420551,
        "hourly_rows": hourly_row_count,
        "features": 14,
        "date_range": f"{dates[0]} — {dates[-1]}",
        "temp_min_degc": float(temp_min),
        "temp_max_degc": float(temp_max),
        "temp_mean_degc": temp_mean,
        "sequence_length": SEQUENCE_LENGTH,
        "train_samples": train_count,
        "test_samples": test_count,
        "subsample_rate": SUBSAMPLE_RATE,
    },
    "models": {},
}

for name, res in results.items():
    # Subsample for charts and round to 2 decimal places for smaller JSON
    preds_sub = [round(v, 2) for v in res["predictions"][::CHART_SUBSAMPLE]]
    actuals_sub = [round(v, 2) for v in res["actuals"][::CHART_SUBSAMPLE]]
    dates_sub = test_date_list[::CHART_SUBSAMPLE]

    export_data["models"][name] = {
        "config": res["config"],
        "param_count": res["param_count"],
        "rmse": res["rmse"],
        "mae": res["mae"],
        "train_losses": res["train_losses"],
        "test_losses": res["test_losses"],
        "predictions": preds_sub,
        "actuals": actuals_sub,
        "dates": dates_sub,
        "total_train_time": sum(res["epoch_times"]),
    }

# Also export the full temperature time series for the overview chart
export_data["full_temperature"] = {
    "dates": overview_dates,
    "values": overview_temps,
}

with open("results.json", "w") as f:
    json.dump(export_data, f)

fsize = os.path.getsize("results.json") / 1024
print(f"  Saved results.json ({fsize:.0f} KB)")
print(f"\n{'='*60}")
print("  DONE — All models trained and results exported.")
print(f"{'='*60}")
