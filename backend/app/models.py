import datetime as dt
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator


class WorkoutCreate(BaseModel):
    workout_date: dt.date
    activity_type: str = Field(min_length=1)
    duration_min: float = Field(gt=0)
    distance: float | None = Field(default=None, ge=0)
    distance_unit: Literal["mi", "yd"] | None = None
    avg_hr: int | None = Field(default=None, gt=0, lt=250)

    @model_validator(mode="after")
    def unit_required_with_distance(self):
        if self.distance is not None and self.distance_unit is None:
            raise ValueError("distance_unit is required when distance is provided")
        return self

class Workout(WorkoutCreate):
    id: str = Field(default_factory=lambda: str(uuid4()))