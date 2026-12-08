import pytest
from fastapi.testclient import TestClient

from app import main
from app.main import app

client = TestClient(app)

@pytest.fixture(autouse=True)
def clear_storage():
    main.repo.clear()

def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_create_and_get_workout():
    payload = {
        "workout_date": "2026-12-01",
        "activity_type": "run",
        "duration_min": 45,
        "distance": 6.2,
        "distance_unit": "mi",
    }

    created = client.post("/workouts", json=payload)
    assert created.status_code == 201
    workout_id = created.json()["id"]

    fetched = client.get(f"/workouts/{workout_id}")
    assert fetched.status_code == 200
    assert fetched.json()["activity_type"] == "run"

def test_get_missing_workout_returns_404():
    response = client.get("/workouts/nope")

    assert response.status_code == 404

def test_negative_duration_returns_422():
    payload = {
        "workout_date": "2026-12-01",
        "activity_type": "run",
        "duration_min": -5,
    }

    response = client.post("/workouts", json=payload)

    assert response.status_code == 422

def test_upload_csv_imports_good_rows_and_reports_bad_ones():
    csv_bytes = (
        "date,activity_type,duration_min,distance,distance_unit,avg_hr\n"
        "2026-11-24,run,45,5.1,mi,152\n"
        "2026-11-30,run,-10,2.0,mi,150\n"
    ).encode()

    response = client.post(
        "/workouts/upload",
        files={"file": ("workouts.csv", csv_bytes, "text/csv")},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["imported"] == 1
    assert body["failed"] == 1
    assert body["errors"][0]["row"] == 3
    assert len(client.get("/workouts").json()) == 1

def test_weekly_stats_summarizes_workouts():
    client.post(
        "/workouts",
        json={
            "workout_date": "2026-11-30",
            "activity_type": "run",
            "duration_min": 45,
            "distance": 5,
            "distance_unit": "mi",
        },
    )
    client.post(
        "/workouts",
        json={
            "workout_date": "2026-12-01",
            "activity_type": "bike",
            "duration_min": 90,
            "distance": 20,
            "distance_unit": "mi",
        },
    )

    response = client.get("/stats/weekly")

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["week_start"] == "2026-11-30"
    assert body[0]["total_minutes"] == 135
    assert body[0]["total_miles"] == 25
    assert body[0]["minutes_by_activity"] == {"run": 45, "bike": 90}

def test_weekly_stats_is_empty_with_no_workouts():
    response = client.get("/stats/weekly")

    assert response.status_code == 200
    assert response.json() == []


class FakeUploadStore:
    def __init__(self):
        self.saved = []

    def save(self, content):
        self.saved.append(content)
        return "uploads/fake.csv"


def test_upload_saves_the_raw_file_to_the_upload_store(monkeypatch):
    fake_store = FakeUploadStore()
    monkeypatch.setattr(main, "upload_store", fake_store)
    csv_bytes = (
        "date,activity_type,duration_min,distance,distance_unit,avg_hr\n"
        "2026-11-24,run,45,5.1,mi,152\n"
        "2026-11-30,run,-10,2.0,mi,150\n"
    ).encode()

    response = client.post(
        "/workouts/upload",
        files={"file": ("workouts.csv", csv_bytes, "text/csv")},
    )

    assert response.status_code == 200
    assert response.json()["source_key"] == "uploads/fake.csv"
    # The raw file is kept even though one row was bad.
    assert fake_store.saved == [csv_bytes]


def test_cors_allows_the_local_frontend_origin():
    response = client.options(
        "/workouts",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_does_not_allow_unknown_origins():
    response = client.options(
        "/workouts",
        headers={
            "Origin": "http://evil.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert "access-control-allow-origin" not in response.headers