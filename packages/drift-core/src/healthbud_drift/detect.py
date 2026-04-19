"""Algorithmic drift: rolling baseline, z-score, EWMA, CUSUM; sustained multi-day flag."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Iterable

import numpy as np


@dataclass
class DriftConfig:
    baseline_window: int = 14
    ewma_alpha: float = 0.25
    cusum_drift: float = 0.5
    z_threshold: float = 2.0
    sustained_days: int = 3


@dataclass
class DriftResult:
    metric: str
    z_score: float | None
    ewma_delta: float | None
    cusum_high: float
    sustained_positive: bool
    details: dict[str, float] = field(default_factory=dict)


def _rolling_mean_std(values: np.ndarray, window: int) -> tuple[np.ndarray, np.ndarray]:
    n = len(values)
    means = np.full(n, np.nan)
    stds = np.full(n, np.nan)
    for i in range(n):
        lo = max(0, i - window)
        seg = values[lo:i]
        if len(seg) < 3:
            continue
        means[i] = float(np.mean(seg))
        stds[i] = float(np.std(seg, ddof=1)) + 1e-9
    return means, stds


def evaluate_series(
    dates: Iterable[str],
    values: Iterable[float],
    *,
    config: DriftConfig | None = None,
    metric_name: str = "signal",
) -> list[DriftResult]:
    """Evaluate drift flags per day; sustained_positive True only if last `sustained_days` days all flagged."""
    cfg = config or DriftConfig()
    v = np.array(list(values), dtype=np.float64)
    n = len(v)
    if n == 0:
        return []

    means, stds = _rolling_mean_std(v, cfg.baseline_window)
    z = np.full(n, np.nan)
    for i in range(n):
        if not np.isnan(means[i]) and stds[i] > 0:
            z[i] = (v[i] - means[i]) / stds[i]

    ewma = np.full(n, np.nan)
    ewma[0] = v[0]
    for i in range(1, n):
        ewma[i] = cfg.ewma_alpha * v[i] + (1 - cfg.ewma_alpha) * ewma[i - 1]

    # CUSUM upward on deviations from baseline mean
    cusum = np.zeros(n)
    for i in range(1, n):
        if np.isnan(means[i]):
            cusum[i] = 0
            continue
        dev = v[i] - means[i]
        cusum[i] = max(0.0, cusum[i - 1] + dev / (stds[i] if stds[i] > 0 else 1.0))

    daily_flag = np.zeros(n, dtype=bool)
    for i in range(n):
        if np.isnan(z[i]):
            continue
        if abs(z[i]) >= cfg.z_threshold and cusum[i] >= cfg.cusum_drift:
            daily_flag[i] = True

    sustained = np.zeros(n, dtype=bool)
    for i in range(n):
        if i + 1 < cfg.sustained_days:
            continue
        window = daily_flag[i - cfg.sustained_days + 1 : i + 1]
        sustained[i] = bool(window.all()) if len(window) == cfg.sustained_days else False

    out: list[DriftResult] = []
    for i in range(n):
        ew_delta = None
        if i > 0 and not np.isnan(ewma[i]) and not np.isnan(ewma[i - 1]):
            ew_delta = float(ewma[i] - ewma[i - 1])
        out.append(
            DriftResult(
                metric=metric_name,
                z_score=float(z[i]) if not np.isnan(z[i]) else None,
                ewma_delta=ew_delta,
                cusum_high=float(cusum[i]),
                sustained_positive=bool(sustained[i]),
                details={
                    "value": float(v[i]),
                    "baseline_mean": float(means[i]) if not np.isnan(means[i]) else 0.0,
                },
            )
        )
    return out


def flatten_record_metrics(record: dict) -> dict[str, float]:
    """Extract numeric paths from a daily_record-like dict for drift tracking."""
    out: dict[str, float] = {}
    t = record.get("tongue") or {}
    lab = t.get("lab_body_mean") or {}
    if lab:
        out["tongue.lab.L"] = float(lab.get("L", 0))
        out["tongue.lab.a"] = float(lab.get("a", 0))
        out["tongue.lab.b"] = float(lab.get("b", 0))
    coat = t.get("coating") or {}
    if coat:
        out["tongue.coating.thickness"] = float(coat.get("thickness_score", 0))
        out["tongue.coating.yellow"] = float(coat.get("yellow_index", 0))
    eye = record.get("eye") or {}
    if eye:
        out["eye.sclera_yellow"] = float(eye.get("sclera_yellow_index", 0))
    fr = record.get("face_rppg") or {}
    if fr.get("resting_hr_bpm") is not None:
        out["face.hr"] = float(fr["resting_hr_bpm"])
    vo = record.get("voice") or {}
    if vo:
        out["voice.jitter"] = float(vo.get("jitter_local", 0))
        out["voice.shimmer"] = float(vo.get("shimmer_local", 0))
        out["voice.hnr"] = float(vo.get("hnr_db", 0))
    return out
