"""POS rPPG sanity checks using a synthetic pulse-modulated 'face' video."""

from __future__ import annotations

import tempfile
from pathlib import Path

import cv2
import numpy as np
import pytest

from healthbud_signals_face_rppg.extract import (
    _hr_from_signal,
    _pos_signal,
    extract_rppg_features,
)


def _make_synthetic_face_video(
    path: Path, hr_bpm: float = 72.0, seconds: float = 12.0, fps: int = 30
) -> None:
    """Render a face-shaped bright blob whose green channel oscillates at hr_bpm.

    The Haar face detector should pick up the elliptical 'face' against a
    contrasting background.
    """
    H, W = 240, 320
    n = int(seconds * fps)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, fps, (W, H))
    cx, cy = W // 2, H // 2 - 10
    for i in range(n):
        frame = np.full((H, W, 3), 30, dtype=np.uint8)  # dark background
        phase = 2 * np.pi * (hr_bpm / 60.0) * (i / fps)
        # Skin tone with green-channel oscillation (~2% modulation)
        g_mod = 1.0 + 0.02 * np.sin(phase)
        skin = (200, int(np.clip(180 * g_mod, 0, 255)), 170)  # BGR
        cv2.ellipse(frame, (cx, cy), (70, 95), 0, 0, 360, skin, -1)
        # Fake eyes for some structure
        cv2.circle(frame, (cx - 25, cy - 20), 6, (40, 40, 40), -1)
        cv2.circle(frame, (cx + 25, cy - 20), 6, (40, 40, 40), -1)
        writer.write(frame)
    writer.release()


def test_pos_signal_recovers_known_frequency():
    fs = 30.0
    seconds = 10.0
    n = int(seconds * fs)
    t = np.arange(n) / fs
    hr_bpm = 75.0
    pulse = 0.02 * np.sin(2 * np.pi * (hr_bpm / 60.0) * t).astype(np.float32)
    rgb = np.zeros((n, 3), dtype=np.float32)
    rgb[:, 0] = 200
    rgb[:, 1] = 180 * (1 + pulse)
    rgb[:, 2] = 170
    sig = _pos_signal(rgb, fs)
    hr, snr = _hr_from_signal(sig, fs)
    assert abs(hr - hr_bpm) <= 6, f"recovered HR {hr} far from {hr_bpm}"
    assert snr > 0.5


def test_extract_handles_missing_face_gracefully():
    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / "blank.mp4"
        # All-black video — face detection should fail
        H, W, fps = 240, 320, 30
        writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"mp4v"), fps, (W, H))
        for _ in range(120):
            writer.write(np.zeros((H, W, 3), dtype=np.uint8))
        writer.release()
        out = extract_rppg_features(path)
    assert out["face_rppg"]["resting_hr_bpm"] is None
    cq = out["capture_quality"]["face_video"]
    assert cq["passed"] is False
    assert "face_not_detected" in cq["issues"]


@pytest.mark.skipif(
    cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    ).empty(),
    reason="Haar cascade unavailable in this opencv build",
)
def test_extract_rejects_short_video():
    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / "short.mp4"
        _make_synthetic_face_video(path, seconds=4.0)
        out = extract_rppg_features(path)
    cq = out["capture_quality"]["face_video"]
    assert cq["passed"] is False
    assert "video_too_short" in cq["issues"]
