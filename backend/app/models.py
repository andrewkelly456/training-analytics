import datetime as dt
from uuid import uuid4

from pydantic import BaseModel, Field


class WorkoutCreate(BaseModel):
    workout_date: dt.date
    activity_type: str = Field(min_length=1)
    duration_min: float = Field(gt=0)
    distance_km: float | None = Field(default=None, ge=0)
    avg_hr: int | None = Field(default=None, gt=0, lt=250)


class Workout(WorkoutCreate):
    id: str = Field(default_factory=lambda: str(uuid4()))