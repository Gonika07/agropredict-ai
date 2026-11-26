"""Analytics computations on the cleaned agricultural dataset."""

from __future__ import annotations

from functools import lru_cache
from typing import Any

import numpy as np
import pandas as pd

from backend.app.config import CLEANED_DATA_PATH
from backend.ml.predict import load_model_metadata
from backend.ml.preprocessing import inspect_and_clean_dataset, load_raw_dataset


@lru_cache(maxsize=2)
def _load_cleaned_df_cached(mtime: float) -> pd.DataFrame:
    return pd.read_csv(CLEANED_DATA_PATH)


def clear_analytics_cache() -> None:
    """Invalidate cached dataset after retraining or upload."""
    _load_cleaned_df_cached.cache_clear()


def get_cleaned_dataframe() -> pd.DataFrame:
    """Load cleaned CSV dataset, generating it from raw data if needed."""
    if not CLEANED_DATA_PATH.exists():
        raw_df, source_name = load_raw_dataset()
        bundle = inspect_and_clean_dataset(raw_df, source_name=source_name, save_cleaned=True)
        return bundle.df
    return _load_cleaned_df_cached(CLEANED_DATA_PATH.stat().st_mtime)


def get_dashboard_stats() -> dict[str, Any]:
    """Compute top-level summary KPI cards from the real dataset and trained models."""
    df = get_cleaned_dataframe()
    metadata = load_model_metadata()

    return {
        "total_records": int(len(df)),
        "num_crops": int(df["Crop"].nunique()) if "Crop" in df.columns else 0,
        "states_covered": int(df["State"].nunique()) if "State" in df.columns else 0,
        "seasons_covered": int(df["Season"].nunique()) if "Season" in df.columns else 0,
        "year_range": {
            "min": int(df["Year"].min()) if "Year" in df.columns else None,
            "max": int(df["Year"].max()) if "Year" in df.columns else None,
        },
        "best_model": metadata.get("best_model", "Not trained"),
        "best_model_r2": metadata.get("best_model_metrics", {}).get("r2"),
        "dataset_source": metadata.get("dataset_source", "Local Dataset"),
        "trained_at": metadata.get("trained_at"),
        "active_features": metadata.get("active_features", []),
        "missing_optional_features": metadata.get("missing_optional_features", []),
        "coconut_scale_note": metadata.get("inspection_report", {}).get("coconut_scale_note"),
    }


def _apply_filters(
    df: pd.DataFrame,
    state: str | None = None,
    crop: str | None = None,
    season: str | None = None,
    year: int | None = None,
) -> pd.DataFrame:
    filtered = df
    if state and state != "All":
        filtered = filtered[filtered["State"] == state]
    if crop and crop != "All":
        filtered = filtered[filtered["Crop"] == crop]
    if season and season != "All":
        filtered = filtered[filtered["Season"] == season]
    if year is not None:
        filtered = filtered[filtered["Year"] == year]
    return filtered


def get_dashboard_analytics(
    state: str | None = None,
    crop: str | None = None,
    season: str | None = None,
    year: int | None = None,
) -> dict[str, Any]:
    """Compute filtered interactive chart series for the Analytics Dashboard."""
    df = get_cleaned_dataframe()

    filter_options = {
        "states": sorted(df["State"].dropna().unique().tolist()) if "State" in df.columns else [],
        "crops": sorted(df["Crop"].dropna().unique().tolist()) if "Crop" in df.columns else [],
        "seasons": sorted(df["Season"].dropna().unique().tolist()) if "Season" in df.columns else [],
        "years": sorted(df["Year"].dropna().unique().astype(int).tolist()) if "Year" in df.columns else [],
    }

    filtered = _apply_filters(df, state=state, crop=crop, season=season, year=year)

    if filtered.empty:
        return {
            "filtered_count": 0,
            "filter_options": filter_options,
            "crop_yield_comparison": [],
            "state_productivity": [],
            "rainfall_vs_yield": [],
            "seasonal_productivity": [],
            "historical_yield_trend": [],
            "crop_distribution": [],
            "production_distribution": [],
        }

    # For charts comparing yield across crops/states/seasons when Coconut isn't explicitly filtered,
    # exclude Coconut from multi-crop average yield distortion only in cross-crop mean unless selected,
    # OR keep a clean flag. Better: include non-Coconut in crop-yield top chart if 'All' crops and multiple crops exist,
    # while showing Coconut explicitly in distribution & if selected! Wait: let's compute both or annotate clearly.
    # Actually, let's sort crops excluding Coconut in top standard-tonnes chart AND include top 15 crops.
    non_coco = (
        filtered[filtered["Crop"] != "Coconut"]
        if (crop in (None, "All") and filtered["Crop"].nunique() > 1 and "Coconut" in filtered["Crop"].values)
        else filtered
    )

    # 1. Crop-wise yield comparison (Top 15 crops by mean yield in tonnes/ha)
    crop_yield_df = (
        non_coco.groupby("Crop", as_index=False)
        .agg(avg_yield=("Yield", "mean"), records=("Yield", "count"), total_area=("Area", "sum"))
        .sort_values("avg_yield", ascending=False)
        .head(15)
    )
    crop_yield_comparison = [
        {
            "crop": row.Crop,
            "avg_yield": round(float(row.avg_yield), 3),
            "records": int(row.records),
            "total_area": round(float(row.total_area), 1),
        }
        for row in crop_yield_df.itertuples(index=False)
    ]

    # 2. State-wise agricultural productivity (Top 15 states by average yield & total production)
    state_agg = {"avg_yield": ("Yield", "mean"), "records": ("Yield", "count")}
    if "Production" in non_coco.columns:
        state_agg["total_production"] = ("Production", "sum")
    state_df = (
        non_coco.groupby("State", as_index=False)
        .agg(**state_agg)
        .sort_values("avg_yield", ascending=False)
        .head(15)
    )
    state_productivity = [
        {
            "state": row.State,
            "avg_yield": round(float(row.avg_yield), 3),
            "records": int(row.records),
            "total_production": round(float(getattr(row, "total_production", 0.0)), 1),
        }
        for row in state_df.itertuples(index=False)
    ]

    # 3. Rainfall versus crop yield (sampled scatter up to 220 points + binned curve)
    rain_source = non_coco.dropna(subset=["Annual_Rainfall", "Yield"])
    if len(rain_source) > 220:
        rain_sample = rain_source.sample(n=220, random_state=42)
    else:
        rain_sample = rain_source
    rainfall_vs_yield = [
        {
            "rainfall": round(float(row.Annual_Rainfall), 1),
            "yield": round(float(row.Yield), 3),
            "crop": str(row.Crop),
            "state": str(row.State),
        }
        for row in rain_sample.itertuples(index=False)
    ]

    # 4. Seasonal productivity comparison
    season_agg = {"avg_yield": ("Yield", "mean"), "records": ("Yield", "count"), "avg_area": ("Area", "mean")}
    if "Production" in non_coco.columns:
        season_agg["total_production"] = ("Production", "sum")
    season_df = (
        non_coco.groupby("Season", as_index=False)
        .agg(**season_agg)
        .sort_values("avg_yield", ascending=False)
    )
    seasonal_productivity = [
        {
            "season": row.Season,
            "avg_yield": round(float(row.avg_yield), 3),
            "records": int(row.records),
            "avg_area": round(float(row.avg_area), 1),
            "total_production": round(float(getattr(row, "total_production", 0.0)), 1),
        }
        for row in season_df.itertuples(index=False)
    ]

    # 5. Historical yield trends (by Year)
    year_agg = {"avg_yield": ("Yield", "mean"), "avg_rainfall": ("Annual_Rainfall", "mean"), "records": ("Yield", "count")}
    trend_df = (
        non_coco.groupby("Year", as_index=False)
        .agg(**year_agg)
        .sort_values("Year")
    )
    historical_yield_trend = [
        {
            "year": int(row.Year),
            "avg_yield": round(float(row.avg_yield), 3),
            "avg_rainfall": round(float(row.avg_rainfall), 1),
            "records": int(row.records),
        }
        for row in trend_df.itertuples(index=False)
    ]

    # 6. Crop distribution (Top 10 crops by record count + Other)
    crop_counts = filtered["Crop"].value_counts()
    top10_counts = crop_counts.head(10)
    other_count = int(crop_counts.iloc[10:].sum()) if len(crop_counts) > 10 else 0
    crop_distribution = [
        {"name": str(k), "value": int(v)} for k, v in top10_counts.items()
    ]
    if other_count > 0:
        crop_distribution.append({"name": "Other Crops", "value": other_count})

    # 7. Agricultural production distribution (Top 10 crops by total production)
    if "Production" in filtered.columns:
        prod_series = filtered.groupby("Crop")["Production"].sum().sort_values(ascending=False)
    else:
        prod_series = (filtered["Yield"] * filtered["Area"]).groupby(filtered["Crop"]).sum().sort_values(ascending=False)
    top10_prod = prod_series.head(10)
    production_distribution = [
        {
            "crop": str(k),
            "production": round(float(v), 2),
            "production_millions": round(float(v) / 1_000_000.0, 3),
        }
        for k, v in top10_prod.items()
    ]

    return {
        "filtered_count": int(len(filtered)),
        "filter_options": filter_options,
        "crop_yield_comparison": crop_yield_comparison,
        "state_productivity": state_productivity,
        "rainfall_vs_yield": rainfall_vs_yield,
        "seasonal_productivity": seasonal_productivity,
        "historical_yield_trend": historical_yield_trend,
        "crop_distribution": crop_distribution,
        "production_distribution": production_distribution,
    }
