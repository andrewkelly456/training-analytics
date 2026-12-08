import datetime as dt
from typing import Protocol
from uuid import uuid4

import boto3


class UploadStore(Protocol):
    def save(self, content: bytes) -> str | None: ...


class NullUploadStore:
    """Used locally and in tests: keeps nothing and needs no AWS."""

    def save(self, content: bytes) -> str | None:
        return None


class S3UploadStore:
    def __init__(self, bucket_name: str) -> None:
        self._bucket_name = bucket_name
        self._client = boto3.client("s3")

    def save(self, content: bytes) -> str | None:
        # The key never uses the client's filename: a timestamp plus a random
        # id is unique and safe from odd characters or path tricks.
        timestamp = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H-%M-%SZ")
        key = f"uploads/{timestamp}-{uuid4()}.csv"
        self._client.put_object(
            Bucket=self._bucket_name,
            Key=key,
            Body=content,
            ContentType="text/csv",
        )
        return key
