"""Pydantic models aligned with packages/schemas/daily_record.schema.json."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class Lab(BaseModel):
    L: float
    a: float
    b: float


class QualityGate(BaseModel):
    passed: bool
    score: float
    issues: list[str] = Field(default_factory=list)


class QualityGateVideo(QualityGate):
    seconds_usable: Optional[float] = None
    motion_score: Optional[float] = None


class QualityGateVoice(QualityGate):
    duration_sec: Optional[float] = None
    snr_estimate_db: Optional[float] = None


class CaptureQuality(BaseModel):
    tongue_photo: Optional[QualityGate] = None
    face_video: Optional[QualityGateVideo] = None
    voice_clip: Optional[QualityGateVoice] = None


class TongueCoating(BaseModel):
    coverage_pct: Optional[float] = None
    thickness_score: Optional[float] = None
    yellow_index: Optional[float] = None


class TongueShape(BaseModel):
    area_ratio: Optional[float] = None
    edge_scallop_score: Optional[float] = None


class TongueBlock(BaseModel):
    lab_body_mean: Optional[Lab] = None
    coating: Optional[TongueCoating] = None
    shape: Optional[TongueShape] = None


class EyeBlock(BaseModel):
    sclera_yellow_index: Optional[float] = None


class FaceRppg(BaseModel):
    resting_hr_bpm: Optional[int] = None
    hrv_rmssd_ms: Optional[float] = None


class VoiceBlock(BaseModel):
    jitter_local: Optional[float] = None
    shimmer_local: Optional[float] = None
    hnr_db: Optional[float] = None
    mfcc_mean: list[float] = Field(default_factory=list)


class DailyRecord(BaseModel):
    date: str
    user_id: str
    capture_quality: CaptureQuality = Field(default_factory=CaptureQuality)
    tongue: TongueBlock = Field(default_factory=TongueBlock)
    eye: EyeBlock = Field(default_factory=EyeBlock)
    face_rppg: FaceRppg = Field(default_factory=FaceRppg)
    voice: VoiceBlock = Field(default_factory=VoiceBlock)
