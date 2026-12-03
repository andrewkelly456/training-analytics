from fastapi import FastAPI, HTTPException

from app.models import Workout, WorkoutCreate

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