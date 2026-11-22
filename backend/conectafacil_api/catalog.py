"""Small local seed catalog; replaceable with a reviewed open-data import."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

CATALOG_PATH = Path(__file__).resolve().parents[1] / "data" / "catalog_seed.json"


def load_catalog() -> list[dict[str, Any]]:
    with CATALOG_PATH.open(encoding="utf-8") as catalog_file:
        data = json.load(catalog_file)
    if not isinstance(data, list):
        raise ValueError("O catálogo local deve ser uma lista de aparelhos.")
    return data
