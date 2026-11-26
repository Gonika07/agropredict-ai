# AgroPredict AI — Smart Agriculture Through Machine Learning

**AgroPredict AI** is an end-to-end, full-stack machine learning web application for Indian crop yield prediction, exploratory agricultural analytics, regression model benchmarking, feature explainability, and SQLite-backed prediction reporting. Built as a **B.Tech CSE (AI & Data Science) — Fundamentals of Machine Learning (FML)** academic project.

> **Disclaimer:** AgroPredict AI is an academic machine learning prototype. Predictions are estimates based on historical training data and should not be treated as guaranteed agricultural outcomes.

---

## 1. Project Introduction & Problem Statement

India's agricultural productivity exhibits wide spatial and temporal variability across states, cropping seasons (*Kharif*, *Rabi*, *Whole Year*, *Autumn*, *Summer*, *Winter*), monsoon rainfall levels, and agronomic input intensities. Relying on static historical state averages fails to capture non-linear interactions between crop biology, climate variability, and input dosage.

**AgroPredict AI** solves this by delivering a complete supervised regression lifecycle—from raw data inspection and leakage prevention to chronological validation, serialized Scikit-learn inference pipelines, interactive visualizations, and persistent report auditing.

## 2. Objectives

1. Ingest and inspect an Indian crop yield dataset (`v8shanth/india-crop-yield-prediction`, 21,750 records across 31 states/UTs and 62 crops from 2000–2026).
2. Clean records, inspect IQR outliers, and enforce **strict anti-leakage controls** by excluding `Production` from model predictors.
3. Engineer domain-specific intensity and scale features (`Fertilizer_per_Area`, `Pesticide_per_Area`, `Log_Area`, `Rainfall_x_FertIntensity`, `Years_Since_Start`) inside a reusable Scikit-learn `Pipeline`.
4. Train, evaluate, and compare three regression models (**Linear Regression**, **Decision Tree Regressor**, **Random Forest Regressor**) using chronological year-based validation (`2000–2021` train, `2022–2026` test).
5. Dynamically select the best-performing model and serve predictions (`Yield` and `Estimated Production = Predicted Yield × Area`) via a FastAPI REST backend and React + Recharts SaaS dashboard.
6. Persist every generated prediction in SQLite with search, filtering, sorting, deletion, and CSV export.

---

## 3. Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Recharts, Lucide React |
| **Backend** | Python 3.13, FastAPI, Uvicorn, Pydantic v2 |
| **Machine Learning** | Scikit-learn, Pandas, NumPy, Matplotlib, Seaborn, Joblib |
| **Database** | SQLite (`data/agropredict.db`), SQLAlchemy ORM |

---

## 4. System Architecture

```text
┌─────────────────────────────┐         REST API (/api/*)        ┌──────────────────────────────┐
│   React + Vite + Tailwind   │ ◄──────────────────────────────► │   FastAPI + Uvicorn Server   │
│  6 Pages + Recharts + Forms │         JSON / CSV Streams       │   Pydantic Validation + CORS │
└─────────────────────────────┘                                  └──────────────┬───────────────┘
                                                                                │
                                                 ┌──────────────────────────────┴──────────────────────────────┐
                                                 ▼                                                             ▼
                                  ┌─────────────────────────────┐                               ┌──────────────────────────────┐
                                  │   Scikit-learn ML Pipeline  │                               │   SQLite + SQLAlchemy ORM    │
                                  │  - AgriculturalFeatureEng.  │                               │   prediction_history table   │
                                  │  - ColumnTransformer (OHE)  │                               └──────────────────────────────┘
                                  │  - Joblib Serialized Models │
                                  └─────────────────────────────┘
```

### Folder Structure

```text
├── backend/
│   ├── app/
│   │   ├── config.py             # Paths, constants, leakage rules
│   │   ├── database.py           # SQLAlchemy SQLite engine & session
│   │   ├── db_models.py          # PredictionHistory ORM model
│   │   ├── schemas.py            # Pydantic request/response schemas
│   │   ├── main.py               # FastAPI app & router registration
│   │   ├── routes/               # health, dashboard, predict, models, history, dataset
│   │   └── services/             # Analytics aggregations & SQLite CRUD
│   ├── ml/
│   │   ├── preprocessing.py      # Inspection, cleaning, leakage guard, feature engineering
│   │   ├── eda.py                # Statistical summary + Matplotlib/Seaborn plots
│   │   ├── train.py              # Chronological split & training of 3 regressors
│   │   ├── evaluate.py           # MAE, MSE, RMSE, R², residuals, dynamic best-model selector
│   │   ├── predict.py            # Joblib inference pipeline & production calculation
│   │   └── feature_importance.py # Random Forest Gini & validation permutation importance
│   ├── tests/verify_api.py       # End-to-end API, ML, and SQLite verification suite
│   └── run_training.py           # Reproducible CLI training entrypoint
├── data/
│   ├── raw/                      # train.parquet, test.parquet, or user-uploaded CSV
│   ├── processed/                # cleaned_crop_yield.csv, eda_summary.json, plots/*.png
│   └── agropredict.db            # SQLite database
├── models/                       # Saved .joblib pipelines + model_metadata.json
├── frontend/                     # React + Vite + Tailwind CSS + Recharts application
└── docs/
    └── FML_Project_Presentation_Guide.md
```

---

## 5. Dataset Description & Preprocessing Methodology

- **Source:** Hugging Face [`v8shanth/india-crop-yield-prediction`](https://huggingface.co/datasets/v8shanth/india-crop-yield-prediction) (`data/raw/train.parquet` + `data/raw/test.parquet`).
- **Records:** 21,750 total observations across 31 Indian states/UTs, 62 crops, 6 seasons, and years 2000–2026 (0 missing values, 0 exact duplicates).
- **Available Features:** `State`, `Crop`, `Season`, `Year`, `Area`, `Annual_Rainfall`, `Fertilizer`, `Pesticide`.
- **Target Variable:** `Yield` (tonnes per hectare; note: in official Indian DES statistics, `Coconut` is reported in **nuts/hectare**, averaging ~8,903 vs. 5.26 t/ha for other crops).
- **Target Leakage Prevention:** `Production` is strictly excluded from model predictors because `Yield ≈ Production / Area`.
- **Optional Features Not Present in Current Dataset:** `Temperature`, `Soil_pH`, `Nitrogen`, `Phosphorus`, `Potassium` are not present in the raw dataset. AgroPredict AI does not fabricate synthetic observations for these columns; instead, it excludes them from the active model schema and automatically activates them only if a user uploads an enriched CSV containing those columns.
- **Feature Engineering (`AgriculturalFeatureEngineer`):**
  - `Log_Area = log1p(Area)`
  - `Fertilizer_per_Area = Fertilizer / Area` and `Log_Fertilizer = log1p(Fertilizer)`
  - `Pesticide_per_Area = Pesticide / Area` and `Log_Pesticide = log1p(Pesticide)`
  - `Rainfall_x_FertIntensity = Annual_Rainfall * Fertilizer_per_Area`
  - `Years_Since_Start = Year - min_year`
- **Encoding & Scaling:** `OneHotEncoder(handle_unknown="ignore")` for categorical columns (`State`, `Crop`, `Season`) and `SimpleImputer(median)` + `StandardScaler` (for Linear Regression) inside a unified `ColumnTransformer`.

---

## 6. Machine Learning Algorithms & Evaluation Metrics

### Chronological Validation Split
- **Training Set:** Years `2000–2021` (16,920 samples, 77.79%)
- **Validation Holdout:** Years `2022–2026` (4,830 samples, 22.21%)

### Mathematical Formulation of Evaluation Metrics

Let $y_i$ denote the actual yield, $\hat{y}_i$ the predicted yield, $\bar{y}$ the mean actual yield, and $n$ the number of validation samples:

1. **Mean Absolute Error (MAE):**
   $$\text{MAE} = \frac{1}{n} \sum_{i=1}^{n} |y_i - \hat{y}_i|$$
2. **Mean Squared Error (MSE):**
   $$\text{MSE} = \frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2$$
3. **Root Mean Squared Error (RMSE):**
   $$\text{RMSE} = \sqrt{\frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2}$$
4. **Coefficient of Determination ($R^2$ Score):**
   $$R^2 = 1 - \frac{\sum_{i=1}^{n} (y_i - \hat{y}_i)^2}{\sum_{i=1}^{n} (y_i - \bar{y})^2}$$

### Observed Validation Results (`2022–2026` Holdout)

| Algorithm | Overall MAE | Overall MSE | Overall RMSE | Overall $R^2$ | Non-Coconut $R^2$ |
|-----------|------------:|------------:|-------------:|--------------:|------------------:|
| **Linear Regression** | 72.4683 | 192,376.83 | 438.6078 | 0.8046 | -12.8583 |
| **Decision Tree Regressor** *(Selected Best Overall)* | **11.8915** | **21,050.46** | **145.0878** | **0.9786** | **0.8878** |
| **Random Forest Regressor** | 13.5105 | 31,643.35 | 177.8858 | 0.9679 | 0.8426 |

---

## 7. Installation & Running Instructions

### Prerequisites
- Python 3.10+ (tested on Python 3.13.9)
- Node.js 18+ and npm (tested on Node v24.21.0)

### Step 1: Dataset Placement
The Hugging Face parquet files are stored in `data/raw/train.parquet` and `data/raw/test.parquet`. To use a custom dataset instead, place a CSV in `data/raw/uploaded_dataset.csv` or upload it directly via the **Dataset CSV** modal in the web interface.

### Step 2: Backend Setup & Model Training
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r backend/requirements.txt

# Run reproducible EDA, training, evaluation, and Joblib serialization
.\.venv\Scripts\python.exe backend/run_training.py
```

### Step 3: Run the FastAPI Backend
```powershell
.\.venv\Scripts\uvicorn.exe backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive Swagger API docs are available at `http://127.0.0.1:8000/docs`.

### Step 4: Run the React Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 8. REST API Documentation

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health & model readiness check |
| `GET` | `/api/dashboard/stats` | Dataset KPIs, year range, and active best model |
| `GET` | `/api/dashboard/analytics` | Filtered chart aggregations (`state`, `crop`, `season`, `year`) |
| `GET` | `/api/dashboard/export` | Download filtered dataset slice as CSV |
| `POST` | `/api/predict` | Run trained pipeline inference & persist record to SQLite |
| `GET` | `/api/models/performance` | Metrics, split metadata, scatter & residual diagnostics |
| `GET` | `/api/models/feature-importance` | Random Forest Gini & permutation feature importances |
| `POST` | `/api/models/train` | Retrain all 3 models and refresh serialized artifacts |
| `POST` | `/api/dataset/upload` | Upload custom CSV to `data/raw/` and optionally retrain |
| `GET` | `/api/history` | Query SQLite prediction history (`q`, filters, sorting) |
| `DELETE` | `/api/history/{id}` | Delete a prediction record by ID |
| `GET` | `/api/history/export` | Export prediction history as CSV |

---

## 9. Project Limitations & Future Scope

### Limitations
- The active public dataset lacks granular **soil macronutrients (N, P, K, pH)** and **temperature/humidity** measurements; consequently, yield predictions reflect regional, seasonal, rainfall, and input-volume patterns rather than field-level soil chemistry.
- `Coconut` yields in Indian agricultural statistics are recorded in **nuts per hectare** rather than tonnes per hectare, which inflates global MSE/RMSE relative to cereal and pulse crops.
- Years `2021–2026` in the source dataset represent trend-extrapolated figures from 2000–2020 official statistics.

### Future Scope
- Integrate district-level soil health card data (N, P, K, pH, organic carbon) and IMD daily weather APIs.
- Add Gradient Boosting (`XGBoost` / `LightGBM`) and quantile prediction intervals for uncertainty estimation.
- Support geospatial Choropleth maps of India for district-level yield anomaly monitoring.
