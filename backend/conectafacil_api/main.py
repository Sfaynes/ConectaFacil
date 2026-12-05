"""FastAPI application for device suggestions and the responsive frontend."""

from __future__ import annotations

import sqlite3
import json
import logging
import os
import re
from urllib import request as urllib_request
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from contextlib import asynccontextmanager
from pathlib import Path
from collections.abc import AsyncIterator
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field, field_validator, model_validator
from fastapi.staticfiles import StaticFiles

from .database import catalog_count, initialize_database, register_device, suggest_devices
from .narration import NarrationBusyError, synthesize_narration
from .safe_topics import CELLULAR_GROUPS, SAFE_TOPICS, STREAMING_GROUPS
from .vectorizer import normalize_text

FRONTEND_PATH = Path(__file__).resolve().parents[2] / "frontend"
logger = logging.getLogger(__name__)

AZURE_REVIEWED_GUIDES = {
    "Conectar ao Wi-Fi": (
        (
            "Abra Ajustes no iPhone.",
            "Toque em Wi-Fi.",
            "Ative o Wi-Fi, se estiver desligado.",
            "Toque no nome da sua rede.",
            "Se solicitado, digite a senha no iPhone e toque em Conectar.",
        ),
        (
            "Abra o aplicativo Configurações do celular.",
            "Toque em Rede e internet ou Conexões.",
            "Escolha Wi-Fi e ligue a conexão.",
            "Toque no nome da sua rede.",
            "Se solicitado, digite a senha no próprio celular e toque em Conectar.",
        ),
        (
            "Abra Configurações no aparelho.",
            "Procure Rede, Conexão ou Internet.",
            "Escolha Wi-Fi ou rede sem fio.",
            "Selecione sua rede e siga as instruções na tela.",
        ),
    ),
    "Aumentar o tamanho das letras": (
        (
            "Abra Ajustes no iPhone.",
            "Toque em Tela e Brilho.",
            "Escolha Tamanho do Texto.",
            "Arraste o controle para aumentar as letras.",
            "Volte à tela inicial e confira se ficou confortável.",
        ),
        (
            "Abra Configurações no celular.",
            "Toque em Visor.",
            "Escolha Tamanho e estilo da fonte.",
            "Aumente o tamanho usando o controle na tela.",
            "Confira se as letras ficaram confortáveis.",
        ),
        (
            "Abra o aplicativo Configurações do celular.",
            "Toque em Tela, Visor ou Acessibilidade.",
            "Escolha Tamanho da fonte ou Tamanho do texto.",
            "Aumente o tamanho usando o controle na tela.",
            "Volte à tela inicial e confira se ficou confortável.",
        ),
    ),
    "Ajustar o brilho da tela": (
        (
            "Abra Ajustes no iPhone.",
            "Toque em Tela e Brilho.",
            "Ajuste o controle de brilho.",
            "Se preferir, ajuste o brilho pela Central de Controle.",
        ),
        (
            "Abra Configuracoes no celular.",
            "Toque em Tela ou Visor.",
            "Procure Brilho ou Nivel de brilho.",
            "Mova o controle ate a tela ficar confortavel.",
            "Se nao encontrar, use a busca dentro de Configuracoes e procure por brilho.",
        ),
        (
            "Abra Configurações no aparelho.",
            "Procure Tela, Visor ou Acessibilidade.",
            "Escolha uma opção para ampliar texto ou imagem.",
            "Ajuste e confira se ficou confortável.",
        ),
    ),
    "Conectar um acessório Bluetooth": (
        (
            "Abra Configuracoes no celular.",
            "Toque em Dispositivos conectados ou Bluetooth.",
            "Ative o Bluetooth, se estiver desligado.",
            "Toque em Parear novo dispositivo e escolha o acessorio.",
            "Siga a confirmacao que aparecer na tela.",
        ),
    ),
    "Baixar um aplicativo": (
        (
            "Na tela de início, abra a App Store.",
            "Toque em Buscar e digite o nome do aplicativo.",
            "Escolha o aplicativo e confira o preço. Se for gratuito, toque em Obter.",
            "Se solicitado, pressione duas vezes o botão lateral e confirme com Face ID ou senha.",
            "Quando o download terminar, toque em Abrir.",
        ),
    ),
}

GENERIC_ACTIONS = {
    "Configurar": ("configurar", "configuracao", "ajustar"),
    "Alterar": ("alterar", "mudar", "trocar"),
    "Ativar": ("ativar", "habilitar", "ligar"),
    "Desativar": ("desativar", "desabilitar", "desligar"),
    "Conectar": ("conectar", "parear", "emparelhar"),
    "Atualizar": ("atualizar",),
    "Instalar": ("instalar", "baixar"),
    "Remover": ("remover", "desinstalar", "excluir", "apagar"),
    "Abrir": ("abrir", "iniciar"),
    "Fechar": ("fechar", "sair"),
    "Encontrar": ("pesquisar", "buscar", "procurar", "encontrar"),
    "Reproduzir": ("reproduzir", "assistir"),
    "Pausar": ("pausar",),
    "Consultar": ("consultar",),
    "Aumentar": ("aumentar",),
    "Diminuir": ("diminuir", "reduzir"),
    "Silenciar": ("silenciar",),
    "Restaurar": ("restaurar",),
    "Liberar": ("liberar",),
    "Verificar": ("verificar",),
    "Criar": ("criar",),
    "Selecionar": ("selecionar", "escolher"),
}

def identify_generic_topic(task: str, device_type: str = "") -> str | None:
    normalized = re.sub(r"[^a-z0-9]+", " ", normalize_text(task)).strip()
    categories = (device_type,) if device_type in SAFE_TOPICS else tuple(SAFE_TOPICS)
    for category in categories:
        for topic in SAFE_TOPICS[category]:
            if re.sub(r"[^a-z0-9]+", " ", normalize_text(topic)).strip() == normalized:
                return topic

    def matches(terms: tuple[str, ...]) -> bool:
        return any(re.search(rf"(?<!\w){re.escape(term)}(?!\w)", normalized) for term in terms)

    actions = [action for action, terms in GENERIC_ACTIONS.items() if matches(terms)]
    if len(actions) != 1:
        return None
    action = actions[0]
    streaming_context = device_type == "Streaming" or (
        device_type not in SAFE_TOPICS
        and (
            matches(("netflix", "globoplay", "youtube", "disney", "prime video", "paramount", "mubi", "telecine", "apple tv", "hbo", "max"))
            or (
                matches(("aplicativo", "app"))
                and (action in ("Abrir", "Fechar", "Encontrar", "Reproduzir")
                     or matches(("legenda", "legendas", "reproducao", "video", "videos", "filme", "serie")))
            )
        )
    )
    if streaming_context:
        if action in ("Abrir", "Fechar") and matches((
            "aplicativo", "app", "netflix", "globoplay", "youtube", "disney",
            "prime video", "paramount", "mubi", "telecine", "apple tv", "hbo", "max",
        )):
            return f"{action} o aplicativo"
        if action in ("Encontrar", "Reproduzir") and matches(("filme", "filmes", "serie", "series", "titulo")):
            return f"{action} um filme ou série"

    groups = STREAMING_GROUPS if streaming_context else CELLULAR_GROUPS
    hits = []
    for label, allowed, aliases in groups:
        for term in aliases:
            for match in re.finditer(rf"(?<!\w){re.escape(term)}(?!\w)", normalized):
                hits.append((label, allowed, match.start(), match.end()))
    targets = {
        (label, allowed) for label, allowed, start, end in hits
        if not any(
            other_label != label and other_start <= start and other_end >= end
            and (other_start < start or other_end > end)
            for other_label, _, other_start, other_end in hits
        )
    }
    if len(targets) > 1:
        targets = {(label, allowed) for label, allowed in targets if label != "aplicativo"}
    if len(targets) > 1:
        targets = {(label, allowed) for label, allowed in targets if label != "reprodução no aplicativo de vídeos"}
    if len(targets) != 1:
        return None
    label, allowed = targets.pop()
    return f"{action} {label}" if action in allowed else None


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    initialize_database()
    yield


app = FastAPI(
    title="ConectaFácil IA",
    description="API local para sugerir celulares e aplicativos de streaming.",
    version="0.1.0",
    lifespan=lifespan,
)


class ScriptRequest(BaseModel):
    task: str = Field(min_length=1, max_length=200)
    device_type: str = Field(default="", max_length=100)
    brand: str = Field(default="", max_length=100)
    model: str = Field(default="", max_length=100)
    steps: list[str] = Field(default_factory=list, max_length=12)
    generate_new: bool = False


class VideoPlanRequest(BaseModel):
    task: str = Field(min_length=1, max_length=200)
    script: list[str] = Field(min_length=1, max_length=12)


class NarrationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=400)

    @field_validator("text", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class DeviceRegistration(BaseModel):
    category: Literal["Celular", "Streaming"]
    brand: str = Field(min_length=1, max_length=80)
    model: str = Field(default="", max_length=80)

    @field_validator("brand", "model", mode="before")
    @classmethod
    def strip_device_field(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def validate_model(self) -> "DeviceRegistration":
        if self.category == "Celular" and not self.model:
            raise ValueError("Informe o modelo do celular.")
        if self.category == "Streaming" and self.model:
            raise ValueError("Aplicativos de streaming não têm modelo.")
        return self


def create_local_script(payload: ScriptRequest) -> list[str]:
    if payload.steps:
        return [
            step.strip()
            for step in payload.steps
        ]
    context = " ".join(part for part in [payload.device_type, payload.brand, payload.model] if part)
    return [
        f"Vamos configurar: {payload.task}.",
        f"Use o aparelho selecionado{': ' + context if context else ''}.",
        "Abra as configurações e procure a opção relacionada.",
        "Confirme a alteração e volte à tela inicial."
    ]


def build_script_prompt(task: str, steps: list[str] | tuple[str, ...], context: str = "") -> str:
    numbered_steps = "\n".join(
        f"{index + 1}. {step}" for index, step in enumerate(steps)
    )
    return (
        "Explique cada passo abaixo para uma pessoa idosa, com uma frase curta e simples "
        "que descreva o objetivo específico daquele passo. Não repita os passos nem as "
        "explicações. Não invente telas, menus, botões ou controles e não dê comandos extras. "
        "Não peça dados pessoais ou senhas. Para 'Toque em Visor', uma explicação é "
        "'Essa opção trata da tela do celular.' Para 'Confira se as letras ficaram confortáveis', "
        "uma explicação é 'Verifique se consegue ler com facilidade.' "
        "Forneça uma explicação diferente por passo, identificada pelo seu número, "
        "com até 150 caracteres.\n\n"
        f"Tarefa: {task}\n"
        f"{context}"
        f"Passos:\n{numbered_steps}"
    )


def combine_script_details(content: object, steps: list[str], provider: str) -> list[str] | None:
    if not isinstance(content, str):
        logger.warning("%s retornou resposta inválida; usando roteiro local.", provider)
        return None
    try:
        parsed = json.loads(content)
    except json.JSONDecodeError:
        logger.warning("%s retornou roteiro inválido; usando roteiro local.", provider)
        return None
    keys = [f"passo_{index + 1}" for index in range(len(steps))]
    details = [parsed.get(key) for key in keys] if isinstance(parsed, dict) else None
    if (
        not isinstance(details, list)
        or any(
            not isinstance(detail, str) or not detail.strip() or len(detail.strip()) > 150
            for detail in details
        )
        or len({detail.strip().casefold() for detail in details}) != len(details)
        or any(len(step.strip()) + 1 + len(detail.strip()) > 400
               for step, detail in zip(steps, details))
    ):
        logger.warning("%s retornou dicas inválidas; usando roteiro local.", provider)
        return None
    return [f"{step.strip()} {detail.strip()}" for step, detail in zip(steps, details)]


def create_ollama_script(payload: ScriptRequest) -> list[str] | None:
    ollama_url = os.getenv("CONECTAFACIL_OLLAMA_URL")
    if not ollama_url:
        return None
    if not 3 <= len(payload.steps) <= 8:
        logger.warning("Roteiro original fora do intervalo de 3 a 8 passos; usando roteiro local.")
        return None

    keys = [f"passo_{index + 1}" for index in range(len(payload.steps))]
    context = (
        f"Categoria: {payload.device_type}\n"
        f"Marca: {payload.brand}\n"
        f"Modelo: {payload.model}\n"
    )
    prompt = build_script_prompt(payload.task, payload.steps, context)
    body = json.dumps({
        "model": os.getenv("CONECTAFACIL_OLLAMA_MODEL", "llama3.2"),
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
        "format": {
            "type": "object",
            "properties": {key: {"type": "string", "minLength": 1, "maxLength": 150} for key in keys},
            "required": keys,
            "additionalProperties": False,
        },
        "options": {"temperature": 0.1},
    }).encode("utf-8")
    req = urllib_request.Request(
        ollama_url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib_request.urlopen(req, timeout=180) as response:
            data = json.loads(response.read().decode("utf-8"))
    except (OSError, URLError, json.JSONDecodeError) as error:
        logger.warning("Ollama indisponível; usando roteiro local: %s", error)
        return None

    message = data.get("message") if isinstance(data, dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    return combine_script_details(content, payload.steps, "Ollama")


class NoRedirect(urllib_request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def create_azure_script(payload: ScriptRequest) -> list[str] | None:
    topic = identify_generic_topic(payload.task, payload.device_type) if payload.generate_new else None
    steps = None
    if payload.generate_new:
        if topic is None:
            logger.info("Assunto não autorizado para geração pelo Azure.")
            return None
    else:
        reviewed = AZURE_REVIEWED_GUIDES.get(payload.task, ())
        steps = next((guide for guide in reviewed if list(guide) == payload.steps), None)
        if steps is None:
            logger.info("Tarefa sem roteiro predefinido autorizado para Azure; usando roteiro local.")
            return None

    endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "").strip()
    api_key = os.getenv("AZURE_OPENAI_API_KEY", "").strip()
    deployment = os.getenv("AZURE_OPENAI_DEPLOYMENT", "").strip()
    if not endpoint or not api_key or not deployment:
        logger.warning("Configuração do Azure OpenAI incompleta; usando roteiro local.")
        return None

    try:
        parsed_endpoint = urlsplit(endpoint)
        hostname = parsed_endpoint.hostname or ""
        checks = {
            "usar HTTPS": parsed_endpoint.scheme == "https",
            "usar um domínio Azure OpenAI ou Foundry": any(
                hostname.endswith(suffix) and len(hostname) > len(suffix)
                for suffix in (".openai.azure.com", ".services.ai.azure.com")
            ),
            "usar a porta HTTPS padrão": parsed_endpoint.port in (None, 443),
            "não incluir usuário ou senha no endereço": (
                parsed_endpoint.username is None and parsed_endpoint.password is None
            ),
            "remover caminhos adicionais após o domínio": (
                parsed_endpoint.path.rstrip("/") in ("", "/openai/v1")
            ),
            "remover parâmetros e fragmentos": not parsed_endpoint.query and not parsed_endpoint.fragment,
        }
        issues = [name for name, valid in checks.items() if not valid]
    except ValueError:
        issues = ["verificar o formato e a porta do endereço"]
    if issues:
        logger.warning("Endpoint Azure OpenAI inválido: %s.", "; ".join(issues))
        return None

    keys = [f"passo_{index + 1}" for index in range(len(steps) if steps else 5)]
    schema = {
        "type": "object",
        "properties": {key: {"type": "string"} for key in keys},
        "required": keys,
        "additionalProperties": False,
    }
    if steps:
        prompt = build_script_prompt(payload.task, steps)
    else:
        prompt = (
            "Crie exatamente cinco passos curtos em português brasileiro para ajudar uma pessoa "
            "idosa. O aparelho e a versão são desconhecidos: não afirme conhecer o modelo, "
            "não invente menus específicos e avise que os nomes podem variar. "
            "Não peça senhas ou dados pessoais. Cada passo deve ter no máximo 150 caracteres. "
            "Identifique cada passo pelo seu número.\n"
            f"Assunto: {topic}"
        )
    body = json.dumps({
        "model": deployment,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,
        "max_completion_tokens": 500,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "guide_details", "strict": True, "schema": schema},
        },
    }).encode("utf-8")
    base_url = endpoint.rstrip("/")
    if not base_url.endswith("/openai/v1"):
        base_url += "/openai/v1"
    request = urllib_request.Request(
        f"{base_url}/chat/completions",
        data=body,
        headers={"Content-Type": "application/json", "api-key": api_key},
        method="POST",
    )
    try:
        with urllib_request.build_opener(NoRedirect).open(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        logger.warning("Azure OpenAI retornou HTTP %s.", error.code)
        return None
    except URLError as error:
        logger.warning("Falha de conexão com Azure OpenAI (%s).", type(error.reason).__name__)
        return None
    except OSError as error:
        logger.warning("Falha de conexão com Azure OpenAI (%s).", type(error).__name__)
        return None
    except (UnicodeDecodeError, json.JSONDecodeError):
        logger.warning("Azure OpenAI retornou uma resposta ilegível.")
        return None
    choices = data.get("choices") if isinstance(data, dict) else None
    first = choices[0] if isinstance(choices, list) and choices else None
    message = first.get("message") if isinstance(first, dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    if steps:
        return combine_script_details(content, payload.steps, "Azure OpenAI")
    if not isinstance(content, str):
        logger.warning("Azure OpenAI retornou resposta inválida.")
        return None
    try:
        parsed = json.loads(content)
    except json.JSONDecodeError:
        logger.warning("Azure OpenAI retornou roteiro inválido.")
        return None
    generated = [parsed.get(key) for key in keys] if isinstance(parsed, dict) else None
    if (
        generated is None
        or any(not isinstance(step, str) or not step.strip() or len(step.strip()) > 150
               for step in generated)
        or len({step.strip().casefold() for step in generated}) != len(generated)
    ):
        logger.warning("Azure OpenAI retornou passos inválidos.")
        return None
    return [step.strip() for step in generated]


@app.get("/api/health")
def health() -> dict[str, str | int]:
    try:
        count = catalog_count()
    except (OSError, RuntimeError, sqlite3.Error) as error:
        raise HTTPException(status_code=503, detail="Banco local indisponível.") from error
    return {"status": "ok", "catalog_items": count, "vector_search": "sqlite-vec"}


@app.get("/api/ai/topics")
def ai_topics(category: Literal["Celular", "Streaming"]) -> dict[str, list[str]]:
    return {"topics": list(SAFE_TOPICS[category])}


@app.get("/api/devices/suggest")
def device_suggestions(
    q: str = Query(min_length=2, max_length=100),
    limit: int = Query(default=6, ge=1, le=10),
) -> dict[str, object]:
    query = q.strip()
    if len(query) < 2:
        raise HTTPException(status_code=422, detail="Digite pelo menos 2 caracteres.")
    try:
        results = suggest_devices(query, limit)
    except (OSError, RuntimeError, sqlite3.Error) as error:
        raise HTTPException(status_code=503, detail="Busca local indisponível.") from error
    return {"query": query, "results": results}


@app.post("/api/ai/script")
def create_video_script(payload: ScriptRequest) -> dict[str, object]:
    provider = os.getenv("CONECTAFACIL_AI_PROVIDER", "azure").strip().lower()
    if payload.generate_new and identify_generic_topic(payload.task, payload.device_type) is None:
        raise HTTPException(
            status_code=422,
            detail="Não foi possível identificar um assunto compatível. Reformule sem informar dados pessoais.",
        )
    if payload.generate_new and provider != "azure":
        raise HTTPException(status_code=503, detail="A geração deste roteiro requer o Azure OpenAI.")
    if provider == "azure":
        ai_steps = create_azure_script(payload)
    elif provider == "ollama":
        ai_steps = create_ollama_script(payload)
    else:
        logger.warning("Provedor de IA não reconhecido; usando roteiro local.")
        ai_steps = None
    if payload.generate_new and not ai_steps:
        raise HTTPException(status_code=503, detail="Não foi possível gerar o roteiro no Azure OpenAI.")
    source = provider if ai_steps else "local"
    steps = ai_steps or create_local_script(payload)
    return {
        "source": source,
        "steps": steps,
        "message": (
            "Roteiro com dicas produzidas pelo Azure OpenAI."
            if source == "azure"
            else "Roteiro produzido sem custo por API local."
            if source == "ollama"
            else "Roteiro produzido pelos passos cadastrados sem depender de serviço externo."
        ),
    }


@app.post("/api/devices")
def add_device(payload: DeviceRegistration) -> dict[str, object]:
    try:
        device, created = register_device(payload.category, payload.brand, payload.model)
    except (OSError, RuntimeError, sqlite3.Error) as error:
        raise HTTPException(status_code=503, detail="Não foi possível guardar o aparelho no catálogo.") from error
    return {"device": device, "created": created}


@app.post("/api/media/video-plan")
def create_video_plan(payload: VideoPlanRequest) -> dict[str, object]:
    duration_seconds = 3.2
    scenes = [
        {
            "scene": index + 1,
            "caption": step,
            "narration": step,
            "duration_seconds": duration_seconds,
        }
        for index, step in enumerate(payload.script)
    ]
    return {
        "task": payload.task,
        "format": "webm",
        "width": 1280,
        "height": 720,
        "captions": True,
        "narration": "piper",
        "illustrative_audio": False,
        "scenes": scenes,
        "duration_seconds": round(len(scenes) * duration_seconds, 1),
    }


@app.post("/api/media/narration")
def narration(payload: NarrationRequest) -> Response:
    try:
        audio = synthesize_narration(payload.text)
    except NarrationBusyError as error:
        raise HTTPException(status_code=429, detail="A voz está ocupada. Tente novamente.") from error
    except (FileNotFoundError, OSError) as error:
        raise HTTPException(status_code=503, detail="A voz não está disponível no servidor.") from error
    return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})


app.mount("/", StaticFiles(directory=FRONTEND_PATH, html=True), name="frontend")
