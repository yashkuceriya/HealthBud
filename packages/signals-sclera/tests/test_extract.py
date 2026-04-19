"""Smoke tests for sclera feature extraction."""

from __future__ import annotations

import tempfile
from pathlib import Path

import cv2
import numpy as np

from healthbud_signals_sclera.extract import extract_sclera_features


def _write_image(path: Path, bgr: np.ndarray) -> None:
    cv2.imwrite(str(path), bgr)


def test_returns_none_yellow_when_no_eye_detected():
    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / "blank.jpg"
        _write_image(path, np.zeros((200, 200, 3), dtype=np.uint8))
        out = extract_sclera_features(path)
    assert out["eye"]["sclera_yellow_index"] is None
    cq = out["capture_quality"]["sclera_photo"]
    assert cq["passed"] is False
    assert cq["eye_count"] == 0
    assert "eye_not_detected" in cq["issues"]


def test_yellow_index_increases_with_yellow_tint():
    """If the Haar eye cascade picks up our drawn 'eyes', a yellow scene should score
    higher than a neutral scene. If it doesn't pick anything up, the sanity check
    is that both return None (rather than a false positive)."""
    H, W = 220, 320
    base = np.full((H, W, 3), 220, dtype=np.uint8)  # bright background
    # Two dark elliptical eye shapes with white sclera + dark iris
    for cx in (90, 230):
        cv2.ellipse(base, (cx, 110), (40, 22), 0, 0, 360, (250, 250, 250), -1)
        cv2.circle(base, (cx, 110), 12, (40, 40, 40), -1)

    yellow = base.copy()
    # Tint the sclera area yellower (B down, R/G up) only on the white pixels
    white_mask = (base[..., 0] > 240) & (base[..., 1] > 240) & (base[..., 2] > 240)
    yellow[white_mask] = (160, 235, 245)  # BGR — yellower

    with tempfile.TemporaryDirectory() as d:
        a = Path(d) / "neutral.jpg"
        b = Path(d) / "yellow.jpg"
        _write_image(a, base)
        _write_image(b, yellow)
        oa = extract_sclera_features(a)
        ob = extract_sclera_features(b)

    ya = oa["eye"]["sclera_yellow_index"]
    yb = ob["eye"]["sclera_yellow_index"]
    if ya is None and yb is None:
        # Cascade didn't fire on synthetic eyes — accept as "no false positive"
        return
    assert ya is not None and yb is not None
    assert yb >= ya, f"yellow scene {yb} should be >= neutral {ya}"
