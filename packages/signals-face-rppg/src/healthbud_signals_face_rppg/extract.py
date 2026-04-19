"""rPPG using POS (Plane-Orthogonal-to-Skin) on a face/cheek ROI.

Reference: Wang et al., "Algorithmic Principles of Remote PPG", IEEE TBME 2017.
Face detection uses an OpenCV Haar cascade — good enough for stable, well-lit
captures and ships with opencv-python without extra weights.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import cv2
import numpy as np


_FACE_CASCADE: cv2.CascadeClassifier | None = None


def _face_cascade() -> cv2.CascadeClassifier:
    global _FACE_CASCADE
    if _FACE_CASCADE is None:
        path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        _FACE_CASCADE = cv2.CascadeClassifier(path)
    return _FACE_CASCADE


def _detect_face(gray: np.ndarray) -> tuple[int, int, int, int] | None:
    cascade = _face_cascade()
    faces = cascade.detectMultiScale(gray, scaleFactor=1.2, minNeighbors=5, minSize=(80, 80))
    if len(faces) == 0:
        return None
    # Largest face
    f = max(faces, key=lambda b: b[2] * b[3])
    return tuple(int(v) for v in f)  # type: ignore[return-value]


def _cheek_roi(face: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    """Inner cheeks/forehead band — avoids eyes (motion) and mouth (specular)."""
    x, y, w, h = face
    rx = x + int(0.18 * w)
    ry = y + int(0.30 * h)
    rw = int(0.64 * w)
    rh = int(0.40 * h)
    return rx, ry, rw, rh


def _pos_signal(rgb_means: np.ndarray, fs: float) -> np.ndarray:
    """POS algorithm. rgb_means is (N, 3); returns 1D pulse signal length N."""
    n = rgb_means.shape[0]
    win = max(8, int(1.6 * fs))  # ~1.6s window
    if n <= win:
        return np.zeros(n, dtype=np.float32)
    H = np.zeros(n, dtype=np.float32)
    for i in range(win, n):
        block = rgb_means[i - win + 1 : i + 1]  # (win, 3)
        mean = block.mean(axis=0) + 1e-9
        Cn = block / mean - 1.0  # (win, 3)
        # Projection onto plane orthogonal to skin tone
        # S1 = Gn - Bn, S2 = Gn + Bn - 2*Rn
        S1 = Cn[:, 1] - Cn[:, 2]
        S2 = Cn[:, 1] + Cn[:, 2] - 2 * Cn[:, 0]
        sigma1 = float(np.std(S1))
        sigma2 = float(np.std(S2)) + 1e-9
        h = S1 + (sigma1 / sigma2) * S2
        h -= h.mean()
        H[i - win + 1 : i + 1] += h
    return H


def _hr_from_signal(sig: np.ndarray, fs: float) -> tuple[float, float]:
    """Return (hr_bpm, snr) using FFT peak in 40–180 bpm band."""
    if sig.size < int(4 * fs):
        return 0.0, 0.0
    sig = sig - sig.mean()
    # Hann window to reduce leakage
    sig = sig * np.hanning(sig.size)
    spectrum = np.fft.rfft(sig)
    freqs = np.fft.rfftfreq(sig.size, d=1.0 / fs)
    bpm = freqs * 60.0
    band = (bpm >= 40) & (bpm <= 180)
    if not band.any():
        return 0.0, 0.0
    power = (spectrum.real**2 + spectrum.imag**2)
    band_power = power[band]
    band_bpm = bpm[band]
    idx = int(np.argmax(band_power))
    peak = float(band_power[idx])
    # SNR: peak ± 6 bpm vs rest of band
    near = (band_bpm >= band_bpm[idx] - 6) & (band_bpm <= band_bpm[idx] + 6)
    rest = band_power[~near].sum() + 1e-9
    snr = float(band_power[near].sum() / rest)
    return float(band_bpm[idx]), snr


def extract_rppg_features(video_path: Path | str) -> dict[str, Any]:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise FileNotFoundError(video_path)
    fs = cap.get(cv2.CAP_PROP_FPS) or 30.0

    rgb_means: list[np.ndarray] = []
    motions: list[float] = []
    prev_gray: np.ndarray | None = None
    face_box: tuple[int, int, int, int] | None = None
    frames = 0
    face_misses = 0

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frames += 1
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        if prev_gray is not None:
            motions.append(float(np.mean(np.abs(gray.astype(np.float32) - prev_gray))))
        prev_gray = gray

        # Re-detect every 30 frames (or if missing)
        if face_box is None or frames % 30 == 0:
            f = _detect_face(gray)
            if f is not None:
                face_box = f
            else:
                face_misses += 1

        if face_box is None:
            continue

        rx, ry, rw, rh = _cheek_roi(face_box)
        rx = max(0, min(rx, frame.shape[1] - 1))
        ry = max(0, min(ry, frame.shape[0] - 1))
        rw = max(1, min(rw, frame.shape[1] - rx))
        rh = max(1, min(rh, frame.shape[0] - ry))
        roi = frame[ry : ry + rh, rx : rx + rw]
        if roi.size == 0:
            continue
        # BGR → RGB mean
        bgr_mean = roi.reshape(-1, 3).mean(axis=0)
        rgb_means.append(np.array([bgr_mean[2], bgr_mean[1], bgr_mean[0]], dtype=np.float32))
    cap.release()

    seconds = frames / fs if frames else 0.0
    motion_score = float(np.mean(motions)) if motions else 1.0
    face_detect_ratio = (
        1.0 - face_misses / max(1, frames // 30 + 1) if frames else 0.0
    )

    issues: list[str] = []
    if seconds < 8:
        issues.append("video_too_short")
    if motion_score >= 0.15:
        issues.append("too_much_motion")
    if face_detect_ratio < 0.7:
        issues.append("face_not_detected")

    hr: float | None = None
    snr = 0.0
    if len(rgb_means) >= int(4 * fs) and not issues:
        arr = np.stack(rgb_means, axis=0)
        sig = _pos_signal(arr, fs)
        hr_val, snr = _hr_from_signal(sig, fs)
        if 40 <= hr_val <= 180 and snr >= 0.7:
            hr = round(hr_val, 1)
        else:
            issues.append("low_snr")

    passed = hr is not None and not issues
    score = float(np.clip(min(1.0, snr / 2.0) * (1.0 - motion_score * 3), 0, 1))

    return {
        "face_rppg": {
            "resting_hr_bpm": int(round(hr)) if hr is not None else None,
            "hrv_rmssd_ms": None,
            "snr": round(snr, 3),
        },
        "capture_quality": {
            "face_video": {
                "passed": passed,
                "score": round(score, 4),
                "issues": issues,
                "seconds_usable": round(seconds, 2),
                "motion_score": round(motion_score, 4),
                "face_detect_ratio": round(face_detect_ratio, 3),
                "snr_estimate": round(snr, 3),
            }
        },
    }
