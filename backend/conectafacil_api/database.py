"""SQLite persistence and sqlite-vec index management."""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

import sqlite_vec

from .catalog import load_catalog
from .vectorizer import VECTOR_DIMENSIONS, embed_text, normalize_text

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATABASE_PATH = BACKEND_ROOT / "data" / "conectafacil.sqlite3"
ACTIVE_CATEGORIES = ("Celular", "Streaming")
STREAMING_DISPLAY_NAMES = {"Prime Video": "Amazon Prime Video", "Max": "Max (HBO Max)"}


def database_path() -> Path:
    configured_path = os.environ.get("CONECTAFACIL_DB_PATH")
    return Path(configured_path).expanduser() if configured_path else DEFAULT_DATABASE_PATH


def connect() -> sqlite3.Connection:
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    try:
        connection.enable_load_extension(True)
        sqlite_vec.load(connection)
        connection.enable_load_extension(False)
    except (AttributeError, sqlite3.Error) as error:
        try:
            connection.enable_load_extension(False)
        except sqlite3.Error:
            pass
        connection.close()
        raise RuntimeError(
            "Não foi possível carregar sqlite-vec neste ambiente. "
            "Reinstale as dependências do backend."
        ) from error
    return connection


@contextmanager
def database_connection() -> Iterator[sqlite3.Connection]:
    connection = connect()
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def _embedding_text(device: dict[str, Any]) -> str:
    parts = (
        device["category"],
        device["brand"],
        device["model"],
        " ".join(device.get("aliases", [])),
    )
    return " ".join(part for part in parts if part)


def initialize_database() -> None:
    with database_connection() as connection:
        connection.executescript(
            f"""
            CREATE TABLE IF NOT EXISTS devices (
                id INTEGER PRIMARY KEY,
                category TEXT NOT NULL,
                brand TEXT NOT NULL,
                model TEXT NOT NULL,
                aliases TEXT NOT NULL DEFAULT '[]',
                source TEXT NOT NULL,
                source_url TEXT,
                UNIQUE(category, brand, model)
            );
            CREATE VIRTUAL TABLE IF NOT EXISTS device_vectors USING vec0(
                embedding float[{VECTOR_DIMENSIONS}]
            );
            """
        )

        obsolete_devices = connection.execute(
            "SELECT id FROM devices WHERE category NOT IN (?, ?)",
            ACTIVE_CATEGORIES,
        ).fetchall()
        for device in obsolete_devices:
            connection.execute(
                "DELETE FROM device_vectors WHERE rowid = ?",
                (device["id"],),
            )
        connection.execute(
            "DELETE FROM devices WHERE category NOT IN (?, ?)",
            ACTIVE_CATEGORIES,
        )

        for device in load_catalog():
            connection.execute(
                """
                INSERT OR IGNORE INTO devices
                    (category, brand, model, aliases, source, source_url)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    device["category"],
                    device["brand"],
                    device["model"],
                    json.dumps(device.get("aliases", []), ensure_ascii=False),
                    device.get("source", "ConectaFácil - catálogo demonstrativo"),
                    device.get("source_url"),
                ),
            )

        devices = connection.execute("SELECT * FROM devices").fetchall()
        for device in devices:
            vector_exists = connection.execute(
                "SELECT 1 FROM device_vectors WHERE rowid = ?",
                (device["id"],),
            ).fetchone()
            if vector_exists:
                continue
            item = dict(device)
            item["aliases"] = json.loads(item["aliases"])
            connection.execute(
                "INSERT INTO device_vectors(rowid, embedding) VALUES (?, ?)",
                (device["id"], sqlite_vec.serialize_float32(embed_text(_embedding_text(item)))),
            )


def suggest_devices(query: str, limit: int = 6) -> list[dict[str, Any]]:
    query_vector = sqlite_vec.serialize_float32(embed_text(query))
    with database_connection() as connection:
        matches = connection.execute(
            """
            SELECT d.id, d.category, d.brand, d.model, d.source, d.source_url,
                   v.distance
            FROM device_vectors AS v
            JOIN devices AS d ON d.id = v.rowid
            WHERE v.embedding MATCH ? AND k = ?
            ORDER BY v.distance
            """,
            (query_vector, limit),
        ).fetchall()

    results = []
    normalized_query = normalize_text(query)
    for row in matches:
        distance = float(row["distance"])
        brand = row["brand"]
        model = row["model"]
        if row["category"] == "Streaming":
            label = STREAMING_DISPLAY_NAMES.get(brand, brand)
        else:
            label = model if normalize_text(model).startswith(f"{normalize_text(brand)} ") else f"{brand} {model}".strip()
        exact_name_match = normalized_query in {
            normalize_text(row["brand"]),
            normalize_text(row["model"]),
            normalize_text(label),
        }
        results.append(
            {
                "id": row["id"],
                "category": row["category"],
                "brand": row["brand"],
                "model": row["model"],
                "label": label,
                "source": row["source"],
                "source_url": row["source_url"],
                "distance": round(distance, 4),
                "similarity": 1.0 if exact_name_match else round(max(0.0, 1.0 - distance / 2.0), 4),
            }
        )
    return results


def catalog_count() -> int:
    with database_connection() as connection:
        row = connection.execute("SELECT COUNT(*) AS count FROM devices").fetchone()
    return int(row["count"])


def register_device(category: str, brand: str, model: str) -> tuple[dict[str, str], bool]:
    with database_connection() as connection:
        connection.execute("BEGIN IMMEDIATE")
        for existing in connection.execute(
            "SELECT category, brand, model FROM devices WHERE category = ?", (category,)
        ):
            if (
                normalize_text(existing["brand"]) == normalize_text(brand)
                and normalize_text(existing["model"]) == normalize_text(model)
            ):
                return dict(existing), False

        device = {
            "category": category,
            "brand": brand,
            "model": model,
            "aliases": [],
        }
        cursor = connection.execute(
            """
            INSERT INTO devices (category, brand, model, aliases, source)
            VALUES (?, ?, ?, '[]', ?)
            """,
            (category, brand, model, "Informado por usuário (não verificado)"),
        )
        connection.execute(
            "INSERT INTO device_vectors(rowid, embedding) VALUES (?, ?)",
            (cursor.lastrowid, sqlite_vec.serialize_float32(embed_text(_embedding_text(device)))),
        )
        return {"category": category, "brand": brand, "model": model}, True
