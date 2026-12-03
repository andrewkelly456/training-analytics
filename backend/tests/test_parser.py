from app.parser import parse_workouts_csv

HEADER = "date,activity_type,duration_min,distance,distance_unit,avg_hr\n"

def test_valid_row_is_parsed():
    result = parse_workouts_csv(HEADER + "2026-11-24,run,45,5.1,mi,152\n")

    assert result.errors == []
    assert len(result.workouts) == 1
    workout = result.workouts[0]
    assert workout.activity_type == "run"
    assert workout.duration_min == 45
    assert workout.distance == 5.1
    assert workout.distance_unit == "mi"
    assert workout.avg_hr == 152

def test_empty_heart_rate_becomes_none():
    result = parse_workouts_csv(HEADER + "2026-11-26,swim,40,1800,yd,\n")

    assert result.errors == []
    assert result.workouts[0].avg_hr is None

def test_negative_duration_is_reported_with_row_number():
    csv_text = (
        HEADER
        + "2026-11-24,run,45,5.1,mi,152\n"
        + "2026-11-30,run,-10,2.0,mi,150\n"
    )

    result = parse_workouts_csv(csv_text)

    assert len(result.workouts) == 1
    assert len(result.errors) == 1
    assert result.errors[0].row == 3
    assert "duration_min" in result.errors[0].message

def test_distance_without_unit_is_rejected():
    result = parse_workouts_csv(HEADER + "2026-11-24,run,45,5.1,,152\n")

    assert result.workouts == []
    assert len(result.errors) == 1