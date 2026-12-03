"""
Reproducible Crop Yield Prediction Training & Evaluation Pipeline.

Trains Linear Regression, Decision Tree Regressor, and Random Forest Regressor
on the India Crop Yield dataset, preventing target leakage by excluding `Production`.
"""

import json
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor

RANDOM_SEED = 42
ROOT_DIR = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT_DIR / "ml" / "data" / "raw"
PROCESSED_DIR = ROOT_DIR / "ml" / "data" / "processed"
MODEL_DIR = ROOT_DIR / "ml" / "models" / "yield"
REPORTS_DIR = ROOT_DIR / "ml" / "reports"

CATEGORICAL_FEATURES = ["State", "Crop", "Season"]
NUMERICAL_FEATURES = ["Year", "Area", "Annual_Rainfall", "Fertilizer", "Pesticide"]
TARGET_COL = "Yield"


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    mae = float(mean_absolute_error(y_true, y_pred))
    mse = float(mean_squared_error(y_true, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true, y_pred))
    return {"mae": round(mae, 4), "mse": round(mse, 4), "rmse": round(rmse, 4), "r2": round(r2, 4)}


def main() -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    train_df = pd.read_parquet(RAW_DIR / "train.parquet")
    test_df = pd.read_parquet(RAW_DIR / "test.parquet")

    # Drop Production to prevent target leakage (Yield = Production / Area)
    feature_cols = CATEGORICAL_FEATURES + NUMERICAL_FEATURES
    train_df = train_df[feature_cols + [TARGET_COL]].drop_duplicates().dropna()
    test_df = test_df[feature_cols + [TARGET_COL]].dropna()

    X_full = train_df[feature_cols]
    y_full = train_df[TARGET_COL].values
    X_train, X_val, y_train, y_val = train_test_split(
        X_full, y_full, test_size=0.2, random_state=RANDOM_SEED
    )

    X_test = test_df[feature_cols]
    y_test = test_df[TARGET_COL].values

    # Save processed splits
    X_train.assign(Yield=y_train).to_parquet(PROCESSED_DIR / "train_split.parquet", index=False)
    X_val.assign(Yield=y_val).to_parquet(PROCESSED_DIR / "val_split.parquet", index=False)
    test_df.to_parquet(PROCESSED_DIR / "test_split.parquet", index=False)

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_FEATURES),
            ("num", StandardScaler(), NUMERICAL_FEATURES),
        ]
    )

    candidates = {
        "Linear Regression": LinearRegression(),
        "Decision Tree Regressor": DecisionTreeRegressor(random_state=RANDOM_SEED, max_depth=15),
        "Random Forest Regressor": RandomForestRegressor(
            n_estimators=100, random_state=RANDOM_SEED, n_jobs=-1
        ),
    }

    results = []
    pipelines = {}

    for name, estimator in candidates.items():
        pipe = Pipeline(steps=[("preprocessor", preprocessor), ("regressor", estimator)])
        pipe.fit(X_train, y_train)

        val_pred = pipe.predict(X_val)
        test_pred = pipe.predict(X_test)

        val_metrics = compute_metrics(y_val, val_pred)
        test_metrics = compute_metrics(y_test, test_pred)

        results.append({
            "algorithm": name,
            "validation": val_metrics,
            "test": test_metrics,
        })
        pipelines[name] = pipe
        print(f"{name:28s} | Val RMSE: {val_metrics['rmse']:.4f} | Test R2: {test_metrics['r2']:.4f}")

    # Select best model based on lowest validation RMSE
    best_entry = min(results, key=lambda r: r["validation"]["rmse"])
    best_name = best_entry["algorithm"]
    best_pipeline = pipelines[best_name]
    print(f"\nBest model selected on validation RMSE: {best_name}")

    # Save best pipeline
    model_path = MODEL_DIR / "best_yield_pipeline.joblib"
    joblib.dump(best_pipeline, model_path)

    # Extract feature importance if available
    feature_importances = []
    reg = best_pipeline.named_steps["regressor"]
    if hasattr(reg, "feature_importances_"):
        ohe = best_pipeline.named_steps["preprocessor"].named_transformers_["cat"]
        cat_names = list(ohe.get_feature_names_out(CATEGORICAL_FEATURES))
        all_names = cat_names + NUMERICAL_FEATURES
        importances = reg.feature_importances_
        paired = sorted(zip(all_names, importances), key=lambda x: x[1], reverse=True)[:20]
        feature_importances = [{"feature": f, "importance": round(float(imp), 6)} for f, imp in paired]

    # Save metadata
    metadata = {
        "model_name": "crop_yield_predictor",
        "best_algorithm": best_name,
        "version": "2.0.0",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": "v8shanth/india-crop-yield-prediction",
        "train_samples": len(X_train),
        "val_samples": len(X_val),
        "test_samples": len(X_test),
        "features": {
            "categorical": CATEGORICAL_FEATURES,
            "numerical": NUMERICAL_FEATURES,
        },
        "allowed_values": {
            "State": sorted(train_df["State"].unique().tolist()),
            "Crop": sorted(train_df["Crop"].unique().tolist()),
            "Season": sorted(train_df["Season"].unique().tolist()),
        },
        "evaluation_results": results,
        "feature_importances": feature_importances,
        "artifact_path": str(model_path.relative_to(ROOT_DIR)),
    }

    with open(MODEL_DIR / "model_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    with open(REPORTS_DIR / "yield_evaluation.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    # Generate comparison plot
    names = [r["algorithm"] for r in results]
    rmses = [r["validation"]["rmse"] for r in results]
    plt.figure(figsize=(8, 4))
    plt.bar(names, rmses, color=["#64748b", "#059669", "#15803d"])
    plt.title("Model Comparison — Validation RMSE (Lower is Better)")
    plt.ylabel("RMSE")
    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "model_comparison.png", dpi=150)
    plt.close()

    # Actual vs Predicted for best model
    y_test_pred = best_pipeline.predict(X_test)
    plt.figure(figsize=(6, 6))
    plt.scatter(y_test, y_test_pred, alpha=0.3, s=10, color="#15803d")
    max_val = max(float(y_test.max()), float(y_test_pred.max()))
    plt.plot([0, max_val], [0, max_val], "r--", lw=1)
    plt.xlabel("Actual Yield")
    plt.ylabel("Predicted Yield")
    plt.title(f"Actual vs Predicted ({best_name})")
    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "actual_vs_predicted.png", dpi=150)
    plt.close()

    print("Saved model, metadata, and evaluation reports successfully.")


if __name__ == "__main__":
    main()
