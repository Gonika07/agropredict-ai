"""Exploratory Data Analysis (EDA) summary & Matplotlib/Seaborn visualizations."""

from __future__ import annotations

import json
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns

from backend.app.config import EDA_SUMMARY_PATH, PROCESSED_DATA_DIR


def generate_eda_artifacts(df: pd.DataFrame, inspection_report: dict[str, Any]) -> dict[str, Any]:
    """Generate statistical EDA summaries and save Matplotlib/Seaborn diagnostic plots."""
    plots_dir = PROCESSED_DATA_DIR / "plots"
    plots_dir.mkdir(parents=True, exist_ok=True)

    sns.set_theme(style="whitegrid", palette="Greens_d")

    # 1. Top 12 Crops by Mean Yield (excluding Coconut scale outlier in zoomed chart, plus full annotation)
    non_coco = df[df["Crop"] != "Coconut"] if "Coconut" in df["Crop"].values else df
    top_crops = (
        non_coco.groupby("Crop")["Yield"]
        .mean()
        .sort_values(ascending=False)
        .head(12)
        .reset_index()
    )
    plt.figure(figsize=(10, 5.5))
    sns.barplot(data=top_crops, x="Yield", y="Crop", color="#059669")
    plt.title("Top 12 Crops by Average Yield (Tonnes/Hectare, excl. Coconut nuts/ha)")
    plt.xlabel("Average Yield (Tonnes / Hectare)")
    plt.ylabel("Crop")
    plt.tight_layout()
    plt.savefig(plots_dir / "top_crops_yield.png", dpi=150)
    plt.close()

    # 2. Correlation Heatmap of Numerical Features
    num_cols = [c for c in ["Year", "Area", "Annual_Rainfall", "Fertilizer", "Pesticide", "Yield"] if c in df.columns]
    corr = df[num_cols].corr(numeric_only=True)
    plt.figure(figsize=(8, 6))
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="YlGn", square=True)
    plt.title("Correlation Matrix of Agricultural & Climatic Numerical Features")
    plt.tight_layout()
    plt.savefig(plots_dir / "correlation_heatmap.png", dpi=150)
    plt.close()

    # 3. Seasonal Yield Distribution (non-coconut)
    if "Season" in non_coco.columns:
        plt.figure(figsize=(9, 5))
        sns.boxplot(data=non_coco[non_coco["Yield"] <= non_coco["Yield"].quantile(0.95)], x="Season", y="Yield", color="#10b981")
        plt.title("Seasonal Crop Yield Distribution (Up to 95th Percentile, Excl. Coconut)")
        plt.xlabel("Season")
        plt.ylabel("Yield (Tonnes / Hectare)")
        plt.xticks(rotation=15)
        plt.tight_layout()
        plt.savefig(plots_dir / "seasonal_yield_boxplot.png", dpi=150)
        plt.close()

    # 4. Historical Yield Trend for Major Staples (Rice, Wheat, Maize)
    staples = df[df["Crop"].isin(["Rice", "Wheat", "Maize"])]
    if not staples.empty and "Year" in staples.columns:
        trend = staples.groupby(["Year", "Crop"])["Yield"].mean().reset_index()
        plt.figure(figsize=(10, 5))
        sns.lineplot(data=trend, x="Year", y="Yield", hue="Crop", marker="o", linewidth=2)
        plt.title("Historical Average Yield Trend for Major Cereal Crops (2000–2026)")
        plt.xlabel("Agricultural Year")
        plt.ylabel("Average Yield (Tonnes / Hectare)")
        plt.tight_layout()
        plt.savefig(plots_dir / "historical_staples_trend.png", dpi=150)
        plt.close()

    summary = {
        "inspection": inspection_report,
        "correlations_with_yield": {
            col: round(float(corr.loc[col, "Yield"]), 4)
            for col in num_cols
            if col != "Yield"
        },
        "generated_plots": [
            "data/processed/plots/top_crops_yield.png",
            "data/processed/plots/correlation_heatmap.png",
            "data/processed/plots/seasonal_yield_boxplot.png",
            "data/processed/plots/historical_staples_trend.png",
        ],
    }

    with open(EDA_SUMMARY_PATH, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    return summary
