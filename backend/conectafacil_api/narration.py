"""Generate Brazilian Portuguese narration using the locally installed Piper voice."""

from __future__ import annotations

import io
import threading
import wave
from functools import lru_cache
from pathlib import Path

from piper import PiperVoice, SynthesisConfig

VOICE_PATH = Path(__file__).resolve().parents[1] / "data" / "voices" / "pt_BR-faber-medium.onnx"
_synthesis_lock = threading.Lock()


class NarrationBusyError(Exception):
    """The local speech engine is already in use."""


@lru_cache(maxsize=1)
def load_voice() -> PiperVoice:
    if not VOICE_PATH.is_file() or not Path(f"{VOICE_PATH}.json").is_file():
        raise FileNotFoundError("Modelo de voz Piper não instalado.")
    return PiperVoice.load(VOICE_PATH)


def synthesize_narration(text: str) -> bytes:
    if not _synthesis_lock.acquire(blocking=False):
        raise NarrationBusyError("O serviço de voz está ocupado.")
    try:
        voice = load_voice()
        output = io.BytesIO()
        with wave.open(output, "wb") as wav:
            voice.synthesize_wav(text, wav, syn_config=SynthesisConfig(length_scale=1.15))
        return output.getvalue()
    finally:
        _synthesis_lock.release()
