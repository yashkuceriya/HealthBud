"""Unit tests for drift detection and record flattening."""

from __future__ import annotations

import numpy as np
import pytest

from healthbud_drift import DriftConfig, evaluate_series
from healthbud_drift.detect import flatten_record_metrics


def _dates(n: int) -> list[str]:
    return [f"2026-04-{i + 1:02d}" for i in range(n)]


def test_evaluate_series_flat_noise_no_flag() -> None:
    rng = np.random.default_rng(7)
    values = (17.0 + rng.normal(0, 0.1, size=30)).tolist()
    results = evaluate_series(
        _dates(30),
        values,
        config=DriftConfig(baseline_window=14, sustained_days=3),
        metric_name="tongue.lab.a",
    )
    assert len(results) == 30
    assert not any(r.sustained_positive for r in results[-5:])


def test_evaluate_series_drift_triggers_sustained_flag() -> None:
    values = [17.0] * 15 + [20.0 + 0.1 * i for i in range(15)]
    results = evaluate_series(
        _dates(30),
        values,
        config=DriftConfig(
            baseline_window=14,
            sustained_days=3,
            z_threshold=2.0,
            cusum_drift=0.5,
        ),
        metric_name="drift.metric",
    )
    sustained = [r.sustained_positive for r in results]
    assert any(sustained), "expected at least one sustained drift flag after the jump"
    # flag should appear after the step change, not in the stable prefix
    assert not any(sustained[:15])


def test_evaluate_series_empty() -> None:
    assert evaluate_series([], [], metric_name="x") == []


def test_evaluate_series_short_returns_nan_z() -> None:
    results = evaluate_series(
        _dates(2),
        [17.0, 17.5],
        metric_name="x",
    )
    assert len(results) == 2
    assert all(r.z_score is None for r in results)


def test_flatten_record_metrics_picks_all_paths() -> None:
    record = {
        "date": "2026-04-01",
        "user_id": "u",
        "tongue": {
            "lab_body_mean": {"L": 50.0, "a": 17.0, "b": 9.0},
            "coating": {"thickness_score": 0.5, "yellow_index": 0.1},
        },
        "eye": {"sclera_yellow_index": 0.08},
        "face_rppg": {"resting_hr_bpm": 72},
        "voice": {"jitter_local": 0.012, "shimmer_local": 0.08, "hnr_db": 14.5},
    }
    flat = flatten_record_metrics(record)
    assert flat["tongue.lab.a"] == pytest.approx(17.0)
    assert flat["voice.jitter"] == pytest.approx(0.012)
    assert flat["eye.sclera_yellow"] == pytest.approx(0.08)
    assert flat["face.hr"] == pytest.approx(72.0)
