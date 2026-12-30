import hmac
import os

from fastapi import FastAPI, Header, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from pydantic import BaseModel

from app.csv_store import InMemoryCsvStore, S3CsvStore
from app.dynamo_repository import DynamoDbWorkoutRepository
from app.models import Workout, WorkoutCreate
from app.parser import RowError, parse_workouts_csv
from app.repository import InMemoryWorkoutRepository
from app.stats import WeeklySummary, weekly_summary
from app.upload_store import NullUploadStore, S3UploadStore

app = FastAPI(title="Training Analytics API")


def get_allowed_origins() -> list[str]:
    # Comma-separated list. Defaults to the local React dev server.
    raw = os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


# Browsers block calls to a different origin unless the API allows it.
# We list exact origins instead of "*" so only our frontend is allowed.
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)


def create_repository():
    table_name = os.environ.get("TABLE_NAME")
    if table_name:
        return DynamoDbWorkoutRepository(table_name)
    return InMemoryWorkoutRepository()


repo = create_repository()


def create_upload_store():
    bucket_name = os.environ.get("BUCKET_NAME")
    if bucket_name:
        return S3UploadStore(bucket_name)
    return NullUploadStore()


upload_store = create_upload_store()


def create_csv_store():
    bucket_name = os.environ.get("BUCKET_NAME")
    if bucket_name:
        return S3CsvStore(bucket_name)
    return InMemoryCsvStore()


csv_store = create_csv_store()


@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/workouts", response_model=Workout, status_code=201)
def create_workout(payload: WorkoutCreate):
    workout = Workout(**payload.model_dump())
    repo.add(workout)
    return workout

@app.get("/workouts", response_model=list[Workout])
def list_workouts():
    return repo.list()

@app.get("/workouts/{workout_id}", response_model=Workout)
def get_workout(workout_id: str):
    workout = repo.get(workout_id)
    if workout is None:
        raise HTTPException(status_code=404, detail="Workout not found")
    return workout

@app.get("/stats/weekly", response_model=list[WeeklySummary])
def get_weekly_stats():
    return weekly_summary(repo.list())

class UploadSummary(BaseModel):
    imported: int
    failed: int
    errors: list[RowError]
    source_key: str | None = None

@app.post("/workouts/upload", response_model=UploadSummary)
async def upload_workouts(file: UploadFile):
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded CSV")

    # Keep the original file, even if some rows turn out to be bad.
    source_key = upload_store.save(raw)

    result = parse_workouts_csv(text)
    for item in result.workouts:
        workout = Workout(**item.model_dump())
        repo.add(workout)

    return UploadSummary(
        imported=len(result.workouts),
        failed=len(result.errors),
        errors=result.errors,
        source_key=source_key,
    )


MAX_CSV_BYTES = 1_000_000


class CsvSaveSummary(BaseModel):
    imported: int
    failed: int


@app.get("/csv")
def get_current_csv():
    text = csv_store.load()
    if text is None:
        raise HTTPException(status_code=404, detail="No data saved yet")
    return Response(
        content=text,
        media_type="text/csv",
        headers={"Cache-Control": "no-store"},
    )


@app.put("/csv", response_model=CsvSaveSummary)
async def replace_current_csv(
    request: Request, x_upload_key: str | None = Header(default=None)
):
    expected_key = os.environ.get("UPLOAD_KEY")
    if not expected_key:
        raise HTTPException(status_code=503, detail="Uploads are not enabled")
    if x_upload_key is None or not hmac.compare_digest(x_upload_key, expected_key):
        raise HTTPException(status_code=401, detail="Invalid upload key")

    raw = await request.body()
    if len(raw) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="File is too large")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded CSV")

    result = parse_workouts_csv(text)
    if not result.workouts:
        raise HTTPException(
            status_code=400, detail="No valid workouts found, nothing was saved"
        )

    csv_store.save(text)
    return CsvSaveSummary(imported=len(result.workouts), failed=len(result.errors))


# AWS Lambda calls this. Mangum translates API Gateway events into requests
# that FastAPI understands, and translates the responses back.
handler = Mangum(app)