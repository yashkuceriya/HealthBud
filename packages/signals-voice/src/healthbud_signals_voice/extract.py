"""Voice features via librosa (Praat/Parselmouth optional upgrade path)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import librosa
import numpy as np
import soundfile as sf


def _snr_estimate(y: np.ndarray, sr: int) -> float:
    """Crude SNR: signal RMS / noise floor from high-frequency residual."""
    if y.size < sr // 4:
        return 0.0
    rms = float(np.sqrt(np.mean(np.square(y)) + 1e-12))
    # High-pass residual as noise proxy
    from scipy import signal as sp_signal

    sos = sp_signal.butter(4, 4000, "hp", fs=sr, output="sos")
    noise = sp_signal.sosfilt(sos, y)
    nrm = float(np.sqrt(np.mean(np.square(noise)) + 1e-12))
    db = 20 * np.log10((rms / nrm) + 1e-12)
    return float(np.clip(db, 0, 60))


def extract_voice_features(audio_path: Path | str) -> dict[str, Any]:
    path = Path(audio_path)
    y, sr = sf.read(str(path), always_2d=False)
    if y.ndim > 1:
        y = np.mean(y, axis=1)
    y = np.asarray(y, dtype=np.float32)
    duration = float(len(y) / sr)
    snr = _snr_estimate(y, sr)

    issues: list[str] = []
    if duration < 2.0:
        issues.append("clip_too_short")
    if snr < 10:
        issues.append("low_snr")

    y = librosa.effects.trim(y, top_db=30)[0]
    if y.size < 512:
        return {
            "voice": {
                "jitter_local": 0.0,
                "shimmer_local": 0.0,
                "hnr_db": 0.0,
                "mfcc_mean": [],
            },
            "capture_quality": {
                "voice_clip": {
                    "passed": False,
                    "score": 0.0,
                    "issues": issues + ["insufficient_audio"],
                    "duration_sec": duration,
                    "snr_estimate_db": snr,
                }
            },
        }

    f0, voiced_flag, _ = librosa.pyin(
        y,
        fmin=librosa.note_to_hz("C2"),
        fmax=librosa.note_to_hz("C7"),
        sr=sr,
    )
    periods = []
    for i in range(1, len(f0)):
        if (
            voiced_flag[i]
            and voiced_flag[i - 1]
            and f0[i] > 0
            and f0[i - 1] > 0
        ):
            p1 = 1.0 / f0[i]
            p0 = 1.0 / f0[i - 1]
            periods.append((p0, p1))
    if len(periods) < 5:
        jitter = 0.0
    else:
        p0 = np.array([p[0] for p in periods])
        p1 = np.array([p[1] for p in periods])
        jitter = float(np.mean(np.abs(p1 - p0)) / (np.mean(p0) + 1e-12))

    rms = librosa.feature.rms(y=y)[0]
    shimmer = float(np.std(rms) / (np.mean(rms) + 1e-12))

    harmonic, percussive = librosa.effects.hpss(y)
    hnr = float(
        10 * np.log10(
            (np.mean(harmonic**2) + 1e-12) / (np.mean(percussive**2) + 1e-12)
        )
    )

    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc_mean = [float(x) for x in np.mean(mfcc, axis=1)]

    score = min(1.0, duration / 10.0) * min(1.0, snr / 25.0)

    return {
        "voice": {
            "jitter_local": round(jitter, 6),
            "shimmer_local": round(shimmer, 6),
            "hnr_db": round(hnr, 6),
            "mfcc_mean": mfcc_mean,
        },
        "capture_quality": {
            "voice_clip": {
                "passed": len(issues) == 0 and score > 0.3,
                "score": round(float(score), 4),
                "issues": issues,
                "duration_sec": round(duration, 2),
                "snr_estimate_db": round(snr, 2),
            }
        },
    }
