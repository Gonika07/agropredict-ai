# Machine Learning Pipeline — AgroPredict AI 2.0

## Dataset
- **Source:** `v8shanth/india-crop-yield-prediction` (HuggingFace)
- **Splits:** `train.parquet` (17,400 rows), `test.parquet` (4,350 rows)
- **Target:** `Yield` (tonnes per hectare)
- **Leakage Prevention:** `Production` is strictly excluded from features because `Yield = Production / Area`.

## Preprocessing
- **Categorical (`State`, `Crop`, `Season`):** `OneHotEncoder(handle_unknown="ignore")`
- **Numerical (`Year`, `Area`, `Annual_Rainfall`, `Fertilizer`, `Pesticide`):** `StandardScaler()`

## Measured Model Evaluation
| Algorithm | Validation RMSE | Held-Out Test R² |
|---|---|---|
| Linear Regression | 376.1288 | 0.8290 |
| Decision Tree Regressor | 169.8705 | 0.9822 |
| **Random Forest Regressor** | **160.1538** | **0.9878** |

**Best Model Selected (by lowest Validation RMSE):** `Random Forest Regressor`
