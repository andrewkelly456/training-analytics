from typing import Protocol

import boto3
from botocore.exceptions import ClientError

CURRENT_CSV_KEY = "current/workouts.csv"


class CsvStore(Protocol):
    def load(self) -> str | None: ...

    def save(self, text: str) -> None: ...


class InMemoryCsvStore:
    """Used locally and in tests: keeps the CSV in memory and needs no AWS."""

    def __init__(self) -> None:
        self._text: str | None = None

    def load(self) -> str | None:
        return self._text

    def save(self, text: str) -> None:
        self._text = text

    def clear(self) -> None:
        self._text = None


class S3CsvStore:
    """Keeps the one current CSV as a single S3 object that each save replaces."""

    def __init__(self, bucket_name: str) -> None:
        self._bucket_name = bucket_name
        self._client = boto3.client("s3")

    def load(self) -> str | None:
        try:
            response = self._client.get_object(
                Bucket=self._bucket_name, Key=CURRENT_CSV_KEY
            )
        except ClientError as error:
            if error.response["Error"]["Code"] in ("NoSuchKey", "404"):
                return None
            raise
        return response["Body"].read().decode("utf-8")

    def save(self, text: str) -> None:
        self._client.put_object(
            Bucket=self._bucket_name,
            Key=CURRENT_CSV_KEY,
            Body=text.encode("utf-8"),
            ContentType="text/csv; charset=utf-8",
        )
