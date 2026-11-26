# Fundamentals of Machine Learning (FML) — Project Presentation Guide
## AgroPredict AI: Indian Crop Yield Prediction Pipeline

This guide summarizes the machine learning methodology implemented in **AgroPredict AI** for B.Tech CSE (AI & Data Science) viva and academic presentation.

---

## 1. Problem Framing
- **Task Type:** Supervised Tabular Regression
- **Target Variable ($y$):** `Yield` (crop output per unit area: tonnes/hectare; nuts/hectare for Coconut)
- **Derived Business Metric:** $\text{Estimated Total Production} = \hat{y} \times \text{Cultivated Area}$

## 2. Exploratory Data Analysis & Data Hygiene (`backend/ml/preprocessing.py`, `backend/ml/eda.py`)
1. **Schema & Integrity Check:** Inspected 21,750 rows across 10 raw columns (`Year`, `State`, `Crop`, `Season`, `Area`, `Production`, `Annual_Rainfall`, `Fertilizer`, `Pesticide`, `Yield`). Verified 0 missing values and 0 exact duplicate records.
2. **Target Leakage Prevention:** Verified empirically that `Production / Area` matches `Yield` (median difference `0.014`). Therefore, `Production` is **strictly excluded** from all feature matrices during training and inference.
3. **Outlier & Unit-Scale Inspection:** IQR analysis identified `Coconut` (`mean ≈ 8,903`, reported in nuts/ha) as a structural unit-scale difference compared to all other 61 crops (`mean = 5.26` t/ha). Rather than silently discarding valid agricultural records, we retain all crops and report both **overall** and **non-Coconut** validation metrics transparently.
4. **Static EDA Artifacts:** Matplotlib and Seaborn scripts generate diagnostic figures in `data/processed/plots/` (`top_crops_yield.png`, `correlation_heatmap.png`, `seasonal_yield_boxplot.png`, `historical_staples_trend.png`).

## 3. Feature Engineering & Pipeline Serialization
To prevent **training-serving skew**, feature engineering is encapsulated inside a custom Scikit-learn transformer (`AgriculturalFeatureEngineer`) bundled directly inside each model's `Pipeline`:
- `Log_Area = log1p(Area)`: compresses right-skewed regional acreage.
- `Fertilizer_per_Area = Fertilizer / Area`: normalizes total regional fertilizer by cultivated area to express application intensity.
- `Pesticide_per_Area = Pesticide / Area`: normalizes crop-protection dosage per hectare.
- `Rainfall_x_FertIntensity`: captures interaction between water availability and nutrient supplementation.
- `Years_Since_Start`: models temporal productivity progression from baseline year `2000`.
- **ColumnTransformer:** Applies `OneHotEncoder(handle_unknown="ignore")` to `State`, `Crop`, and `Season`, median imputation to numeric features, and `StandardScaler` exclusively for `LinearRegression`.

## 4. Chronological Validation Strategy (`backend/ml/train.py`)
Instead of a naive random split (which leaks future temporal trends into training), we use a **chronological year-based holdout split**:
- **Training Split:** `2000–2021` (16,920 samples, 77.79%)
- **Validation Split:** `2022–2026` (4,830 samples, 22.21%)

## 5. Model Comparison & Dynamic Selection (`backend/ml/evaluate.py`)
Three distinct regression paradigms were trained and benchmarked:
1. **Linear Regression (Baseline):** Struggles with non-linear crop-state interactions (`Overall R² = 0.8046`, `Non-Coconut R² = -12.8583` due to global linear coefficient distortion from Coconut's high scale).
2. **Decision Tree Regressor (`max_depth=16, min_samples_leaf=5`):** Achieves the highest overall validation `R² = 0.9786` (`MAE = 11.89`, `RMSE = 145.09`, Non-Coconut `R² = 0.8878`) and is dynamically selected as `best_model_pipeline.joblib`.
3. **Random Forest Regressor (`n_estimators=150, max_depth=None, min_samples_leaf=2`):** Achieves `Overall R² = 0.9679` and the **lowest Non-Coconut MAE (`1.2999 t/ha`)** (`Non-Coconut R² = 0.8426`), demonstrating how ensemble bagging stabilizes predictions for staple crops like Rice and Wheat.

## 6. Model Explainability (`backend/ml/feature_importance.py`)
- **Random Forest Gini Importance:** Aggregating one-hot encoded indicators shows `Crop` (85.38%) dominates variance explanation, followed by `State` (4.19%), `Annual_Rainfall` (3.89%), `Area` (1.35%), `Log_Area` (0.99%), and `Pesticide` (0.99%).
- **Validation Permutation Importance:** Confirms `Crop` (`R² drop = 2.178`), `Annual_Rainfall` (`0.087`), `Fertilizer` (`0.050`), `Pesticide` (`0.041`), and `State` (`0.040`) as the top raw predictors.
- **Academic Rigor:** Importance scores quantify **predictive contribution** within historical data and do not imply causal agronomic proof.
