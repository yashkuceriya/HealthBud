"""Tongue feature extraction: color calibration → segmentation → LAB + LBP coating proxy."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from skimage import color as skcolor
from skimage.feature import local_binary_pattern

from .calibrate import apply_von_kries, find_white_patch


@dataclass
class TongueFeatures:
    lab_body_mean: dict[str, float]
    coating: dict[str, float]
    shape: dict[str, float]
    quality: dict[str, Any]


def _segment_tongue_rgb(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Return binary mask (H,W) and masked RGB tongue region."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    # Pink/red tongue range (wide to tolerate lighting)
    lower = np.array([0, 40, 40])
    upper = np.array([25, 255, 255])
    m1 = cv2.inRange(hsv, lower, upper)
    lower2 = np.array([160, 40, 40])
    upper2 = np.array([180, 255, 255])
    m2 = cv2.inRange(hsv, lower2, upper2)
    mask = cv2.bitwise_or(m1, m2)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    # Keep largest contour
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return mask, np.zeros_like(rgb)
    cnt = max(contours, key=cv2.contourArea)
    hull = np.zeros_like(mask)
    cv2.drawContours(hull, [cnt], -1, 255, thickness=-1)
    masked = rgb.copy()
    masked[hull == 0] = 0
    return hull, masked


def _lbp_mean_gray(gray: np.ndarray, mask: np.ndarray) -> float:
    if gray.size == 0 or mask.sum() < 100:
        return 0.0
    lbp = local_binary_pattern(gray, P=8, R=1, method="uniform")
    vals = lbp[mask > 0]
    return float(np.mean(vals)) if vals.size else 0.0


def _quality_score(rgb: np.ndarray, mask: np.ndarray) -> tuple[float, list[str]]:
    issues: list[str] = []
    m = (mask > 0).astype(np.float64)
    frac = float(m.sum() / (mask.shape[0] * mask.shape[1] + 1e-6))
    if frac < 0.02:
        issues.append("tongue_region_small")
    blur = cv2.Laplacian(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), cv2.CV_64F).var()
    score = min(1.0, frac * 10) * min(1.0, blur / 150.0)
    if blur < 50:
        issues.append("possibly_blurry")
    return float(np.clip(score, 0, 1)), issues


def extract_tongue_features(image_path: Path | str) -> dict[str, Any]:
    """Load image and return partial daily_record `tongue` + quality for tongue_photo.

    Applies von Kries color calibration when a white reference patch is detected.
    Calibration status is reported under ``capture_quality.tongue_photo.calibration``.
    """
    path = Path(image_path)
    bgr = cv2.imread(str(path))
    if bgr is None:
        raise FileNotFoundError(path)
    rgb_raw = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)

    calib = find_white_patch(rgb_raw)
    if calib is not None:
        rgb = apply_von_kries(rgb_raw, calib)
        calib_meta = {
            "applied": True,
            "quality": round(calib.quality, 3),
            "gains": [round(g, 3) for g in calib.gains],
        }
    else:
        rgb = rgb_raw
        calib_meta = {"applied": False, "quality": 0.0, "gains": [1.0, 1.0, 1.0]}

    mask, masked = _segment_tongue_rgb(rgb)
    q, issues = _quality_score(rgb, mask)
    if not calib_meta["applied"]:
        issues.append("no_white_reference")

    tongue_pixels = masked[mask > 0]
    if tongue_pixels.size == 0:
        lab_mean = {"L": 0.0, "a": 0.0, "b": 0.0}
    else:
        # LAB on masked region
        lab = skcolor.rgb2lab(masked / 255.0)
        m = mask > 0
        L = lab[m, 0]
        a = lab[m, 1]
        b = lab[m, 2]
        lab_mean = {
            "L": float(np.mean(L)),
            "a": float(np.mean(a)),
            "b": float(np.mean(b)),
        }

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    # Coating proxy: outer band vs inner (rough): dilate mask erode
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))
    eroded = cv2.erode(mask, kernel, iterations=1)
    edge_band = cv2.subtract(mask, eroded)
    inner = eroded > 0
    outer = edge_band > 0
    lbp_inner = _lbp_mean_gray(gray, inner.astype(np.uint8) * 255)
    lbp_outer = _lbp_mean_gray(gray, outer.astype(np.uint8) * 255)
    thickness = float(np.clip(abs(lbp_outer - lbp_inner) / 20.0, 0, 1))
    coverage = float(np.sum(mask > 0) / (rgb.shape[0] * rgb.shape[1]))
    yellow = float(np.clip((lab_mean["b"] - 5) / 25.0, 0, 1)) if tongue_pixels.size else 0.0

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    area_ratio = 0.0
    scallop = 0.0
    if contours:
        cnt = max(contours, key=cv2.contourArea)
        area = cv2.contourArea(cnt)
        area_ratio = float(np.clip(area / (rgb.shape[0] * rgb.shape[1]), 0, 1))
        peri = cv2.arcLength(cnt, True)
        if peri > 0:
            hull = cv2.convexHull(cnt)
            hull_area = cv2.contourArea(hull)
            scallop = float(np.clip(1.0 - area / (hull_area + 1e-6), 0, 1))

    return {
        "tongue": {
            "lab_body_mean": lab_mean,
            "coating": {
                "coverage_pct": round(coverage * 100, 2),
                "thickness_score": round(thickness, 4),
                "yellow_index": round(yellow, 4),
            },
            "shape": {
                "area_ratio": round(area_ratio, 4),
                "edge_scallop_score": round(scallop, 4),
            },
        },
        "capture_quality": {
            "tongue_photo": {
                "passed": q >= 0.35 and len(issues) == 0,
                "score": round(q, 4),
                "issues": issues,
                "calibration": calib_meta,
            }
        },
    }
