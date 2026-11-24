import sqlite_vec
from fastapi.testclient import TestClient

from conectafacil_api.database import database_connection, initialize_database
from conectafacil_api.main import app
from conectafacil_api.vectorizer import embed_text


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


def test_suggest_returns_streaming_service(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "Netflix"})

    assert response.status_code == 200
    results = response.json()["results"]
    assert results
    assert results[0]["category"] == "Streaming"
    assert results[0]["brand"] == "Netflix"
    assert results[0]["model"] == ""
    assert results[0]["label"] == "Netflix"
    assert results[0]["similarity"] >= 0.4


def test_tv_suggestions_are_removed(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "televisão"})

    assert response.status_code == 200
    assert all(result["category"] != "TV" for result in response.json()["results"])


def test_initialize_removes_legacy_tv_records_and_vectors(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    initialize_database()

    with database_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO devices (category, brand, model, aliases, source)
            VALUES ('TV', 'Samsung', 'QLED', '[]', 'legacy')
            """
        )
        legacy_id = cursor.lastrowid
        connection.execute(
            "INSERT INTO device_vectors(rowid, embedding) VALUES (?, ?)",
            (legacy_id, sqlite_vec.serialize_float32(embed_text("TV Samsung QLED"))),
        )

    initialize_database()

    with database_connection() as connection:
        legacy_device = connection.execute(
            "SELECT 1 FROM devices WHERE id = ?",
            (legacy_id,),
        ).fetchone()
        legacy_vector = connection.execute(
            "SELECT 1 FROM device_vectors WHERE rowid = ?",
            (legacy_id,),
        ).fetchone()

    assert legacy_device is None
    assert legacy_vector is None


def test_suggest_validates_query_length():
    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "a"})

    assert response.status_code == 422
