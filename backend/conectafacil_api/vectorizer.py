"""Lightweight, deterministic character n-gram vectors for local retrieval."""

from __future__ import annotations

import hashlib
import math
import unicodedata

VECTOR_DIMENSIONS = 256


def normalize_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text.casefold())
    without_accents = "".join(
        character for character in normalized
        if not unicodedata.combining(character)
    )
    return " ".join(without_accents.split())


def embed_text(text: str) -> list[float]:
    normalized = normalize_text(text)
    padded = f"  {normalized}  "
    vector = [0.0] * VECTOR_DIMENSIONS

    for size in range(2, 5):
        for start in range(max(0, len(padded) - size + 1)):
            gram = padded[start:start + size].encode("utf-8")
            digest = hashlib.blake2b(gram, digest_size=8).digest()
            number = int.from_bytes(digest, "little")
            index = number % VECTOR_DIMENSIONS
            sign = 1.0 if number & (1 << 63) else -1.0
            vector[index] += sign

    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude:
        vector = [value / magnitude for value in vector]
    return vector
