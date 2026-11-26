"""Feature importance extraction and explainability summaries for the trained Random Forest."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.inspection import permutation_importance
from sklearn.pipeline import Pipeline

FEATURE_EXPLANATIONS = {
    "Crop": "Crop species determines baseline biological yield potential (e.g., Sugarcane or Banana vs. pulses/cereals).",
    "State": "State captures regional agro-climatic zones, irrigation coverage, and soil characteristics.",
    "Season": "Growing season (Kharif, Rabi, Whole Year, etc.) aligns crop phenology with monsoon or winter weather.",
    "Area": "Cultivated land area reflects farm-scale and regional production footprint.",
    "Log_Area": "Log-transformed cultivated area captures diminishing or scaling effects across small vs. large zones.",
    "Annual_Rainfall": "Annual rainfall governs water availability for rainfed and partially irrigated crops.",
    "Fertilizer": "Total fertilizer application supplies macro-nutrients across the cultivated area.",
    "Fertilizer_per_Area": "Fertilizer usage intensity per hectare directly relates to soil nutrient supplementation.",
    "Log_Fertilizer": "Log-transformed fertilizer scale helps stabilize wide regional usage ranges.",
    "Pesticide": "Total pesticide usage reflects crop protection volume.",
    "Pesticide_per_Area": "Pesticide intensity per hectare captures pest-management pressure and crop protection.",
    "Log_Pesticide": "Log-transformed pesticide scale normalizes regional crop-protection volume.",
    "Rainfall_x_FertIntensity": "Interaction between rainfall and fertilizer intensity captures nutrient uptake under water availability.",
    "Year": "Agricultural year reflects multi-year technological improvements, seed varieties, and climate trends.",
    "Years_Since_Start": "Time offset from the baseline dataset year captures longitudinal productivity shifts.",
    "Temperature": "Average growing temperature regulates evapotranspiration and crop growth rate.",
    "Soil_pH": "Soil pH governs nutrient solubility and microbial activity in the root zone.",
    "Nitrogen": "Soil Nitrogen drives vegetative growth and leaf chlorophyll development.",
    "Phosphorus": "Soil Phosphorus supports root establishment, flowering, and energy transfer.",
    "Potassium": "Soil Potassium regulates water balance, disease resistance, and grain filling.",
}


def _map_transformed_name_to_group(transformed_name: str, categorical_features: list[str], numeric_features: list[str]) -> str:
    """Map ColumnTransformer feature name back to its logical agronomic feature group."""
    if transformed_name.startswith("categorical__"):
        raw = transformed_name.replace("categorical__", "", 1)
        for cat in categorical_features:
            if raw.startswith(f"{cat}_"):
                return cat
        return raw
    if transformed_name.startswith("numeric__"):
        return transformed_name.replace("numeric__", "", 1)
    return transformed_name


def extract_feature_importance(
    rf_pipeline: Pipeline,
    X_val: pd.DataFrame,
    y_val: pd.Series,
    categorical_features: list[str],
    engineered_numeric_features: list[str],
) -> dict[str, Any]:
    """Compute Random Forest Gini importances (grouped + top encoded) and permutation importances."""
    preprocessor = rf_pipeline.named_steps["preprocessor"]
    regressor = rf_pipeline.named_steps["regressor"]

    transformed_names = list(preprocessor.get_feature_names_out())
    importances = np.asarray(regressor.feature_importances_, dtype=float)

    # Aggregate Gini importances by logical feature group
    grouped_scores: dict[str, float] = {}
    top_encoded: list[dict[str, Any]] = []

    for name, score in zip(transformed_names, importances):
        group = _map_transformed_name_to_group(name, categorical_features, engineered_numeric_features)
        grouped_scores[group] = grouped_scores.get(group, 0.0) + float(score)

        clean_label = name.replace("categorical__", "").replace("numeric__", "")
        top_encoded.append(
            {
                "feature": clean_label,
                "group": group,
                "importance": round(float(score), 6),
                "importance_pct": round(float(score) * 100.0, 2),
            }
        )

    grouped_list = [
        {
            "feature": group,
            "importance": round(score, 6),
            "importance_pct": round(score * 100.0, 2),
            "description": FEATURE_EXPLANATIONS.get(
                group, "Predictive agronomic or climatic feature present in the trained pipeline."
            ),
        }
        for group, score in sorted(grouped_scores.items(), key=lambda x: x[1], reverse=True)
    ]

    top_encoded_sorted = sorted(top_encoded, key=lambda x: x["importance"], reverse=True)[:15]

    # Compute raw-input permutation importance on validation sample for model-agnostic verification
    sample_n = min(1500, len(X_val))
    X_sample = X_val.iloc[:sample_n]
    y_sample = y_val.iloc[:sample_n]
    perm = permutation_importance(
        rf_pipeline,
        X_sample,
        y_sample,
        n_repeats=5,
        random_state=42,
        n_jobs=-1,
        scoring="r2",
    )

    raw_perm_list = [
        {
            "feature": col,
            "importance_mean": round(float(perm.importances_mean[idx]), 6),
            "importance_std": round(float(perm.importances_std[idx]), 6),
            "description": FEATURE_EXPLANATIONS.get(
                col, "Raw input feature passed into the preprocessing pipeline."
            ),
        }
        for idx, col in enumerate(X_sample.columns)
    ]
    raw_perm_list.sort(key=lambda x: x["importance_mean"], reverse=True)

    return {
        "model": "Random Forest Regressor",
        "disclaimer": (
            "Feature importance measures how strongly each variable contributes to reducing prediction error "
            "within the trained Random Forest model. It indicates predictive contribution, not causal agricultural proof."
        ),
        "grouped_importance": grouped_list,
        "top_encoded_features": top_encoded_sorted,
        "permutation_importance": raw_perm_list,
    }
