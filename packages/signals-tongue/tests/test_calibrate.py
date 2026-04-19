"""Tests for color calibration."""

from __future__ import annotations

import numpy as np

from healthbud_signals_tongue.calibrate import apply_von_kries, find_white_patch


def _scene_with_white_patch(tint: tuple[float, float, float]) -> np.ndarray:
    """Build a 240x240 RGB image: tinted background + a clean white square."""
    rgb = np.zeros((240, 240, 3), dtype=np.uint8)
    rgb[..., 0] = int(np.clip(120 * tint[0], 0, 255))
    rgb[..., 1] = int(np.clip(120 * tint[1], 0, 255))
    rgb[..., 2] = int(np.clip(120 * tint[2], 0, 255))
    # Bright neutral patch (the "white reference"), tinted by the same scene light
    px = int(np.clip(245 * tint[0], 0, 255))
    py = int(np.clip(245 * tint[1], 0, 255))
    pz = int(np.clip(245 * tint[2], 0, 255))
    rgb[40:120, 40:200] = (px, py, pz)
    return rgb


def test_finds_white_patch_under_warm_tint():
    img = _scene_with_white_patch((1.05, 1.0, 0.85))  # warm scene
    calib = find_white_patch(img)
    assert calib is not None
    # Patch should be where we placed it
    x, y, w, h = calib.patch_bbox
    assert 30 <= x <= 50 and 30 <= y <= 50 and w >= 100 and h >= 60
    # Blue gain should be > 1 (boost B to neutralize warm tint), R gain < 1
    assert calib.gains[2] > calib.gains[0]


def test_no_white_patch_returns_none():
    rgb = np.full((200, 200, 3), 90, dtype=np.uint8)  # uniform mid-gray
    assert find_white_patch(rgb) is None


def test_apply_von_kries_neutralizes_patch():
    img = _scene_with_white_patch((1.1, 1.0, 0.8))
    calib = find_white_patch(img)
    assert calib is not None
    corrected = apply_von_kries(img, calib)
    # Mean over the patch should be roughly neutral after correction
    patch = corrected[40:120, 40:200].astype(np.float32).mean(axis=(0, 1))
    spread = patch.max() - patch.min()
    assert spread < 8, f"Channels still imbalanced after correction: {patch}"
