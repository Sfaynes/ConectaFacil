import json
from io import BytesIO
from urllib.error import HTTPError, URLError

import sqlite_vec
import pytest
from fastapi.testclient import TestClient

from conectafacil_api.database import database_connection, initialize_database, register_device
from conectafacil_api.main import app, identify_generic_topic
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


@pytest.mark.parametrize(
    ("brand", "model"),
    [
        ("Samsung", "Galaxy A03 Core"),
        ("Xiaomi", "POCO X8 Pro"),
        ("Motorola", "Edge 60 Pro"),
        ("Apple", "iPhone 17e"),
        ("Google", "Pixel 9 Pro XL"),
        ("LG", "LG K10 Novo"),
    ],
)
def test_suggest_finds_added_catalog_models(tmp_path, monkeypatch, brand, model):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": model})

    result = response.json()["results"][0]
    assert (result["brand"], result["model"]) == (brand, model)
    if brand == "LG":
        assert result["label"] == model


def test_new_catalog_models_are_added_to_an_existing_database(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    with monkeypatch.context() as old_catalog:
        old_catalog.setattr("conectafacil_api.database.load_catalog", lambda: [])
        initialize_database()
        _, created = register_device("Celular", "Marca Exemplo", "Modelo 123")

    with TestClient(app) as client:
        response = client.get("/api/devices/suggest", params={"q": "Pixel 9 Pro XL"})
        existing = client.get("/api/devices/suggest", params={"q": "Modelo 123"})
    assert created is True
    assert response.json()["results"][0]["model"] == "Pixel 9 Pro XL"
    assert existing.json()["results"][0]["model"] == "Modelo 123"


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


def test_suggest_finds_all_listed_streaming_services(tmp_path, monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    labels = [
        "Netflix", "Amazon Prime Video", "Disney+", "Max (HBO Max)", "Globoplay",
        "Apple TV+", "Paramount+", "YouTube", "Mubi", "Telecine",
    ]

    with TestClient(app) as client:
        for label in labels:
            response = client.get("/api/devices/suggest", params={"q": label})
            result = response.json()["results"][0]
            assert result["category"] == "Streaming"
            assert result["label"] == label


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


def test_ai_script_returns_reviewed_local_fallback(monkeypatch):
    monkeypatch.delenv("CONECTAFACIL_OLLAMA_URL", raising=False)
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


def test_ai_script_uses_ollama_response(monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "ollama")
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    steps = ["Abra Configurações.", "Toque em Visor.", "Ajuste o tamanho da fonte."]
    details = ["Ali ficam os ajustes do celular.", "Essa opção trata da tela.", "Escolha um tamanho confortável."]

    def fake_urlopen(request, timeout):
        assert request.full_url == "http://127.0.0.1:11434/api/chat"
        assert timeout == 180
        content = json.dumps({f"passo_{i + 1}": detail for i, detail in enumerate(details)})
        return BytesIO(json.dumps({"message": {"content": content}}).encode("utf-8"))

    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", fake_urlopen)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Aumentar letras", "steps": steps})

    assert response.status_code == 200
    assert response.json()["source"] == "ollama"
    assert response.json()["steps"] == [
        f"{step} {detail}" for step, detail in zip(steps, details)
    ]


def test_ai_script_falls_back_when_ollama_unavailable(monkeypatch, caplog):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "ollama")
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    steps = ["Abra Configurações.", "Toque em Visor.", "Ajuste a fonte."]

    def unavailable(request, timeout):
        raise URLError("indisponível")

    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", unavailable)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Aumentar letras", "steps": steps})

    assert response.status_code == 200
    assert response.json()["source"] == "local"
    assert response.json()["steps"] == steps
    assert "Ollama indisponível" in caplog.text


def test_ai_script_rejects_wrong_number_of_details(monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "ollama")
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    steps = ["Abra Configurações.", "Toque em Visor.", "Ajuste a fonte."]

    def fake_urlopen(request, timeout):
        content = json.dumps({"passo_1": "Uma dica.", "passo_2": "Outra dica."})
        return BytesIO(json.dumps({"message": {"content": content}}).encode("utf-8"))

    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", fake_urlopen)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Aumentar letras", "steps": steps})

    assert response.status_code == 200
    assert response.json()["source"] == "local"
    assert response.json()["steps"] == steps


def test_ai_script_rejects_details_too_long_for_narration(monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "ollama")
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    steps = ["Abra Configurações.", "Toque em Visor.", "Ajuste a fonte."]

    def fake_urlopen(request, timeout):
        content = json.dumps({"passo_1": "A" * 151, "passo_2": "Uma dica.", "passo_3": "Outra dica."})
        return BytesIO(json.dumps({"message": {"content": content}}).encode("utf-8"))

    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", fake_urlopen)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Aumentar letras", "steps": steps})

    assert response.status_code == 200
    assert response.json()["source"] == "local"
    assert response.json()["steps"] == steps


def test_ai_script_rejects_repeated_details(monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "ollama")
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    steps = ["Abra Configurações.", "Toque em Visor.", "Ajuste a fonte."]

    def fake_urlopen(request, timeout):
        content = json.dumps({"passo_1": "Uma dica.", "passo_2": "Uma dica.", "passo_3": "Outra dica."})
        return BytesIO(json.dumps({"message": {"content": content}}).encode("utf-8"))

    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", fake_urlopen)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Aumentar letras", "steps": steps})

    assert response.status_code == 200
    assert response.json()["source"] == "local"
    assert response.json()["steps"] == steps


def configure_azure(monkeypatch):
    monkeypatch.setenv("CONECTAFACIL_AI_PROVIDER", "azure")
    monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "https://example.openai.azure.com")
    monkeypatch.setenv("AZURE_OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4.1-mini-1")


def mock_azure(monkeypatch, content, requests):
    class FakeOpener:
        def open(self, request, timeout):
            requests.append(request)
            assert timeout == 30
            return BytesIO(json.dumps({"choices": [{"message": {"content": content}}]}).encode())

    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", lambda *args: FakeOpener())


@pytest.mark.parametrize(("category", "expected"), [("Celular", 200), ("Streaming", 50)])
def test_curated_topics_are_unique_and_recognized(tmp_path, monkeypatch, category, expected):
    monkeypatch.setenv("CONECTAFACIL_DB_PATH", str(tmp_path / "test.sqlite3"))
    with TestClient(app) as client:
        response = client.get("/api/ai/topics", params={"category": category})

    assert response.status_code == 200
    topics = response.json()["topics"]
    assert len(topics) == len(set(topics)) == expected
    assert all(identify_generic_topic(topic, category) == topic for topic in topics)


def test_azure_enriches_reviewed_steps_without_sending_device_details(monkeypatch):
    configure_azure(monkeypatch)
    steps = [
        "Abra Configurações no celular.",
        "Toque em Visor.",
        "Escolha Tamanho e estilo da fonte.",
        "Aumente o tamanho usando o controle na tela.",
        "Confira se as letras ficaram confortáveis.",
    ]
    tips = [f"Explicação {i}." for i in range(1, 6)]
    requests = []
    mock_azure(monkeypatch, json.dumps(dict(zip([f"passo_{i}" for i in range(1, 6)], tips))), requests)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={
            "task": "Aumentar o tamanho das letras", "steps": steps,
            "device_type": "INFORMACAO_PRIVADA", "brand": "MARCA_PRIVADA", "model": "MODELO_PRIVADO",
        })

    assert response.status_code == 200
    assert response.json()["source"] == "azure"
    assert response.json()["steps"] == [f"{step} {tip}" for step, tip in zip(steps, tips)]
    request = requests[0]
    assert request.full_url == "https://example.openai.azure.com/openai/v1/chat/completions"
    assert request.get_header("Api-key") == "test-key"
    body = json.loads(request.data)
    assert body["model"] == "gpt-4.1-mini-1"
    assert body["response_format"]["json_schema"]["strict"] is True
    assert all(value not in request.data.decode() for value in ("INFORMACAO_PRIVADA", "MARCA_PRIVADA", "MODELO_PRIVADO"))


def test_azure_generates_topic_without_forwarding_free_text(monkeypatch):
    configure_azure(monkeypatch)
    generated = [f"Orientação geral {i}." for i in range(1, 6)]
    requests = []
    mock_azure(monkeypatch, json.dumps(dict(zip([f"passo_{i}" for i in range(1, 6)], generated))), requests)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={
            "task": "Ativar economia de bateria", "generate_new": True,
            "brand": "MARCA_PRIVADA", "model": "MODELO_PRIVADO",
            "steps": ["TEXTO_PRIVADO"],
        })
    assert response.status_code == 200
    assert response.json()["source"] == "azure"
    assert response.json()["steps"] == generated
    body = requests[0].data.decode()
    assert all(value not in body for value in ("MARCA_PRIVADA", "MODELO_PRIVADO", "TEXTO_PRIVADO"))


@pytest.mark.parametrize(
    ("task", "topic"),
    [
        ("Configurar e-sim", "Configurar eSIM no celular"),
        ("Ativar chip virtual", "Ativar eSIM no celular"),
        ("Configurar dados móveis", "Configurar dados móveis no celular"),
        ("Configurar rede movel", "Configurar rede móvel no celular"),
        ("Ativar rede móvel", "Ativar rede móvel no celular"),
        ("Desativar Bluetooth", "Desativar Bluetooth no celular"),
        ("Atualizar aplicativo", "Atualizar aplicativo"),
        ("Ajustar legendas no aplicativo", "Configurar legendas no aplicativo de vídeos"),
        ("Configurar reprodução do aplicativo", "Configurar reprodução no aplicativo de vídeos"),
        ("Abrir Netflix", "Abrir o aplicativo"),
        ("Pesquisar filme no aplicativo", "Encontrar um filme ou série"),
    ],
)
def test_azure_generates_expanded_generic_topics(monkeypatch, task, topic):
    configure_azure(monkeypatch)
    generated = {f"passo_{i}": f"Orientação geral {i}." for i in range(1, 6)}
    requests = []
    mock_azure(monkeypatch, json.dumps(generated), requests)

    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={
            "task": f"{task} DADO_PRIVADO",
            "device_type": "CATEGORIA_PRIVADA",
            "brand": "MARCA_PRIVADA",
            "model": "MODELO_PRIVADO",
            "steps": ["PASSO_PRIVADO"],
            "generate_new": True,
        })

    assert response.status_code == 200
    assert response.json()["source"] == "azure"
    body = json.loads(requests[0].data)
    assert f"Assunto: {topic}" in body["messages"][0]["content"]
    serialized = requests[0].data.decode()
    assert all(value not in serialized for value in (
        "DADO_PRIVADO", "CATEGORIA_PRIVADA", "MARCA_PRIVADA", "MODELO_PRIVADO", "PASSO_PRIVADO",
    ))


def test_azure_rejects_ambiguous_generic_topics_without_network(monkeypatch):
    configure_azure(monkeypatch)

    def fail_if_called(*args):
        raise AssertionError("A solicitação ambígua não deve sair da aplicação")

    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", fail_if_called)
    with TestClient(app) as client:
        for task in (
            "Ativar eSIM e desativar Wi-Fi",
            "Ativar eSIM e chip",
            "Configurar brilho e volume",
            "Cancelar eSIM",
        ):
            response = client.post("/api/ai/script", json={"task": task, "generate_new": True})
            assert response.status_code == 422


def test_azure_uses_streaming_context_for_generic_volume(monkeypatch):
    configure_azure(monkeypatch)
    generated = {f"passo_{i}": f"Orientação geral {i}." for i in range(1, 6)}
    requests = []
    mock_azure(monkeypatch, json.dumps(generated), requests)

    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={
            "task": "Ajustar volume", "device_type": "Streaming", "generate_new": True,
            "brand": "MARCA_PRIVADA",
        })

    assert response.status_code == 200
    prompt = json.loads(requests[0].data)["messages"][0]["content"]
    assert "Assunto: Configurar volume no aplicativo de vídeos" in prompt
    assert "MARCA_PRIVADA" not in prompt


@pytest.mark.parametrize(
    ("task", "category", "expected"),
    [
        ("Ativar brilho automatico", "Celular", "Ativar brilho automático no celular"),
        ("Criar perfil na Netflix", "Streaming", "Criar perfil no aplicativo de vídeos"),
        ("Configurar rede movel", "Celular", "Configurar rede móvel no celular"),
        ("Ativar chamadas por wi-fi", "Celular", "Ativar chamadas por Wi-Fi no celular"),
        ("Configurar PIN do chip", "Celular", "Configurar PIN do chip no celular"),
        ("Ativar porcentagem da bateria", "Celular", "Ativar porcentagem da bateria no celular"),
    ],
)
def test_curated_topics_recognize_common_phrasings(task, category, expected):
    assert identify_generic_topic(task, category) == expected


def test_azure_rejects_unlisted_generation_and_unreviewed_steps_without_network(monkeypatch):
    configure_azure(monkeypatch)
    def fail_if_called(*args):
        raise AssertionError("A solicitação não deve sair da aplicação")
    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", fail_if_called)
    with TestClient(app) as client:
        unknown = client.post("/api/ai/script", json={
            "task": "PEDIDO_PRIVADO", "steps": ["TEXTO_PRIVADO"], "generate_new": True,
        })
        unreviewed = client.post("/api/ai/script", json={
            "task": "Conectar ao Wi-Fi", "steps": ["TEXTO_PRIVADO"],
        })
    assert unknown.status_code == 422
    assert unreviewed.json()["source"] == "local"


def test_azure_invalid_configuration_or_response_reports_generation_failure(monkeypatch):
    configure_azure(monkeypatch)
    monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "https://example.openai.azure.com.evil.example")
    def fail_if_called(*args):
        raise AssertionError("Endpoint inválido não deve receber a chave")
    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", fail_if_called)
    payload = {"task": "Abrir o aplicativo", "generate_new": True}
    with TestClient(app) as client:
        invalid_endpoint = client.post("/api/ai/script", json=payload)
        configure_azure(monkeypatch)
        requests = []
        mock_azure(monkeypatch, "{}", requests)
        invalid_response = client.post("/api/ai/script", json=payload)
    assert invalid_endpoint.status_code == 503
    assert invalid_response.status_code == 503
    assert len(requests) == 1


def test_azure_endpoint_diagnostic_does_not_log_address(monkeypatch, caplog):
    configure_azure(monkeypatch)
    monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "http://example.openai.azure.com/api/projects/private")
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Abrir o aplicativo", "generate_new": True})
    assert response.status_code == 503
    assert "usar HTTPS" in caplog.text
    assert "remover caminhos adicionais após o domínio" in caplog.text
    assert "example.openai.azure.com" not in caplog.text
    assert "private" not in caplog.text


def test_azure_rate_limit_falls_back_only_for_reviewed_guide(monkeypatch, caplog):
    configure_azure(monkeypatch)
    class Unavailable:
        def open(self, request, timeout):
            raise HTTPError(request.full_url, 429, "quota", {}, None)
    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", lambda *args: Unavailable())
    steps = [
        "Abra Configuracoes no celular.",
        "Toque em Dispositivos conectados ou Bluetooth.",
        "Ative o Bluetooth, se estiver desligado.",
        "Toque em Parear novo dispositivo e escolha o acessorio.",
        "Siga a confirmacao que aparecer na tela.",
    ]
    with TestClient(app) as client:
        reviewed = client.post("/api/ai/script", json={"task": "Conectar um acessório Bluetooth", "steps": steps})
        generated = client.post("/api/ai/script", json={"task": "Abrir o aplicativo", "generate_new": True})
    assert reviewed.status_code == 200
    assert reviewed.json()["source"] == "local"
    assert reviewed.json()["steps"] == steps
    assert generated.status_code == 503
    assert "Azure OpenAI retornou HTTP 429." in caplog.text
    assert "test-key" not in caplog.text
    assert "example.openai.azure.com" not in caplog.text


def test_azure_network_error_does_not_log_sensitive_details(monkeypatch, caplog):
    configure_azure(monkeypatch)
    class Unavailable:
        def open(self, request, timeout):
            raise URLError("test-key example.openai.azure.com")
    monkeypatch.setattr("conectafacil_api.main.urllib_request.build_opener", lambda *args: Unavailable())
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Abrir o aplicativo", "generate_new": True})
    assert response.status_code == 503
    assert "Falha de conexão com Azure OpenAI" in caplog.text
    assert "test-key" not in caplog.text
    assert "example.openai.azure.com" not in caplog.text


def test_default_provider_does_not_use_ollama(monkeypatch):
    monkeypatch.delenv("CONECTAFACIL_AI_PROVIDER", raising=False)
    monkeypatch.delenv("AZURE_OPENAI_ENDPOINT", raising=False)
    monkeypatch.setenv("CONECTAFACIL_OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
    def fail_if_called(*args, **kwargs):
        raise AssertionError("Ollama não deve ser usado por padrão")
    monkeypatch.setattr("conectafacil_api.main.urllib_request.urlopen", fail_if_called)
    with TestClient(app) as client:
        response = client.post("/api/ai/script", json={"task": "Abrir o aplicativo", "generate_new": True})
    assert response.status_code == 503


def test_azure_disallows_redirects():
    from conectafacil_api.main import NoRedirect
    assert NoRedirect().redirect_request(None, None, 302, "", {}, "https://other.example") is None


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
