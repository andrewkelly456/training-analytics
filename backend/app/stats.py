import datetime as dt
from collections import defaultdict

from pydantic import BaseModel

from app.models import Workout

YARDS_PER_MILE = 1760


class WeeklySummary(BaseModel):
    week_start: dt.date
    total_minutes: float
    total_miles: float
    sessions: int
    minutes_by_activity: dict[str, float]


def week_start(day: dt.date) -> dt.date:
    """Return the Monday of the week containing `day`."""
    return day - dt.timedelta(days=day.weekday())


def distance_in_miles(workout: Workout) -> float:
    """Return the workout's distance in miles (0 if it has none)."""
    if workout.distance is None:
        return 0.0
    if workout.distance_unit == "yd":
        return workout.distance / YARDS_PER_MILE
    return workout.distance


def weekly_summary(workouts: list[Workout]) -> list[WeeklySummary]:
    """Group workouts by week (Monday start), including empty weeks in between."""
    if not workouts:
        return []

    buckets: dict[dt.date, list[Workout]] = defaultdict(list)
    for workout in workouts:
        buckets[week_start(workout.workout_date)].append(workout)

    summaries: list[WeeklySummary] = []
    current = min(buckets)
    last = max(buckets)
    while current <= last:
        week_workouts = buckets.get(current, [])
        by_activity: dict[str, float] = defaultdict(float)
        for workout in week_workouts:
            by_activity[workout.activity_type.lower()] += workout.duration_min

        summaries.append(
            WeeklySummary(
                week_start=current,
                total_minutes=sum(by_activity.values()),
                total_miles=round(sum(distance_in_miles(w) for w in week_workouts), 2),
                sessions=len(week_workouts),
                minutes_by_activity=dict(by_activity),
            )
        )
        current += dt.timedelta(days=7)

    return summaries