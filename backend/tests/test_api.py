from fastapi.testclient import TestClient

from conectafacil_api.main import app


def test_health_initializes_local_catalog(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["vector_search"] == "sqlite-vec"
    assert response.json()["catalog_items"] >= 10


def test_suggest_returns_model_and_category(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "Samsng Galaxy A"})

    assert response.status_code == 200
    results = response.json()["results"]
    assert results
    assert results[0]["brand"] == "Samsung"
    assert results[0]["model"] == "Galaxy A"
    assert results[0]["category"] == "Celular"


def test_suggest_recognizes_tv_category(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "televisão"})

    assert response.status_code == 200
    results = response.json()["results"]
    assert results
    assert all(result["category"] == "TV" for result in results)


def test_suggest_validates_query_length():
    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "a"})

    assert response.status_code == 422
