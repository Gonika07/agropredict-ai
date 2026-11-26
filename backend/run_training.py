"""Reproducible CLI script to inspect data, run EDA, train all 3 models, and save artifacts."""

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.ml.train import train_and_evaluate_all


def main() -> None:
    print("Starting AgroPredict AI reproducible ML training pipeline...")
    metadata = train_and_evaluate_all(prefer_uploaded=False)
    print(f"\nDataset Source : {metadata['dataset_source']}")
    print(f"Total Records  : {metadata['dataset_records']:,}")
    print(f"Split Strategy : {metadata['split_info']}")
    print(f"Active Features: {metadata['active_features']}")
    print(f"Engineered     : {metadata['engineered_features']}")
    print("\nValidation Performance Comparison:")
    print(f"{'Algorithm':<28} {'MAE':>10} {'MSE':>14} {'RMSE':>10} {'R2':>10}")
    print("-" * 76)
    for m in metadata["models"]:
        met = m["metrics"]
        print(
            f"{m['algorithm']:<28} {met['mae']:>10.4f} {met['mse']:>14.4f} {met['rmse']:>10.4f} {met['r2']:>10.6f}"
        )
    print(f"\nSelected Best Model: {metadata['best_model']}")
    print("Artifacts saved in models/ and data/processed/.")


if __name__ == "__main__":
    main()
