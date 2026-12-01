"""FastAPI application for device suggestions and the responsive frontend."""

from __future__ import annotations

import sqlite3
import json
import os
from urllib import request as urllib_request
from urllib.error import URLError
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

FRONTEND_PATH = Path(__file__).resolve().parents[2] / "frontend"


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


def create_ollama_script(payload: ScriptRequest) -> list[str] | None:
    ollama_url = os.getenv("CONECTAFACIL_OLLAMA_URL")
    if not ollama_url:
        return None

    prompt = (
        "Você escreve roteiros curtos e seguros para idosos. "
        "Retorne um JSON com a chave 'steps', contendo de 3 a 8 frases curtas em português. "
        "Não invente menus que não estejam nos passos fornecidos.\n\n"
        f"Tarefa: {payload.task}\n"
        f"Categoria: {payload.device_type}\n"
        f"Marca: {payload.brand}\n"
        f"Modelo: {payload.model}\n"
        f"Passos confirmados: {json.dumps(payload.steps, ensure_ascii=False)}"
    )
    body = json.dumps({
        "model": os.getenv("CONECTAFACIL_OLLAMA_MODEL", "llama3.2"),
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
        "format": "json",
    }).encode("utf-8")
    req = urllib_request.Request(
        ollama_url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib_request.urlopen(req, timeout=12) as response:
            data = json.loads(response.read().decode("utf-8"))
    except (OSError, URLError, json.JSONDecodeError):
        return None

    content = data.get("message", {}).get("content", "")
    try:
        parsed = json.loads(content)
        steps = [str(step).strip() for step in parsed.get("steps", []) if str(step).strip()]
    except json.JSONDecodeError:
        return None
    return steps[:8] if 3 <= len(steps) <= 8 else None


@app.get("/api/health")
def health() -> dict[str, str | int]:
    try:
        count = catalog_count()
    except (OSError, RuntimeError, sqlite3.Error) as error:
        raise HTTPException(status_code=503, detail="Banco local indisponível.") from error
    return {"status": "ok", "catalog_items": count, "vector_search": "sqlite-vec"}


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
    ai_steps = create_ollama_script(payload)
    source = "ollama" if ai_steps else "local"
    steps = ai_steps or create_local_script(payload)
    return {
        "source": source,
        "steps": steps,
        "message": "Roteiro produzido sem custo por API local."
        if source == "ollama"
        else "Roteiro produzido pelos passos revisados sem depender de serviço externo.",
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
