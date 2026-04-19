/* eslint-disable */
/* Auto-generated from daily_record.schema.json — do not edit */

export interface DailyRecord {
  /**
   * ISO date YYYY-MM-DD
   */
  date: string;
  user_id: string;
  capture_quality: {
    tongue_photo?: QualityGate;
    face_video?: QualityGateVideo;
    voice_clip?: QualityGateVoice;
  };
  tongue: {
    lab_body_mean?: Lab;
    coating?: {
      coverage_pct?: number;
      thickness_score?: number;
      yellow_index?: number;
    };
    shape?: {
      area_ratio?: number;
      edge_scallop_score?: number;
    };
  };
  eye: {
    sclera_yellow_index?: number;
  };
  face_rppg: {
    resting_hr_bpm?: number | null;
    hrv_rmssd_ms?: number | null;
  };
  voice: {
    jitter_local?: number;
    shimmer_local?: number;
    hnr_db?: number;
    mfcc_mean?: number[];
  };
}
export interface QualityGate {
  passed: boolean;
  score: number;
  issues: string[];
}
export interface QualityGateVideo {
  passed: boolean;
  score: number;
  issues: string[];
  seconds_usable?: number;
  motion_score?: number;
}
export interface QualityGateVoice {
  passed: boolean;
  score: number;
  issues: string[];
  duration_sec?: number;
  snr_estimate_db?: number;
}
export interface Lab {
  L: number;
  a: number;
  b: number;
}
