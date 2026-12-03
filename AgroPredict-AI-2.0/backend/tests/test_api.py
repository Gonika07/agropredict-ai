from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_auth_and_prediction_flow():
    # Register a unique test user
    import uuid
    email = f"farmer_{uuid.uuid4().hex[:8]}@example.com"
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Test Farmer", "password": "StrongPassword123"},
    )
    assert reg_res.status_code == 201, reg_res.text
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Me endpoint
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == email

    # Predict yield using real trained model
    pred_res = client.post(
        "/api/v1/predictions/yield",
        headers=headers,
        json={
            "state": "Madhya Pradesh",
            "crop": "Rice",
            "season": "Kharif",
            "year": 2024,
            "area": 100.0,
            "annual_rainfall": 1100.0,
            "fertilizer": 15000.0,
            "pesticide": 300.0,
        },
    )
    assert pred_res.status_code == 201, pred_res.text
    pred_data = pred_res.json()
    assert pred_data["predicted_yield"] >= 0
    assert pred_data["estimated_production"] == round(pred_data["predicted_yield"] * 100.0, 4)

    # Prediction history
    hist_res = client.get("/api/v1/predictions/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()) >= 1

    # Model performance & feature importance
    perf_res = client.get("/api/v1/models/performance")
    assert perf_res.status_code == 200
    assert len(perf_res.json()["evaluation_results"]) == 3

    fi_res = client.get("/api/v1/models/feature-importance")
    assert fi_res.status_code == 200
    assert len(fi_res.json()["feature_importances"]) > 0

    # Dashboard stats
    dash_res = client.get("/api/v1/dashboard/stats", headers=headers)
    assert dash_res.status_code == 200
    assert dash_res.json()["total_predictions"] >= 1
