# Jena Climate RNN — Temperature Forecasting

A full-stack application that uses **PyTorch** recurrent neural networks to forecast hourly temperature from the Max Planck Institute's Jena Climate dataset (2009–2016). The project features a **Python/PyTorch backend** for model training and a **Next.js/TypeScript frontend** dashboard deployed on **Vercel**.

---

## Architecture

```
├── backend/                    # PyTorch training pipeline
│   ├── train_rnn.py            # Data preprocessing, model training, evaluation
│   └── requirements.txt        # Python dependencies (torch, pandas, numpy)
│
├── frontend/                   # Next.js TypeScript dashboard
│   ├── public/
│   │   └── results.json        # Training output consumed by the frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx      # Root layout with metadata
│   │   │   ├── page.tsx        # Server component — loads results.json
│   │   │   └── globals.css     # Tailwind + custom styles
│   │   ├── components/
│   │   │   ├── DashboardClient.tsx   # Main dashboard assembly
│   │   │   ├── OverviewChart.tsx     # Full temperature time series
│   │   │   ├── LossChart.tsx         # Training/test loss over epochs
│   │   │   ├── PredictionChart.tsx   # Actual vs predicted (with brush)
│   │   │   ├── ModelComparison.tsx   # Side-by-side metrics table
│   │   │   ├── ErrorDistChart.tsx    # Residual distribution histogram
│   │   │   ├── StatCard.tsx          # Key metric cards
│   │   │   └── Section.tsx           # Layout wrapper
│   │   └── lib/
│   │       └── types.ts        # TypeScript interfaces for results.json
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   └── next.config.js
│
├── vercel.json                 # Vercel deployment configuration
└── README.md
```

**Data flow:** `train_rnn.py` → `results.json` → Next.js frontend → Vercel

---

## Quick Start

### Prerequisites

- Python 3.10+ with pip
- Node.js 18+ with npm
- The Jena Climate dataset CSV (`jena_climate_2009_2016.csv`)

### 1. Train the Models (Backend)

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Place the Jena Climate CSV in this directory
# (unzip jena_climate_2009_2016_csv.zip here)

# Run training — outputs results.json
python train_rnn.py

# Copy results to the frontend
cp results.json ../frontend/public/results.json
```

The script trains two models sequentially:
1. **Baseline RNN** — single-layer vanilla RNN (32 hidden units, 20 epochs)
2. **Improved GRU** — 2-layer GRU with dropout (64 hidden units, 30 epochs)

Training prints per-epoch loss and final RMSE/MAE metrics.

### 2. Run the Frontend (Local)

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 3. Deploy to Vercel

```bash
# From the project root
npx vercel --prod
```

Or connect the GitHub repo to Vercel — it will auto-detect the Next.js project via `vercel.json` and deploy.

**Important:** Make sure `frontend/public/results.json` is committed to the repo before deploying. This file contains all training results and is loaded at build time.

---

## Dataset

The **Jena Climate dataset** was recorded at the Max Planck Institute for Biogeochemistry in Jena, Germany. It contains 420,551 observations (one every 10 minutes) spanning January 2009 through January 2017.

**14 features:** air temperature (°C), atmospheric pressure (mbar), relative humidity (%), dew point, vapor pressure, air density, wind speed/direction, and more.

For this project, only temperature is used as input (univariate forecasting).

---

## Model Details

| | Baseline RNN | Improved GRU |
|---|---|---|
| Cell Type | Vanilla RNN (`nn.RNN`) | GRU (`nn.GRU`) |
| Hidden Size | 32 | 64 |
| Layers | 1 | 2 |
| Dropout | 0.0 | 0.2 |
| Learning Rate | 0.001 | 0.0005 |
| Epochs | 20 | 30 |
| Optimizer | Adam | Adam + ReduceLROnPlateau |
| Gradient Clipping | max_norm=1.0 | max_norm=1.0 |

**Sequence length:** 72 hourly observations (3 days) → predict next hour.

**Loss function:** MSE (Mean Squared Error) on normalized [0,1] data.

**Evaluation:** RMSE and MAE computed on denormalized °C values.

---

## Key Design Decisions

1. **Hourly subsampling** — Reduces 420K rows to ~70K while preserving daily temperature cycles.
2. **Chronological split** — No shuffling; the test set is the most recent 20% of data, preventing data leakage from future observations.
3. **Min-Max normalization** — Scales temperature to [0, 1] for stable gradient flow. Statistics computed on training set only.
4. **Gradient clipping** — Prevents exploding gradients, a known issue with vanilla RNNs on long sequences.
5. **GRU over LSTM** — Slightly fewer parameters than LSTM with comparable performance; faster to train.
6. **Static JSON export** — Decouples training (Python/PyTorch) from visualization (Next.js). Enables Vercel's static generation — zero runtime Python needed.

---

## Tech Stack

**Backend:** Python 3.12, PyTorch 2.x, pandas, NumPy

**Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide icons

**Deployment:** Vercel (static generation)

---

## License

Dataset: Max Planck Institute for Biogeochemistry (public domain for research use).

Code: MIT License.
