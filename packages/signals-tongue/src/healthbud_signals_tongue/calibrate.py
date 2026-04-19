"""Color calibration: locate a white reference patch (e.g. A4 paper) and apply
von Kries chromatic adaptation. Required for any color-driven signal per
BrainLift v2 §6.3.

The detector is intentionally simple: find the largest near-white, low-saturation
region with high lightness. Returns None if no convincing reference is present;
callers should refuse to compute calibrated metrics in that case.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class CalibrationResult:
    gains: tuple[float, float, float]  # per-channel R, G, B multipliers
    patch_bbox: tuple[int, int, int, int]  # x, y, w, h
    patch_mean_rgb: tuple[float, float, float]
    quality: float  # 0..1; 0 = nothing detected, 1 = clean white patch


def find_white_patch(rgb: np.ndarray) -> CalibrationResult | None:
    """Locate the largest convincing near-white region. Returns None if none found."""
    if rgb.ndim != 3 or rgb.shape[2] != 3:
        return None
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    # Low saturation + high value
    sat = hsv[..., 1]
    val = hsv[..., 2]
    candidate = ((sat < 70) & (val > 200)).astype(np.uint8) * 255

    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9))
    candidate = cv2.morphologyEx(candidate, cv2.MORPH_OPEN, kernel, iterations=1)
    candidate = cv2.morphologyEx(candidate, cv2.MORPH_CLOSE, kernel, iterations=1)

    contours, _ = cv2.findContours(
        candidate, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )
    if not contours:
        return None

    H, W = rgb.shape[:2]
    img_area = float(H * W)
    best = None
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < img_area * 0.005:  # less than 0.5% of frame
            continue
        x, y, w, h = cv2.boundingRect(cnt)
        # Prefer compact rectangular patches (paper edges are clean)
        rect_fill = area / max(1.0, float(w * h))
        if rect_fill < 0.6:
            continue
        if best is None or area > best[0]:
            best = (area, (x, y, w, h), rect_fill)

    if best is None:
        return None

    _, (x, y, w, h), rect_fill = best
    patch = rgb[y : y + h, x : x + w]
    mean = patch.reshape(-1, 3).mean(axis=0)
    if mean.min() < 180:  # not bright enough to be a white reference
        return None

    target = float(mean.mean())  # neutralize toward channel mean (gray-world style)
    gains = (
        float(target / max(1.0, mean[0])),
        float(target / max(1.0, mean[1])),
        float(target / max(1.0, mean[2])),
    )
    quality = float(min(1.0, (mean.mean() - 180) / 75) * rect_fill)
    return CalibrationResult(
        gains=gains,
        patch_bbox=(int(x), int(y), int(w), int(h)),
        patch_mean_rgb=(float(mean[0]), float(mean[1]), float(mean[2])),
        quality=quality,
    )


def apply_von_kries(rgb: np.ndarray, calib: CalibrationResult) -> np.ndarray:
    """Apply per-channel diagonal von Kries gains."""
    out = rgb.astype(np.float32)
    out[..., 0] *= calib.gains[0]
    out[..., 1] *= calib.gains[1]
    out[..., 2] *= calib.gains[2]
    return np.clip(out, 0, 255).astype(np.uint8)
