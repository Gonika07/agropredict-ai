"""Central configuration and filesystem paths for AgroPredict AI."""

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
MODELS_DIR = BASE_DIR / "models"
DB_PATH = DATA_DIR / "agropredict.db"

TRAIN_PARQUET_PATH = RAW_DATA_DIR / "train.parquet"
TEST_PARQUET_PATH = RAW_DATA_DIR / "test.parquet"
UPLOADED_CSV_PATH = RAW_DATA_DIR / "uploaded_dataset.csv"
CLEANED_DATA_PATH = PROCESSED_DATA_DIR / "cleaned_crop_yield.csv"
EDA_SUMMARY_PATH = PROCESSED_DATA_DIR / "eda_summary.json"
MODEL_METADATA_PATH = MODELS_DIR / "model_metadata.json"

DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

# Columns that can never be used as input features because they leak the target
LEAKAGE_COLUMNS = {"production", "Production", "yield_check"}
TARGET_COLUMN = "Yield"

MODEL_FILE_MAP = {
    "Linear Regression": "linear_regression_pipeline.joblib",
    "Decision Tree Regressor": "decision_tree_pipeline.joblib",
    "Random Forest Regressor": "random_forest_pipeline.joblib",
}

for _dir in (RAW_DATA_DIR, PROCESSED_DATA_DIR, MODELS_DIR):
    _dir.mkdir(parents=True, exist_ok=True)
