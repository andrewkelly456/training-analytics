from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_cors_allows_the_local_frontend_origin():
    response = client.options(
        "/csv",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "PUT",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_does_not_allow_unknown_origins():
    response = client.options(
        "/csv",
        headers={
            "Origin": "http://evil.example.com",
            "Access-Control-Request-Method": "PUT",
        },
    )

    assert "access-control-allow-origin" not in response.headers
