"""Regression model evaluation metrics, residual diagnostics, and best-model selection."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


def compute_regression_metrics(y_true: np.ndarray | pd.Series, y_pred: np.ndarray) -> dict[str, float]:
    """Compute MAE, MSE, RMSE, and R² score on validation predictions."""
    y_true_arr = np.asarray(y_true, dtype=float)
    y_pred_arr = np.asarray(y_pred, dtype=float)

    mae = float(mean_absolute_error(y_true_arr, y_pred_arr))
    mse = float(mean_squared_error(y_true_arr, y_pred_arr))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true_arr, y_pred_arr))

    return {
        "mae": round(mae, 4),
        "mse": round(mse, 4),
        "rmse": round(rmse, 4),
        "r2": round(r2, 6),
    }


def build_diagnostic_samples(
    y_true: pd.Series,
    y_pred: np.ndarray,
    X_test: pd.DataFrame,
    max_points: int = 260,
) -> dict[str, Any]:
    """Build stratified actual-vs-predicted points and residual distribution histogram bins."""
    eval_df = pd.DataFrame(
        {
            "actual": np.asarray(y_true, dtype=float),
            "predicted": np.asarray(y_pred, dtype=float),
            "crop": X_test["Crop"].values if "Crop" in X_test.columns else "Crop",
            "state": X_test["State"].values if "State" in X_test.columns else "State",
        }
    )
    eval_df["residual"] = eval_df["actual"] - eval_df["predicted"]

    # Sample evenly across yield quantiles so both staple crops and high-yield crops appear
    if len(eval_df) > max_points:
        sorted_df = eval_df.sort_values("actual").reset_index(drop=True)
        indices = np.linspace(0, len(sorted_df) - 1, max_points, dtype=int)
        scatter_df = sorted_df.iloc[indices]
    else:
        scatter_df = eval_df

    actual_vs_predicted = [
        {
            "actual": round(float(row.actual), 3),
            "predicted": round(float(row.predicted), 3),
            "residual": round(float(row.residual), 3),
            "crop": str(row.crop),
            "state": str(row.state),
        }
        for row in scatter_df.itertuples(index=False)
    ]

    # Non-coconut zoomed scatter (where yield <= 400 t/ha) for clearer visual inspection
    standard_df = eval_df[eval_df["actual"] <= 400]
    if len(standard_df) > max_points:
        sorted_std = standard_df.sort_values("actual").reset_index(drop=True)
        indices_std = np.linspace(0, len(sorted_std) - 1, max_points, dtype=int)
        standard_scatter_df = sorted_std.iloc[indices_std]
    else:
        standard_scatter_df = standard_df

    standard_actual_vs_predicted = [
        {
            "actual": round(float(row.actual), 3),
            "predicted": round(float(row.predicted), 3),
            "residual": round(float(row.residual), 3),
            "crop": str(row.crop),
            "state": str(row.state),
        }
        for row in standard_scatter_df.itertuples(index=False)
    ]

    # Residual histogram on clipped central 98% range so extreme outliers don't collapse all bins
    residuals = eval_df["residual"].values
    low_q, high_q = np.percentile(residuals, [1, 99])
    clipped = residuals[(residuals >= low_q) & (residuals <= high_q)]
    if len(clipped) == 0:
        clipped = residuals

    counts, bin_edges = np.histogram(clipped, bins=16)
    residual_histogram = [
        {
            "range": f"{bin_edges[i]:.2f} to {bin_edges[i + 1]:.2f}",
            "midpoint": round(float((bin_edges[i] + bin_edges[i + 1]) / 2.0), 3),
            "count": int(counts[i]),
        }
        for i in range(len(counts))
    ]

    # Also compute non-coconut metrics as transparent breakdown
    non_coconut_metrics = None
    if "crop" in eval_df.columns and (eval_df["crop"] != "Coconut").any():
        sub = eval_df[eval_df["crop"] != "Coconut"]
        non_coconut_metrics = compute_regression_metrics(sub["actual"], sub["predicted"])

    return {
        "actual_vs_predicted": actual_vs_predicted,
        "standard_actual_vs_predicted": standard_actual_vs_predicted,
        "residual_histogram": residual_histogram,
        "residual_stats": {
            "mean": round(float(np.mean(residuals)), 4),
            "std": round(float(np.std(residuals)), 4),
            "median": round(float(np.median(residuals)), 4),
            "iqr": round(float(np.percentile(residuals, 75) - np.percentile(residuals, 25)), 4),
        },
        "non_coconut_metrics": non_coconut_metrics,
    }


def select_best_model(model_results: list[dict[str, Any]]) -> dict[str, Any]:
    """Select the best model dynamically by highest validation R² (tie-broken by lowest RMSE)."""
    if not model_results:
        raise ValueError("No evaluated models provided.")
    best = max(
        model_results,
        key=lambda item: (item["metrics"]["r2"], -item["metrics"]["rmse"]),
    )
    return best
