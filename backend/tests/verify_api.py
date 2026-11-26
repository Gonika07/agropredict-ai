"""End-to-end API and SQLite verification test suite for AgroPredict AI."""

import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE_URL = "http://127.0.0.1:8000"


def get_json(path: str):
    with urllib.request.urlopen(f"{BASE_URL}{path}", timeout=10) as resp:
        assert resp.status == 200, f"{path} returned {resp.status}"
        return json.loads(resp.read().decode("utf-8"))


def post_json(path: str, payload: dict):
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        assert resp.status == 200, f"{path} returned {resp.status}"
        return json.loads(resp.read().decode("utf-8"))


def main():
    root_dir = Path(__file__).resolve().parents[2]
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "backend.app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
        ],
        cwd=str(root_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        ready = False
        for _ in range(30):
            try:
                health = get_json("/api/health")
                if health.get("status") == "healthy":
                    ready = True
                    break
            except Exception:
                time.sleep(0.5)
        assert ready, f"FastAPI server did not become ready in time. stderr={proc.stderr.read().decode(errors='ignore')}"
        print("1. HEALTH:", health)

        stats = get_json("/api/dashboard/stats")
        assert stats["total_records"] == 21750
        assert stats["num_crops"] == 62
        assert stats["states_covered"] == 31
        print("2. STATS:", stats["total_records"], "records,", stats["best_model"])

        analytics = get_json("/api/dashboard/analytics?state=Punjab&season=Kharif")
        assert analytics["filtered_count"] > 0
        assert len(analytics["crop_yield_comparison"]) > 0
        assert len(analytics["historical_yield_trend"]) > 0
        print("3. ANALYTICS (Punjab/Kharif): filtered_count =", analytics["filtered_count"])

        perf = get_json("/api/models/performance")
        assert len(perf["models"]) == 3
        print("4. MODELS:", [(m["algorithm"], m["metrics"]["r2"]) for m in perf["models"]])

        fi = get_json("/api/models/feature-importance")
        assert len(fi["grouped_importance"]) > 0
        print("5. FEATURE IMPORTANCE top 3:", [(x["feature"], x["importance_pct"]) for x in fi["grouped_importance"][:3]])

        pred1 = post_json(
            "/api/predict",
            {
                "state": "Punjab",
                "crop": "Rice",
                "season": "Kharif",
                "year": 2024,
                "area": 3100000,
                "annual_rainfall": 620,
                "fertilizer": 460000000,
                "pesticide": 850000,
            },
        )
        assert pred1["predicted_yield"] > 0
        assert abs(pred1["estimated_production"] - pred1["predicted_yield"] * 3100000) < 1.0
        print("6. PREDICT (Best Model):", pred1["predicted_yield"], pred1["yield_unit"], "ID=", pred1["prediction_id"])

        pred2 = post_json(
            "/api/predict",
            {
                "state": "Uttar Pradesh",
                "crop": "Wheat",
                "season": "Rabi",
                "year": 2024,
                "area": 9700000,
                "annual_rainfall": 880,
                "fertilizer": 1450000000,
                "pesticide": 2500000,
                "model_name": "Random Forest Regressor",
            },
        )
        print("7. PREDICT (RF):", pred2["predicted_yield"], pred2["yield_unit"], "ID=", pred2["prediction_id"])

        history = get_json("/api/history?q=Punjab")
        assert any(r["id"] == pred1["prediction_id"] for r in history)
        print("8. HISTORY count for Punjab:", len(history))

        with urllib.request.urlopen(f"{BASE_URL}/api/history/export", timeout=10) as resp:
            csv_lines = resp.read().decode("utf-8").strip().splitlines()
        assert len(csv_lines) >= 2
        print("9. HISTORY CSV EXPORT lines:", len(csv_lines))

        del_req = urllib.request.Request(
            f"{BASE_URL}/api/history/{pred2['prediction_id']}", method="DELETE"
        )
        with urllib.request.urlopen(del_req, timeout=10) as resp:
            del_res = json.loads(resp.read().decode("utf-8"))
        assert del_res["status"] == "deleted"
        print("10. DELETE HISTORY:", del_res)

        print("\nALL API + ML + SQLITE VERIFICATION CHECKS PASSED!")
    finally:
        proc.terminate()
        proc.wait(timeout=5)


if __name__ == "__main__":
    main()
