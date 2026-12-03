import csv
import io

from pydantic import BaseModel, ValidationError

from app.models import WorkoutCreate


class RowError(BaseModel):
    row: int
    message: str

class ParseResult(BaseModel):
    workouts: list[WorkoutCreate]
    errors: list[RowError]

def parse_workouts_csv(text: str) -> ParseResult:
    workouts: list[WorkoutCreate] = []
    errors: list[RowError] = []

    reader = csv.DictReader(io.StringIO(text))
    # Row 1 is the header, so data starts at row 2.
    for row_number, row in enumerate(reader, start=2):
        # Empty cells become None so optional fields work.
        cleaned = {key: (value or "").strip() or None for key, value in row.items()}
        try:
            workouts.append(
                WorkoutCreate(
                    workout_date=cleaned.get("date"),
                    activity_type=cleaned.get("activity_type"),
                    duration_min=cleaned.get("duration_min"),
                    distance=cleaned.get("distance"),
                    distance_unit=cleaned.get("distance_unit"),
                    avg_hr=cleaned.get("avg_hr"),
                )
            )
        except ValidationError as exc:
            message = "; ".join(
                f"{'.'.join(str(part) for part in err['loc']) or 'row'}: {err['msg']}"
                for err in exc.errors()
            )
            errors.append(RowError(row=row_number, message=message))

    return ParseResult(workouts=workouts, errors=errors)