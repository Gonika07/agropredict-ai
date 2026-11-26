"""Data loading, inspection, cleaning, leakage prevention, and feature engineering."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from backend.app.config import (
    CLEANED_DATA_PATH,
    TARGET_COLUMN,
    TEST_PARQUET_PATH,
    TRAIN_PARQUET_PATH,
    UPLOADED_CSV_PATH,
)

# Canonical schema mapping for Indian crop yield datasets
COLUMN_ALIASES = {
    "state": "State",
    "state_name": "State",
    "crop": "Crop",
    "crop_name": "Crop",
    "season": "Season",
    "year": "Year",
    "crop_year": "Year",
    "area": "Area",
    "cultivated_area": "Area",
    "production": "Production",
    "annual_rainfall": "Annual_Rainfall",
    "rainfall": "Annual_Rainfall",
    "fertilizer": "Fertilizer",
    "fertilizer_usage": "Fertilizer",
    "pesticide": "Pesticide",
    "pesticide_usage": "Pesticide",
    "temperature": "Temperature",
    "avg_temperature": "Temperature",
    "soil_ph": "Soil_pH",
    "ph": "Soil_pH",
    "nitrogen": "Nitrogen",
    "n": "Nitrogen",
    "phosphorus": "Phosphorus",
    "p": "Phosphorus",
    "potassium": "Potassium",
    "k": "Potassium",
    "yield": "Yield",
    "crop_yield": "Yield",
}

KNOWN_CATEGORICAL_FEATURES = ["State", "Crop", "Season"]
KNOWN_NUMERIC_FEATURES = [
    "Year",
    "Area",
    "Annual_Rainfall",
    "Fertilizer",
    "Pesticide",
    "Temperature",
    "Soil_pH",
    "Nitrogen",
    "Phosphorus",
    "Potassium",
]
OPTIONAL_ENVIRONMENTAL_FEATURES = [
    "Temperature",
    "Soil_pH",
    "Nitrogen",
    "Phosphorus",
    "Potassium",
]


@dataclass
class DatasetBundle:
    """Container for cleaned dataset, schema metadata, and inspection report."""

    df: pd.DataFrame
    categorical_features: list[str]
    numeric_features: list[str]
    active_raw_features: list[str]
    missing_optional_features: list[str]
    excluded_leakage_columns: list[str]
    inspection_report: dict[str, Any]


def canonicalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Normalize column names to canonical AgroPredict AI names where recognized."""
    renamed = {}
    for col in df.columns:
        key = str(col).strip().lower().replace(" ", "_")
        if key in COLUMN_ALIASES:
            renamed[col] = COLUMN_ALIASES[key]
        else:
            renamed[col] = str(col).strip()
    return df.rename(columns=renamed)


def load_raw_dataset(prefer_uploaded: bool = False) -> tuple[pd.DataFrame, str]:
    """Load raw dataset from uploaded CSV or Hugging Face parquet files."""
    if prefer_uploaded and UPLOADED_CSV_PATH.exists():
        df = pd.read_csv(UPLOADED_CSV_PATH)
        return df, f"Uploaded CSV ({UPLOADED_CSV_PATH.name})"

    if TRAIN_PARQUET_PATH.exists() and TEST_PARQUET_PATH.exists():
        train_df = pd.read_parquet(TRAIN_PARQUET_PATH)
        test_df = pd.read_parquet(TEST_PARQUET_PATH)
        combined = pd.concat([train_df, test_df], ignore_index=True)
        return combined, "Hugging Face: v8shanth/india-crop-yield-prediction (train + test parquet)"

    if UPLOADED_CSV_PATH.exists():
        df = pd.read_csv(UPLOADED_CSV_PATH)
        return df, f"Uploaded CSV ({UPLOADED_CSV_PATH.name})"

    raise FileNotFoundError(
        "No raw dataset found in data/raw/. Place train.parquet & test.parquet or upload a CSV dataset."
    )


def compute_iqr_outliers(series: pd.Series) -> dict[str, Any]:
    """Inspect outliers in a numeric column using the 1.5x IQR rule."""
    clean = pd.to_numeric(series, errors="coerce").dropna()
    if clean.empty:
        return {"count": 0, "percentage": 0.0, "lower_bound": None, "upper_bound": None}
    q1 = float(clean.quantile(0.25))
    q3 = float(clean.quantile(0.75))
    iqr = q3 - q1
    lower = q1 - 1.5 * iqr
    upper = q3 + 1.5 * iqr
    outlier_count = int(((clean < lower) | (clean > upper)).sum())
    return {
        "count": outlier_count,
        "percentage": round(100.0 * outlier_count / len(clean), 2),
        "lower_bound": round(lower, 4),
        "upper_bound": round(upper, 4),
    }


def inspect_and_clean_dataset(
    raw_df: pd.DataFrame,
    source_name: str = "Dataset",
    save_cleaned: bool = True,
) -> DatasetBundle:
    """Inspect schema, clean missing/duplicate rows, guard against leakage, and report stats."""
    df = canonicalize_columns(raw_df.copy())

    if TARGET_COLUMN not in df.columns:
        raise ValueError(f"Target column '{TARGET_COLUMN}' not found. Found columns: {list(df.columns)}")

    raw_rows = int(len(df))
    raw_columns = list(df.columns)
    missing_before = {col: int(val) for col, val in df.isna().sum().items()}
    exact_duplicates = int(df.duplicated().sum())

    # Strip whitespace in object/string columns
    for col in df.select_dtypes(include=["object", "string"]).columns:
        df[col] = df[col].astype(str).str.strip()
        df.loc[df[col].isin(["nan", "None", ""]), col] = np.nan

    # Remove exact duplicates
    if exact_duplicates > 0:
        df = df.drop_duplicates().reset_index(drop=True)

    # Drop rows with missing or negative target yield, or non-positive area if Area exists
    df[TARGET_COLUMN] = pd.to_numeric(df[TARGET_COLUMN], errors="coerce")
    df = df.dropna(subset=[TARGET_COLUMN])
    df = df[df[TARGET_COLUMN] >= 0]

    if "Area" in df.columns:
        df["Area"] = pd.to_numeric(df["Area"], errors="coerce")
        df = df[df["Area"].isna() | (df["Area"] > 0)]

    if "Year" in df.columns:
        df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
        df = df.dropna(subset=["Year"])
        df["Year"] = df["Year"].astype(int)

    # Coerce other numeric columns
    for col in KNOWN_NUMERIC_FEATURES:
        if col in df.columns and col != "Year":
            df[col] = pd.to_numeric(df[col], errors="coerce")

    # Impute any remaining missing categorical/numeric feature values cleanly for EDA
    categorical_features = [c for c in KNOWN_CATEGORICAL_FEATURES if c in df.columns]
    numeric_features = [c for c in KNOWN_NUMERIC_FEATURES if c in df.columns]

    for c in categorical_features:
        if df[c].isna().any():
            mode_val = df[c].mode(dropna=True)
            df[c] = df[c].fillna(mode_val.iloc[0] if not mode_val.empty else "Unknown")

    for c in numeric_features:
        if df[c].isna().any():
            df[c] = df[c].fillna(df[c].median())

    # Strictly identify and record leakage columns (e.g., Production)
    excluded_leakage = [c for c in ["Production"] if c in df.columns]

    # Outlier inspection (retained transparently; Coconut has high yield due to nuts/ha reporting)
    outlier_summary = {}
    for col in numeric_features + [TARGET_COLUMN]:
        outlier_summary[col] = compute_iqr_outliers(df[col])

    # Numeric statistical summary
    numeric_summary = {}
    for col in numeric_features + [TARGET_COLUMN]:
        s = df[col]
        numeric_summary[col] = {
            "min": round(float(s.min()), 4),
            "median": round(float(s.median()), 4),
            "mean": round(float(s.mean()), 4),
            "max": round(float(s.max()), 4),
            "std": round(float(s.std()), 4),
        }

    active_raw_features = categorical_features + numeric_features
    missing_optional = [f for f in OPTIONAL_ENVIRONMENTAL_FEATURES if f not in df.columns]

    # Persist cleaned dataset (keep Production in processed CSV ONLY for analytics display, never as ML input)
    df = df.reset_index(drop=True)
    if save_cleaned:
        CLEANED_DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(CLEANED_DATA_PATH, index=False)

    coconut_note = None
    if "Crop" in df.columns and "Coconut" in df["Crop"].values:
        coco_mean = float(df.loc[df["Crop"] == "Coconut", TARGET_COLUMN].mean())
        non_coco_mean = float(df.loc[df["Crop"] != "Coconut", TARGET_COLUMN].mean())
        coconut_note = (
            f"Note: 'Coconut' has a mean yield of {coco_mean:,.1f} (recorded in nuts/hectare in Indian DES statistics), "
            f"compared to {non_coco_mean:.2f} tonnes/hectare across all other crops."
        )

    inspection_report = {
        "source": source_name,
        "raw_rows": raw_rows,
        "cleaned_rows": int(len(df)),
        "raw_columns": raw_columns,
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_values_before_cleaning": missing_before,
        "duplicates_removed": exact_duplicates,
        "excluded_leakage_columns": excluded_leakage,
        "active_features": active_raw_features,
        "categorical_features": categorical_features,
        "numeric_features": numeric_features,
        "missing_optional_features": missing_optional,
        "outlier_inspection_iqr": outlier_summary,
        "numeric_summary": numeric_summary,
        "coconut_scale_note": coconut_note,
    }

    return DatasetBundle(
        df=df,
        categorical_features=categorical_features,
        numeric_features=numeric_features,
        active_raw_features=active_raw_features,
        missing_optional_features=missing_optional,
        excluded_leakage_columns=excluded_leakage,
        inspection_report=inspection_report,
    )


class AgriculturalFeatureEngineer(BaseEstimator, TransformerMixin):
    """Derives domain-specific agronomic intensity and scale features inside an sklearn Pipeline."""

    def __init__(self, base_numeric_features: list[str], categorical_features: list[str]):
        self.base_numeric_features = base_numeric_features
        self.categorical_features = categorical_features

    def fit(self, X: pd.DataFrame, y=None):
        df = X if isinstance(X, pd.DataFrame) else pd.DataFrame(X)
        self.min_year_ = int(df["Year"].min()) if "Year" in df.columns else 2000
        self.engineered_numeric_features_ = list(self.base_numeric_features)

        if "Area" in self.base_numeric_features:
            self.engineered_numeric_features_.append("Log_Area")
        if "Fertilizer" in self.base_numeric_features and "Area" in self.base_numeric_features:
            self.engineered_numeric_features_.extend(["Fertilizer_per_Area", "Log_Fertilizer"])
        elif "Fertilizer" in self.base_numeric_features:
            self.engineered_numeric_features_.append("Log_Fertilizer")

        if "Pesticide" in self.base_numeric_features and "Area" in self.base_numeric_features:
            self.engineered_numeric_features_.extend(["Pesticide_per_Area", "Log_Pesticide"])
        elif "Pesticide" in self.base_numeric_features:
            self.engineered_numeric_features_.append("Log_Pesticide")

        if "Annual_Rainfall" in self.base_numeric_features and "Fertilizer" in self.base_numeric_features and "Area" in self.base_numeric_features:
            self.engineered_numeric_features_.append("Rainfall_x_FertIntensity")

        if "Year" in self.base_numeric_features:
            self.engineered_numeric_features_.append("Years_Since_Start")

        self.output_columns_ = list(self.categorical_features) + self.engineered_numeric_features_
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = X.copy() if isinstance(X, pd.DataFrame) else pd.DataFrame(X)

        if "Area" in self.base_numeric_features:
            area = pd.to_numeric(df["Area"], errors="coerce").clip(lower=1e-6)
            df["Log_Area"] = np.log1p(area)
        else:
            area = None

        if "Fertilizer" in self.base_numeric_features:
            fert = pd.to_numeric(df["Fertilizer"], errors="coerce").clip(lower=0.0)
            df["Log_Fertilizer"] = np.log1p(fert)
            if area is not None:
                df["Fertilizer_per_Area"] = fert / area

        if "Pesticide" in self.base_numeric_features:
            pest = pd.to_numeric(df["Pesticide"], errors="coerce").clip(lower=0.0)
            df["Log_Pesticide"] = np.log1p(pest)
            if area is not None:
                df["Pesticide_per_Area"] = pest / area

        if (
            "Annual_Rainfall" in self.base_numeric_features
            and "Fertilizer_per_Area" in df.columns
        ):
            rain = pd.to_numeric(df["Annual_Rainfall"], errors="coerce").clip(lower=0.0)
            df["Rainfall_x_FertIntensity"] = rain * df["Fertilizer_per_Area"]

        if "Year" in self.base_numeric_features:
            year = pd.to_numeric(df["Year"], errors="coerce")
            df["Years_Since_Start"] = year - self.min_year_

        return df[self.output_columns_]


def build_preprocessor(
    categorical_features: list[str],
    engineered_numeric_features: list[str],
    scale_numeric: bool = True,
) -> ColumnTransformer:
    """Create a scikit-learn ColumnTransformer for categorical encoding and numeric scaling."""
    cat_steps = [
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ]
    cat_pipe = Pipeline(steps=cat_steps)

    num_steps: list[tuple[str, Any]] = [("imputer", SimpleImputer(strategy="median"))]
    if scale_numeric:
        num_steps.append(("scaler", StandardScaler()))
    num_pipe = Pipeline(steps=num_steps)

    return ColumnTransformer(
        transformers=[
            ("categorical", cat_pipe, categorical_features),
            ("numeric", num_pipe, engineered_numeric_features),
        ],
        remainder="drop",
    )


def split_train_test(
    df: pd.DataFrame,
    active_features: list[str],
    target_col: str = TARGET_COLUMN,
    test_ratio: float = 0.2,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series, dict[str, Any]]:
    """Split dataset chronologically by Year when supported, falling back to random split."""
    if "Year" in df.columns and df["Year"].nunique() >= 5:
        years = sorted(df["Year"].unique())
        # Choose a cutoff year such that holdout test set is closest to ~20% of data
        total_rows = len(df)
        best_cutoff = years[-1]
        best_diff = float("inf")
        for idx in range(1, len(years)):
            cutoff = years[idx]
            test_count = int((df["Year"] >= cutoff).sum())
            ratio = test_count / total_rows
            if 0.12 <= ratio <= 0.35 and abs(ratio - test_ratio) < best_diff:
                best_diff = abs(ratio - test_ratio)
                best_cutoff = cutoff

        train_mask = df["Year"] < best_cutoff
        test_mask = df["Year"] >= best_cutoff
        if train_mask.sum() > 0 and test_mask.sum() > 0:
            X_train = df.loc[train_mask, active_features].copy()
            X_test = df.loc[test_mask, active_features].copy()
            y_train = df.loc[train_mask, target_col].copy()
            y_test = df.loc[test_mask, target_col].copy()
            split_info = {
                "strategy": "Chronological Year-Based Validation Split",
                "train_years": f"{int(df.loc[train_mask, 'Year'].min())}–{int(df.loc[train_mask, 'Year'].max())}",
                "test_years": f"{int(df.loc[test_mask, 'Year'].min())}–{int(df.loc[test_mask, 'Year'].max())}",
                "cutoff_year": int(best_cutoff),
                "train_samples": int(len(X_train)),
                "test_samples": int(len(X_test)),
                "test_ratio": round(len(X_test) / total_rows, 4),
            }
            return X_train, X_test, y_train, y_test, split_info

    X = df[active_features].copy()
    y = df[target_col].copy()
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_ratio, random_state=42
    )
    split_info = {
        "strategy": "Random Stratified/Holdout Split",
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "test_ratio": round(len(X_test) / len(df), 4),
    }
    return X_train, X_test, y_train, y_test, split_info
