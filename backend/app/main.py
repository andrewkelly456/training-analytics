from fastapi import FastAPI, HTTPException, UploadFile
from pydantic import BaseModel

from app.models import Workout, WorkoutCreate
from app.parser import RowError, parse_workouts_csv

app = FastAPI(title="Training Analytics API")

# Temporary in-memory storage. Replaced by DynamoDB later.

workouts: dict[str, Workout] = {}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/workouts", response_model=Workout, status_code=201)
def create_workout(payload: WorkoutCreate):
    workout = Workout(**payload.model_dump())
    workouts[workout.id] = workout
    return workout

@app.get("/workouts", response_model=list[Workout])
def list_workouts():
    return list(workouts.values())

@app.get("/workouts/{workout_id}", response_model=Workout)
def get_workout(workout_id: str):
    workout = workouts.get(workout_id)
    if workout is None:
        raise HTTPException(status_code=404, detail="Workout not found")
    return workout

class UploadSummary(BaseModel):
    imported: int
    failed: int
    errors: list[RowError]

@app.post("/workouts/upload", response_model=UploadSummary)
async def upload_workouts(file: UploadFile):
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded CSV")

    result = parse_workouts_csv(text)
    for item in result.workouts:
        workout = Workout(**item.model_dump())
        workouts[workout.id] = workout

    return UploadSummary(
        imported=len(result.workouts),
        failed=len(result.errors),
        errors=result.errors,
    )