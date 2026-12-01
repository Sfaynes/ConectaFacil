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


def test_suggest_finds_iphone_17(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "iPhone 17"})

    assert response.status_code == 200
    assert response.json()["results"][0]["model"] == "iPhone 17"


def test_new_device_is_indexed_and_persists_without_duplicates(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    device = {"category": "Celular", "brand": "Marca Exemplo", "model": "Modelo 123"}

    with TestClient(app) as client:
        added = client.post("/api/devices", json=device)
        duplicate = client.post(
            "/api/devices",
            json={"category": "Celular", "brand": "marca exemplo", "model": "modelo 123"},
        )

    assert added.status_code == 200
    assert added.json()["created"] is True
    assert duplicate.json()["created"] is False

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "Modelo 123"})
    assert response.json()["results"][0]["model"] == "Modelo 123"
    assert response.json()["results"][0]["source"] == "Informado por usuário (não verificado)"


def test_device_registration_rejects_missing_model(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    with TestClient(app) as client:
        response = client.post(
            "/api/devices",
            json={"category": "Celular", "brand": "Marca", "model": "  "},
        )
    assert response.status_code == 422


def test_new_streaming_app_can_be_suggested(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    with TestClient(app) as client:
        added = client.post(
            "/api/devices",
            json={"category": "Streaming", "brand": "Aplicativo Exemplo", "model": ""},
        )
        response = client.get("/api/devices/suggest", params={"q": "Aplicativo Exemplo"})

    assert added.status_code == 200
    assert added.json()["created"] is True
    assert response.json()["results"][0]["brand"] == "Aplicativo Exemplo"
    assert response.json()["results"][0]["category"] == "Streaming"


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


def test_ai_script_returns_reviewed_local_fallback():
    with TestClient(app) as client:
        response = client.post(
            "/api/ai/script",
            json={
                "task": "Aumentar o tamanho das letras",
                "device_type": "Celular",
                "brand": "Samsung",
                "model": "Galaxy A",
                "steps": ["Abra Configurações.", "Escolha Visor.", "Aumente o tamanho da fonte."],
            },
        )

    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "local"
    assert body["steps"] == ["Abra Configurações.", "Escolha Visor.", "Aumente o tamanho da fonte."]


def test_video_plan_includes_scenes_captions_and_audio():
    with TestClient(app) as client:
        response = client.post(
            "/api/media/video-plan",
            json={
                "task": "Aumentar o tamanho das letras",
                "script": ["Abra Configurações.", "Escolha Visor.", "Aumente o tamanho da fonte."],
            },
        )

    assert response.status_code == 200
    body = response.json()
    assert body["captions"] is True
    assert body["narration"] == "piper"
    assert body["illustrative_audio"] is False
    assert len(body["scenes"]) == 3


def test_narration_endpoint_returns_audio_and_validates_text(monkeypatch):
    monkeypatch.setattr("conectafacil_api.main.synthesize_narration", lambda text: b"RIFF-test-audio")
    with TestClient(app) as client:
        audio = client.post("/api/media/narration", json={"text": "Abra os ajustes."})
        invalid = client.post("/api/media/narration", json={"text": "  "})

    assert audio.status_code == 200
    assert audio.headers["content-type"] == "audio/wav"
    assert audio.headers["cache-control"] == "no-store"
    assert audio.content == b"RIFF-test-audio"
    assert invalid.status_code == 422


def test_narration_reports_missing_voice(monkeypatch):
    def missing_voice(text):
        raise FileNotFoundError("missing voice")

    monkeypatch.setattr("conectafacil_api.main.synthesize_narration", missing_voice)
    with TestClient(app) as client:
        response = client.post("/api/media/narration", json={"text": "Abra os ajustes."})
    assert response.status_code == 503
