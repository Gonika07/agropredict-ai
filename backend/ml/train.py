"""Training pipeline for Linear Regression, Decision Tree, and Random Forest regressors."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

import joblib
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeRegressor

from backend.app.config import MODEL_FILE_MAP, MODEL_METADATA_PATH, MODELS_DIR
from backend.ml.eda import generate_eda_artifacts
from backend.ml.evaluate import (
    build_diagnostic_samples,
    compute_regression_metrics,
    select_best_model,
)
from backend.ml.feature_importance import extract_feature_importance
from backend.ml.preprocessing import (
    AgriculturalFeatureEngineer,
    build_preprocessor,
    inspect_and_clean_dataset,
    load_raw_dataset,
    split_train_test,
)


def _create_estimator(model_name: str):
    if model_name == "Linear Regression":
        return LinearRegression(), True
    if model_name == "Decision Tree Regressor":
        return DecisionTreeRegressor(max_depth=16, min_samples_leaf=5, random_state=42), False
    if model_name == "Random Forest Regressor":
        return (
            RandomForestRegressor(
                n_estimators=150,
                max_depth=None,
                min_samples_leaf=2,
                n_jobs=-1,
                random_state=42,
            ),
            False,
        )
    raise ValueError(f"Unsupported model: {model_name}")


def train_and_evaluate_all(prefer_uploaded: bool = False) -> dict[str, Any]:
    """Run full ML lifecycle: load, clean, EDA, chronological split, train 3 models, evaluate, save."""
    raw_df, source_name = load_raw_dataset(prefer_uploaded=prefer_uploaded)
    bundle = inspect_and_clean_dataset(raw_df, source_name=source_name, save_cleaned=True)

    # Generate EDA summary & Matplotlib/Seaborn figures
    eda_summary = generate_eda_artifacts(bundle.df, bundle.inspection_report)

    X_train, X_test, y_train, y_test, split_info = split_train_test(
        bundle.df, active_features=bundle.active_raw_features
    )

    # Probe engineered numeric columns on training split
    probe_fe = AgriculturalFeatureEngineer(
        base_numeric_features=bundle.numeric_features,
        categorical_features=bundle.categorical_features,
    )
    probe_fe.fit(X_train)
    engineered_numeric_cols = probe_fe.engineered_numeric_features_

    model_results: list[dict[str, Any]] = []
    trained_pipelines: dict[str, Pipeline] = {}

    for model_name, filename in MODEL_FILE_MAP.items():
        estimator, scale_numeric = _create_estimator(model_name)

        fe = AgriculturalFeatureEngineer(
            base_numeric_features=bundle.numeric_features,
            categorical_features=bundle.categorical_features,
        )
        preprocessor = build_preprocessor(
            categorical_features=bundle.categorical_features,
            engineered_numeric_features=engineered_numeric_cols,
            scale_numeric=scale_numeric,
        )

        pipeline = Pipeline(
            steps=[
                ("feature_engineer", fe),
                ("preprocessor", preprocessor),
                ("regressor", estimator),
            ]
        )

        pipeline.fit(X_train, y_train)
        y_train_pred = pipeline.predict(X_train)
        y_val_pred = pipeline.predict(X_test)

        train_metrics = compute_regression_metrics(y_train, y_train_pred)
        val_metrics = compute_regression_metrics(y_test, y_val_pred)
        diagnostics = build_diagnostic_samples(y_test, y_val_pred, X_test)

        artifact_path = MODELS_DIR / filename
        joblib.dump(pipeline, artifact_path, compress=3)
        trained_pipelines[model_name] = pipeline

        model_results.append(
            {
                "algorithm": model_name,
                "artifact_file": filename,
                "metrics": val_metrics,
                "train_metrics": train_metrics,
                "diagnostics": diagnostics,
            }
        )

    best_entry = select_best_model(model_results)
    best_model_name = best_entry["algorithm"]
    best_pipeline = trained_pipelines[best_model_name]
    joblib.dump(best_pipeline, MODELS_DIR / "best_model_pipeline.joblib", compress=3)

    # Feature importance from Random Forest Regressor
    rf_pipeline = trained_pipelines["Random Forest Regressor"]
    feature_importance_data = extract_feature_importance(
        rf_pipeline=rf_pipeline,
        X_val=X_test,
        y_val=y_test,
        categorical_features=bundle.categorical_features,
        engineered_numeric_features=engineered_numeric_cols,
    )

    # Feature input constraints for frontend prediction form
    feature_schema = []
    for col in bundle.active_raw_features:
        if col in bundle.categorical_features:
            options = sorted(bundle.df[col].dropna().unique().tolist())
            feature_schema.append(
                {
                    "name": col,
                    "type": "categorical",
                    "options": options,
                    "default": options[0] if options else "",
                }
            )
        else:
            s = bundle.df[col]
            feature_schema.append(
                {
                    "name": col,
                    "type": "numeric",
                    "min": round(float(s.min()), 2),
                    "max": round(float(s.max()), 2),
                    "median": round(float(s.median()), 2),
                    "mean": round(float(s.mean()), 2),
                    "is_integer": col == "Year",
                }
            )

    metadata = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_source": source_name,
        "dataset_records": int(len(bundle.df)),
        "states_count": int(bundle.df["State"].nunique()) if "State" in bundle.df.columns else 0,
        "crops_count": int(bundle.df["Crop"].nunique()) if "Crop" in bundle.df.columns else 0,
        "seasons_count": int(bundle.df["Season"].nunique()) if "Season" in bundle.df.columns else 0,
        "year_range": {
            "min": int(bundle.df["Year"].min()) if "Year" in bundle.df.columns else None,
            "max": int(bundle.df["Year"].max()) if "Year" in bundle.df.columns else None,
        },
        "split_info": split_info,
        "inspection_report": bundle.inspection_report,
        "active_features": bundle.active_raw_features,
        "engineered_features": engineered_numeric_cols,
        "missing_optional_features": bundle.missing_optional_features,
        "feature_schema": feature_schema,
        "best_model": best_model_name,
        "best_model_metrics": best_entry["metrics"],
        "models": model_results,
        "feature_importance": feature_importance_data,
        "eda_summary": eda_summary,
    }

    with open(MODEL_METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata
