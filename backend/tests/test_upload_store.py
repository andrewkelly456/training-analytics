import boto3
import pytest
from moto import mock_aws

from app.upload_store import NullUploadStore, S3UploadStore

BUCKET = "test-bucket"


@pytest.fixture
def s3_store(monkeypatch):
    # Fake credentials so these tests can never use your real AWS keys.
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")

    with mock_aws():
        client = boto3.client("s3")
        client.create_bucket(Bucket=BUCKET)
        yield S3UploadStore(BUCKET), client


def test_s3_store_saves_raw_bytes_under_uploads_prefix(s3_store):
    store, client = s3_store
    content = b"date,activity_type\n2026-12-01,run\n"

    key = store.save(content)

    assert key.startswith("uploads/")
    assert key.endswith(".csv")
    stored = client.get_object(Bucket=BUCKET, Key=key)["Body"].read()
    assert stored == content


def test_s3_store_keys_are_unique(s3_store):
    store, _ = s3_store

    assert store.save(b"same") != store.save(b"same")


def test_null_store_keeps_nothing():
    assert NullUploadStore().save(b"anything") is None
