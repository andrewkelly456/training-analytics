import boto3
import pytest
from moto import mock_aws

from app.dynamo_repository import DynamoDbWorkoutRepository
from app.models import Workout

TABLE_NAME = "workouts-test"


@pytest.fixture
def repo(monkeypatch):
    # Fake credentials so these tests can never use your real AWS keys.
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")

    with mock_aws():
        boto3.resource("dynamodb").create_table(
            TableName=TABLE_NAME,
            KeySchema=[
                {"AttributeName": "pk", "KeyType": "HASH"},
                {"AttributeName": "sk", "KeyType": "RANGE"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "pk", "AttributeType": "S"},
                {"AttributeName": "sk", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        yield DynamoDbWorkoutRepository(TABLE_NAME)


def make_workout(**overrides) -> Workout:
    data = {
        "workout_date": "2026-12-01",
        "activity_type": "run",
        "duration_min": 45.5,
        "distance": 6.2,
        "distance_unit": "mi",
        "avg_hr": 150,
    }
    data.update(overrides)
    return Workout(**data)


def test_add_then_get_round_trips_all_fields(repo):
    workout = make_workout()

    repo.add(workout)

    assert repo.get(workout.id) == workout


def test_optional_fields_stay_none(repo):
    workout = make_workout(distance=None, distance_unit=None, avg_hr=None)

    repo.add(workout)
    fetched = repo.get(workout.id)

    assert fetched.distance is None
    assert fetched.distance_unit is None
    assert fetched.avg_hr is None


def test_get_missing_workout_returns_none(repo):
    assert repo.get("nope") is None


def test_list_returns_workouts_sorted_by_date(repo):
    repo.add(make_workout(workout_date="2026-12-05"))
    repo.add(make_workout(workout_date="2026-11-20"))

    dates = [w.workout_date.isoformat() for w in repo.list()]

    assert dates == ["2026-11-20", "2026-12-05"]