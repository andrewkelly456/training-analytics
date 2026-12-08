from __future__ import annotations

from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Attr, Key

from app.models import Workout

USER_PK = "USER#demo"


class DynamoDbWorkoutRepository:
    def __init__(self, table_name: str) -> None:
        self._table = boto3.resource("dynamodb").Table(table_name)

    def add(self, workout: Workout) -> None:
        item = {
            "pk": USER_PK,
            "sk": f"{workout.workout_date.isoformat()}#{workout.id}",
            "id": workout.id,
            "workout_date": workout.workout_date.isoformat(),
            "activity_type": workout.activity_type,
            "duration_min": Decimal(str(workout.duration_min)),
        }
        if workout.distance is not None:
            item["distance"] = Decimal(str(workout.distance))
            item["distance_unit"] = workout.distance_unit
        if workout.avg_hr is not None:
            item["avg_hr"] = workout.avg_hr
        self._table.put_item(Item=item)

    def get(self, workout_id: str) -> Workout | None:
        items = self._query_all(
            KeyConditionExpression=Key("pk").eq(USER_PK),
            FilterExpression=Attr("id").eq(workout_id),
        )
        return self._to_workout(items[0]) if items else None

    def list(self) -> list[Workout]:
        items = self._query_all(KeyConditionExpression=Key("pk").eq(USER_PK))
        return [self._to_workout(item) for item in items]

    def _query_all(self, **kwargs) -> list[dict]:
        items: list[dict] = []
        while True:
            response = self._table.query(**kwargs)
            items.extend(response["Items"])
            last_key = response.get("LastEvaluatedKey")
            if not last_key:
                return items
            kwargs["ExclusiveStartKey"] = last_key

    @staticmethod
    def _to_workout(item: dict) -> Workout:
        return Workout(
            id=item["id"],
            workout_date=item["workout_date"],
            activity_type=item["activity_type"],
            duration_min=float(item["duration_min"]),
            distance=float(item["distance"]) if "distance" in item else None,
            distance_unit=item.get("distance_unit"),
            avg_hr=int(item["avg_hr"]) if "avg_hr" in item else None,
        )
