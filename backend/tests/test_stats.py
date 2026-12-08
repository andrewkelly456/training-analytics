import datetime as dt

import pytest

from app.models import Workout
from app.stats import distance_in_miles, week_start, weekly_summary


def make(
    day: str,
    activity: str = "run",
    minutes: float = 30,
    distance: float | None = None,
    unit: str | None = None,
) -> Workout:
    return Workout(
        workout_date=day,
        activity_type=activity,
        duration_min=minutes,
        distance=distance,
        distance_unit=unit,
    )


def test_week_start_is_the_monday():
    thursday = dt.date(2026, 12, 3)
    sunday = dt.date(2026, 12, 6)

    assert week_start(thursday) == dt.date(2026, 11, 30)
    assert week_start(sunday) == dt.date(2026, 11, 30)


def test_workouts_in_the_same_week_are_summed():
    result = weekly_summary([make("2026-11-30", "run", 45), make("2026-12-06", "bike", 90)])

    assert len(result) == 1
    week = result[0]
    assert week.week_start == dt.date(2026, 11, 30)
    assert week.total_minutes == 135
    assert week.sessions == 2
    assert week.minutes_by_activity == {"run": 45, "bike": 90}


def test_activity_names_are_case_insensitive():
    result = weekly_summary([make("2026-11-30", "Run", 20), make("2026-12-01", "run", 25)])

    assert result[0].minutes_by_activity == {"run": 45}


def test_no_workouts_returns_empty_list():
    assert weekly_summary([]) == []


def test_empty_weeks_between_workouts_are_filled_with_zero():
    result = weekly_summary([make("2026-11-02"), make("2026-11-17")])

    assert [w.week_start.isoformat() for w in result] == [
        "2026-11-02",
        "2026-11-09",
        "2026-11-16",
    ]
    assert result[1].total_minutes == 0
    assert result[1].sessions == 0
    assert result[1].total_miles == 0


def test_distance_in_miles_converts_yards():
    swim = make("2026-12-01", "swim", 40, 1760, "yd")

    assert distance_in_miles(swim) == pytest.approx(1.0)


def test_distance_in_miles_passes_miles_through():
    run = make("2026-12-01", "run", 45, 5.1, "mi")

    assert distance_in_miles(run) == pytest.approx(5.1)


def test_distance_in_miles_is_zero_without_distance():
    assert distance_in_miles(make("2026-12-01")) == 0.0


def test_weekly_total_miles_mixes_miles_and_yards():
    result = weekly_summary(
        [
            make("2026-11-30", "run", 45, 5.1, "mi"),
            make("2026-12-01", "swim", 40, 1800, "yd"),
            make("2026-12-02", "bike", 60),
        ]
    )

    assert result[0].total_miles == 6.12