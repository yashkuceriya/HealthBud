"""HealthBud CV API: upload artifacts, receive merged daily_record fragments."""

from __future__ import annotations

import tempfile
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, UploadFile
from pydantic import BaseModel

from healthbud_signals_tongue import extract_tongue_features
from healthbud_signals_voice import extract_voice_features
from healthbud_signals_face_rppg import extract_rppg_features
from healthbud_signals_sclera import extract_sclera_features


def _deep_merge(a: dict[str, Any], b: dict[str, Any]) -> dict[str, Any]:
    out = {**a}
    for k, v in b.items():
        if k in out and isinstance(out[k], dict) and isinstance(v, dict):
            out[k] = _deep_merge(out[k], v)
        else:
            out[k] = v
    return out


app = FastAPI(title="HealthBud CV API", version="0.1.0")


class IngestResponse(BaseModel):
    user_id: str
    date: str
    record: dict[str, Any]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/v1/extract/tongue")
async def extract_tongue(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "tongue.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        path = tmp.name
    try:
        return extract_tongue_features(path)
    finally:
        Path(path).unlink(missing_ok=True)


@app.post("/v1/extract/voice")
async def extract_voice(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "voice.wav").suffix or ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        path = tmp.name
    try:
        return extract_voice_features(path)
    finally:
        Path(path).unlink(missing_ok=True)


@app.post("/v1/extract/face_video")
async def extract_face(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "face.mp4").suffix or ".mp4"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        path = tmp.name
    try:
        return extract_rppg_features(path)
    finally:
        Path(path).unlink(missing_ok=True)


@app.post("/v1/extract/sclera")
async def extract_sclera(file: UploadFile = File(...)) -> dict[str, Any]:
    suffix = Path(file.filename or "eye.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        path = tmp.name
    try:
        return extract_sclera_features(path)
    finally:
        Path(path).unlink(missing_ok=True)


@app.post("/v1/ingest")
async def ingest(
    user_id: str = Form(...),
    date: str = Form(...),
    tongue: UploadFile | None = File(None),
    face_video: UploadFile | None = File(None),
    sclera: UploadFile | None = File(None),
    voice: UploadFile | None = File(None),
) -> IngestResponse:
    """Merge all uploaded modalities into one daily_record-shaped dict."""
    merged: dict[str, Any] = {
        "date": date,
        "user_id": user_id,
        "capture_quality": {},
        "tongue": {},
        "eye": {"sclera_yellow_index": 0.0},
        "face_rppg": {"resting_hr_bpm": None, "hrv_rmssd_ms": None},
        "voice": {
            "jitter_local": 0.0,
            "shimmer_local": 0.0,
            "hnr_db": 0.0,
            "mfcc_mean": [],
        },
    }

    async def _read_temp(up: UploadFile, default_suffix: str) -> Path:
        suffix = Path(up.filename or default_suffix).suffix or default_suffix
        data = await up.read()
        t = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
        t.write(data)
        t.close()
        return Path(t.name)

    temps: list[Path] = []
    try:
        if tongue:
            p = await _read_temp(tongue, ".jpg")
            temps.append(p)
            merged = _deep_merge(merged, extract_tongue_features(p))
        if face_video:
            p = await _read_temp(face_video, ".mp4")
            temps.append(p)
            merged = _deep_merge(merged, extract_rppg_features(p))
        if sclera:
            p = await _read_temp(sclera, ".jpg")
            temps.append(p)
            merged = _deep_merge(merged, extract_sclera_features(p))
        if voice:
            p = await _read_temp(voice, ".wav")
            temps.append(p)
            merged = _deep_merge(merged, extract_voice_features(p))

        merged["user_id"] = user_id
        merged["date"] = date
        return IngestResponse(user_id=user_id, date=date, record=merged)
    finally:
        for p in temps:
            p.unlink(missing_ok=True)


def run() -> None:
    import uvicorn

    uvicorn.run("healthbud_cv_api.main:app", host="0.0.0.0", port=8765, reload=True)


if __name__ == "__main__":
    run()
