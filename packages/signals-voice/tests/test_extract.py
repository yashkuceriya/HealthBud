"""Smoke tests for voice feature extraction on synthetic tones."""

from __future__ import annotations

import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

from healthbud_signals_voice import extract_voice_features


def _write_tone(f0: float, duration: float, sr: int = 22050) -> Path:
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    y = 0.6 * np.sin(2 * np.pi * f0 * t).astype(np.float32)
    y += 0.005 * np.random.default_rng(0).standard_normal(y.size).astype(np.float32)
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
    sf.write(tmp.name, y, sr)
    return Path(tmp.name)


def test_extract_voice_features_clean_tone() -> None:
    path = _write_tone(220.0, duration=4.0)
    out = extract_voice_features(path)
    assert "voice" in out
    voice = out["voice"]
    assert voice["jitter_local"] >= 0
    assert voice["shimmer_local"] >= 0
    assert isinstance(voice["mfcc_mean"], list)
    cq = out["capture_quality"]["voice_clip"]
    assert cq["duration_sec"] == _rounded(4.0)
    path.unlink(missing_ok=True)


def test_extract_voice_features_short_clip_fails_quality() -> None:
    path = _write_tone(220.0, duration=1.0)
    out = extract_voice_features(path)
    cq = out["capture_quality"]["voice_clip"]
    assert cq["passed"] is False
    assert "clip_too_short" in cq["issues"]
    path.unlink(missing_ok=True)


def _rounded(x: float) -> float:
    return round(x, 2)
