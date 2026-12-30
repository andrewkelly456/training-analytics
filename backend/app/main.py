import hmac
import os
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from pydantic import BaseModel

from app.csv_store import InMemoryCsvStore, S3CsvStore
from app.parser import parse_workouts_csv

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
    allow_methods=["GET", "PUT"],
    allow_headers=["*"],
)


SAMPLE_CSV = Path(__file__).resolve().parent.parent / "sample_data" / "workouts.csv"


def create_csv_store():
    bucket_name = os.environ.get("BUCKET_NAME")
    if bucket_name:
        return S3CsvStore(bucket_name)
    # Locally there is no S3, so start with the sample data and the dashboard isn't empty.
    store = InMemoryCsvStore()
    if SAMPLE_CSV.exists():
        store.save(SAMPLE_CSV.read_text(encoding="utf-8"))
    return store


csv_store = create_csv_store()


@app.get("/health")
def health():
    return {"status": "ok"}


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