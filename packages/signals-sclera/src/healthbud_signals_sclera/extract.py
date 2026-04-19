"""Scleral yellow-index from eye-region photo.

Pipeline:
  1. Detect eye(s) via Haar cascade (ships with opencv).
  2. Inside each eye box, segment the sclera (low-saturation high-value pixels
     excluding the iris/pupil).
  3. Convert sclera pixels to CIELAB; yellow-index ≈ normalized b* over white-point.

This is still smartphone-grade approximation, but it isolates actual sclera
pixels rather than guessing from a hardcoded face crop.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import cv2
import numpy as np


_EYE_CASCADE: cv2.CascadeClassifier | None = None


def _eye_cascade() -> cv2.CascadeClassifier:
    global _EYE_CASCADE
    if _EYE_CASCADE is None:
        path = cv2.data.haarcascades + "haarcascade_eye.xml"
        _EYE_CASCADE = cv2.CascadeClassifier(path)
    return _EYE_CASCADE


def _segment_sclera(eye_bgr: np.ndarray) -> np.ndarray:
    """Boolean mask of sclera pixels inside an eye crop."""
    hsv = cv2.cvtColor(eye_bgr, cv2.COLOR_BGR2HSV)
    sat = hsv[..., 1]
    val = hsv[..., 2]
    sclera = (sat < 60) & (val > 140)
    # Drop the central iris/pupil column band
    h, w = eye_bgr.shape[:2]
    cy = h // 2
    cx = w // 2
    iris_radius = int(min(h, w) * 0.22)
    yy, xx = np.ogrid[:h, :w]
    iris_mask = (yy - cy) ** 2 + (xx - cx) ** 2 <= iris_radius**2
    sclera[iris_mask] = False
    return sclera


def extract_sclera_features(image_path: Path | str) -> dict[str, Any]:
    bgr = cv2.imread(str(image_path))
    if bgr is None:
        raise FileNotFoundError(image_path)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    eyes = _eye_cascade().detectMultiScale(
        gray, scaleFactor=1.15, minNeighbors=5, minSize=(40, 40)
    )

    issues: list[str] = []
    sclera_pixels_lab: list[np.ndarray] = []
    eye_count = 0

    for (x, y, w, h) in eyes:
        eye = bgr[y : y + h, x : x + w]
        mask = _segment_sclera(eye)
        if mask.sum() < 80:
            continue
        eye_count += 1
        rgb = cv2.cvtColor(eye, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        lab = cv2.cvtColor((rgb * 255).astype(np.uint8), cv2.COLOR_RGB2LAB)
        sclera_pixels_lab.append(lab[mask])

    if eye_count == 0:
        issues.append("eye_not_detected")
        return {
            "eye": {"sclera_yellow_index": None},
            "capture_quality": {
                "sclera_photo": {
                    "passed": False,
                    "score": 0.0,
                    "issues": issues,
                    "eye_count": 0,
                }
            },
        }

    pixels = np.concatenate(sclera_pixels_lab, axis=0)
    # LAB b* (yellow-blue): cv2 stores 0..255 mapped from CIELAB ±128.
    # Map back: b_signed = b - 128
    b_signed = pixels[:, 2].astype(np.float32) - 128.0
    # Yellow index ≈ b* shifted so 0 = neutral, then squashed to 0..1 over [0, 25]
    yellow = float(np.clip(np.median(b_signed) / 25.0, 0.0, 1.0))

    score = float(min(1.0, eye_count / 2.0) * min(1.0, pixels.shape[0] / 1500.0))
    passed = score >= 0.4 and not issues

    return {
        "eye": {"sclera_yellow_index": round(yellow, 4)},
        "capture_quality": {
            "sclera_photo": {
                "passed": passed,
                "score": round(score, 4),
                "issues": issues,
                "eye_count": int(eye_count),
                "sclera_pixel_count": int(pixels.shape[0]),
            }
        },
    }
