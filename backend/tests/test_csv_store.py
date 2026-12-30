import boto3
import pytest
from fastapi.testclient import TestClient
from moto import mock_aws

from app import main
from app.csv_store import CURRENT_CSV_KEY, InMemoryCsvStore, S3CsvStore

BUCKET = "test-bucket"
KEY = "secret-test-key"
HEADER = "date,activity_type,duration_min,distance,distance_unit,avg_hr\n"
GOOD_CSV = HEADER + "2026-12-28,run,45,4,mi,148\n"

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def fresh_csv_store(monkeypatch):
    monkeypatch.setenv("UPLOAD_KEY", KEY)
    main.csv_store.clear()


@pytest.fixture
def s3_store(monkeypatch):
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")

    with mock_aws():
        s3 = boto3.client("s3")
        s3.create_bucket(Bucket=BUCKET)
        yield S3CsvStore(BUCKET), s3


def test_get_returns_404_before_anything_is_saved():
    assert client.get("/csv").status_code == 404


def test_put_then_get_returns_the_saved_csv():
    saved = client.put("/csv", content=GOOD_CSV, headers={"X-Upload-Key": KEY})
    assert saved.status_code == 200
    assert saved.json() == {"imported": 1, "failed": 0}

    fetched = client.get("/csv")
    assert fetched.status_code == 200
    assert fetched.text == GOOD_CSV
    assert fetched.headers["cache-control"] == "no-store"


def test_put_replaces_the_previous_csv():
    second = GOOD_CSV + "2026-12-29,swim,40,1500,yd,\n"
    client.put("/csv", content=GOOD_CSV, headers={"X-Upload-Key": KEY})
    client.put("/csv", content=second, headers={"X-Upload-Key": KEY})

    assert client.get("/csv").text == second


def test_put_without_key_is_rejected_and_saves_nothing():
    response = client.put("/csv", content=GOOD_CSV)

    assert response.status_code == 401
    assert client.get("/csv").status_code == 404


def test_put_with_wrong_key_is_rejected():
    response = client.put("/csv", content=GOOD_CSV, headers={"X-Upload-Key": "nope"})

    assert response.status_code == 401


def test_put_is_disabled_when_no_key_is_configured(monkeypatch):
    monkeypatch.delenv("UPLOAD_KEY")

    response = client.put("/csv", content=GOOD_CSV, headers={"X-Upload-Key": KEY})

    assert response.status_code == 503


def test_put_with_no_valid_rows_does_not_wipe_existing_data():
    client.put("/csv", content=GOOD_CSV, headers={"X-Upload-Key": KEY})

    response = client.put("/csv", content=HEADER, headers={"X-Upload-Key": KEY})

    assert response.status_code == 400
    assert client.get("/csv").text == GOOD_CSV


def test_put_counts_bad_rows_but_still_saves_good_ones():
    mixed = GOOD_CSV + "2026-12-29,run,-5,3,mi,\n"

    response = client.put("/csv", content=mixed, headers={"X-Upload-Key": KEY})

    assert response.json() == {"imported": 1, "failed": 1}


def test_put_rejects_oversized_files():
    big = GOOD_CSV + "x" * (main.MAX_CSV_BYTES + 1)

    response = client.put("/csv", content=big, headers={"X-Upload-Key": KEY})

    assert response.status_code == 413


def test_in_memory_store_round_trip():
    store = InMemoryCsvStore()
    assert store.load() is None
    store.save("abc")
    assert store.load() == "abc"


def test_s3_store_returns_none_when_nothing_saved(s3_store):
    store, _ = s3_store

    assert store.load() is None


def test_s3_store_replaces_a_single_object(s3_store):
    store, s3 = s3_store

    store.save("first")
    store.save("second")

    assert store.load() == "second"
    keys = [o["Key"] for o in s3.list_objects_v2(Bucket=BUCKET)["Contents"]]
    assert keys == [CURRENT_CSV_KEY]


def test_local_store_starts_with_the_sample_data():
    text = main.create_csv_store().load()

    assert text is not None
    assert text.startswith("date,activity_type")
    assert main.parse_workouts_csv(text).workouts
