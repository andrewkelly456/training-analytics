from fastapi import FastAPI

app = FastAPI(title="Training Analytics API")


@app.get("/health")
def health():
    return {"status": "ok"}