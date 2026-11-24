"""FastAPI application for device suggestions and the responsive frontend."""

from __future__ import annotations

import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path
from collections.abc import AsyncIterator

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles

from .database import catalog_count, initialize_database, suggest_devices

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


app.mount("/", StaticFiles(directory=FRONTEND_PATH, html=True), name="frontend")
