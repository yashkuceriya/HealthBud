# BrainLift (ingested from docx)



BRAINLIFT

────────────────────────────────────────

Face & Tongue Signal Extraction

From Signals to Systems:

Datasets, Models, Pipeline Architecture, and Training Blueprint



Version 2.0 — April 2026

Expanded Deep Research Report



Executive Summary

This expanded BrainLift integrates two research tracks: (1) a complete signal catalog grading every extractable health signal from face and tongue imaging on scientific evidence, computer vision feasibility, and longitudinal tracking value; and (2) a practical implementation blueprint covering available datasets, TCM-specific multimodal models, extraction pipeline architecture, training strategies, and regulatory/privacy guardrails.

The core thesis: face and tongue imaging produces real, measurable, medically relevant signals. The value comes from longitudinal drift detection against personal baselines, not single-snapshot diagnosis. The technology to extract these signals exists today. The models to interpret them (ShizhenGPT, TongueVLM) are open-source and ready for domain adaptation. The key engineering challenges are capture consistency, color calibration, and keeping drift detection algorithmic rather than relying on LLM memory.

PART I: THE SIGNAL CATALOG

1. Tongue-Derived Signals

The tongue is the only internal organ that can be directly visualized by protruding it from the body. The CTIA (Computerized Tongue Image Analysis) literature, synthesized in a comprehensive 2025 Chinese Medicine review, establishes tongue imaging as a non-invasive digital biomarker whose measurable attributes correlate with physiological and pathological variation.

1.1 Tongue Body Color

Physiological basis: Tongue color is driven by tissue blood flow, hemoglobin oxygenation, capillary density, dehydration, and microvascular circulation changes. The CIELAB color space (L*, a*, b*) is the standard for computational quantification.





Longitudinal value: Track a* (red-green) and L* (lightness) daily. A 7-day moving average reduces single-day noise below clinical significance. Gradual L* increase over 10+ days correlates with declining hemoglobin.

1.2 Tongue Coating

Physiological basis: The coating is a biofilm of desquamated epithelial cells, food debris, and microorganisms. Its thickness, color, and distribution change with oral hygiene, gut microbiome shifts, immune suppression, dehydration, and systemic infection.





Key technical note: Coating texture features (LBP, wavelet) are often MORE robust than absolute tongue-body color because they are less sensitive to mild lighting changes than raw RGB values. The 2025 Frontiers in Physiology automated tongue system confirmed that fusing LBP + wavelet + ResNet50/ViT hybrid achieves strong coating classification.

1.3 Tongue Shape and Morphology



Engineering note: Tongue segmentation is the foundational step. Inaccurate segmentation degrades every downstream geometric measurement. The CTIA literature explicitly places segmentation and image quality assessment as the first pipeline priority.

1.4 Sublingual Veins

Physiological basis: Sublingual veins provide a direct window into venous return and microvascular health. A 2024 Technology and Health Care study found that sublingual vein width was an independent risk factor for hypertension. A 2025 IEEE TNB framework addresses the dataset scarcity problem for sublingual vein segmentation.

Practical constraint: Under-tongue imaging requires users to lift their tongue and photograph the underside — significantly harder UX than dorsal tongue imaging. This is a Tier 2/3 capture: only ship it if UX and quality gating are strong.

2. Face-Derived Signals

2.1 Remote Photoplethysmography (rPPG)

What it is: rPPG extracts pulse wave signals from subtle color fluctuations in facial video caused by blood volume changes with each heartbeat. A 2025/2026 Frontiers in Digital Health review synthesized 96 included studies and confirmed viability for HR, RR, and HRV derivation, while discussing known limitations (lighting, motion, ROI selection).





Longitudinal value: Resting HR trending upward over 2 weeks is a well-established early marker of overtraining, developing infection, or cardiovascular deconditioning. This is among the highest-value longitudinal signals available.

Bias warning: rPPG datasets have documented demographic bias including underrepresentation of darker skin tones and gender imbalance. A 2025 npj Digital Medicine brief audits these patterns. You must explicitly evaluate by Fitzpatrick skin tone and track performance deltas.

2.2 Scleral Color for Jaundice Screening

Evidence: A 2025 J Clin Med study using AI analysis of scleral images with A4 paper for white balance correction achieved 87.1% accuracy (AUC = 0.869) using a DeepSets model. A separate 2024 JAMA Network Open study validated a smartphone ML app on 546 neonates achieving 100% sensitivity with Pearson r = 0.84 against total serum bilirubin. Scleral imaging is less affected by skin tone than facial skin-based approaches.

2.3 Conjunctival Pallor for Anemia

Evidence: A 2018 Nature Communications paper demonstrated 97% sensitivity for anemia detection from fingernail bed photos, with personalized calibration improving to ±0.92 g/dL. A 2023 study achieved 92.5% accuracy using conjunctiva images with a controlled acquisition tool. A 2025 JMIR Medical Informatics study showed facial visible light reflectance spectroscopy at 520nm/570nm wavelengths could predict anemia with 87.5% accuracy (SVM classifier). Conjunctiva-focused signals are attractive because they are less influenced by melanin than facial-skin metrics.

2.4 Facial Color and Morphology

3. What Does NOT Work: Debunked Signals

3.1 TCM Organ-Zone Mapping on the Tongue

The claim that specific tongue regions map to specific organs (tip = heart, sides = liver, center = stomach, root = kidney) does not hold up to scientific examination. Tongue color and coating changes reflect systemic hemodynamic and metabolic states, not organ-specific pathology.

3.2 TCM Face Mapping to Organs

The claim that specific facial zones map to specific organs has no empirical support. Facial skin changes are driven by local blood flow, sebaceous activity, UV exposure, and dermal structure.

3.3 Signals Too Weak for Consumer Use

Single-image dehydration assessment: signal swamped by recent water intake, mouth breathing, environmental humidity.

Facial emotion as health proxy: conflates emotional expression with health status.

Skin texture aging as health signal: operates on timescales of years, not days.

PART II: DATASETS, MODELS & TRAINING BLUEPRINT

4. Available Datasets: What You Can Train on Today

By 2025–2026, multiple high-leverage open or semi-open resources exist. Below is a practical dataset map organized by signal family, without assuming clinical partnerships.

4.1 Tongue Image Datasets with TCM-Style Labels



4.2 TCM Multimodal Corpora and Domain-Tuned Models



4.3 Face Video Datasets for rPPG





Critical bias warning: A 2025 npj Digital Medicine audit documented significant demographic underrepresentation in public rPPG datasets. You must evaluate by Fitzpatrick skin tone and gender, and track performance deltas across groups.

4.4 How to Access the Data

Dryad datasets: Direct download from the dataset landing page (TMC-Tongue includes ~2.34 GB zip with label schema and splits).

arXiv datasets: Paper links to external repository or data host.

HuggingFace models/datasets: Pull via huggingface-cli or git lfs. ShizhenGPT’s model and dataset are explicitly hosted. Note storage size can be substantial.

Privacy note on signal datasets: ShizhenGPT’s TCM signal datasets (sound and pulse) are NOT provided due to privacy and ethical concerns. For some signal data, refer to their Instruction Dataset.

5. TCM-Specific Model Architectures

Two recent breakthroughs provide concrete templates for building your health buddy’s language + vision layer.

5.1 TongueVLM (JMIR Medical Informatics, March 2026)

Architecture: A multimodal large model with three components: (1) a CLIP-ViT visual encoder for tongue image patch extraction and dimensionality reduction, (2) a modal fusion module with residual architecture that maps visual features into natural language word embedding space for conceptual alignment with TCM terminology, and (3) a LLaMA-based 7B language decoder fine-tuned with visual instructions.

Training data: TCM-SFT-Description-103k — 103,000 tongue images with structured description text. Training used Adam optimizer with learning rate 2e-5, batch size 8 per GPU, gradient accumulation 8, for 3 epochs.

Key result: TongueVLM outperformed general-purpose multimodal models (LLaVA-OneVision, Qwen2.5-VL-7B) on TCM tongue tasks across three capabilities: tongue feature description generation, physical constitution reasoning, and multi-round dialogue.

Relevance to your project: TongueVLM proves that domain-specific visual instruction tuning on tongue images significantly outperforms generic VLMs. Your system should not rely on generic models for tongue interpretation.

5.2 ShizhenGPT (arXiv Aug 2025, Open-Source)

Architecture: Based on Qwen2.5 / Qwen2.5-VL backbone. Available in 7B and 32B variants, each with three sub-types: LLM-only (text), VL (text + vision), and Omni (text + vision + audio + physiological signals). The 7B-Omni requires transformers==4.51.0; the LLM and VL variants align with standard Qwen2.5 environments.

Training data: The largest TCM dataset to date: 5,000+ classical texts digitized (3.8GB book text), 21.2GB web corpus (5B tokens) from Common Crawl/WeChat filtered with 30K-term TCM lexicon, 17.6GB image-text pairs from book illustrations (51K images), plus audio and physiological signal data.

Evaluation: Tested on national TCM licensing exams (2024–2025) and a novel TCM Vision Benchmark with 7,204 multiple-choice tasks covering medicinal recognition, tongue/palm inspection, eye diagnosis, and syndromic analysis. ShizhenGPT consistently surpassed comparable-scale TCM LLMs and matched or exceeded larger proprietary models.

How to use for your project: ShizhenGPT-7B-VL (Apache-2.0) is immediately usable as a base model for LoRA fine-tuning on your own capture protocol and instruction templates. The pretrain dataset (5.87 GB Parquet) is downloadable for continued pretraining or analysis.

6. Extraction Pipeline Architecture

The pipeline reflects how successful research systems avoid brittleness: quality assessment first, then segmentation, then calibration, then features, then longitudinal inference. The LLM is responsible ONLY for explanation and coaching, not for remembering sequences or performing drift detection.

6.1 Capture Protocol and Quality Gates

Your system should reject or re-request captures unless: the tongue is fully extended, focus is sharp, exposure is not clipped, and the framing matches a guide overlay. A 2021 BMC Medical Informatics study explicitly demonstrated CNN-based tongue image quality assessment achieving very high accuracy in classifying capture quality.

Tongue: flash-based capture, mouth open, tongue fully protruded, on-screen guide overlay, RAW if available.

Eyes: both eyes, controlled flash, for scleral color. Optional eyelid pull-down for conjunctival pallor.

Facial video: 10–15 seconds, stable position, minimal movement, cheeks/forehead ROI for rPPG.

For rPPG: the review literature emphasizes that motion and lighting are primary failure modes. Minimum 8 seconds of valid frames with SNR > 0.7 and face-detection confidence > 70%.

6.2 Segmentation as a First-Class Component

Why this matters: Segmentation is the multiplier step. If you segment well, everything else improves. If you segment poorly, nothing downstream is reliable.

State of the art: A 2026 Expert Systems with Applications paper introduces TOM, an open-source tongue segmentation tool using multi-teacher distillation and task-specific diffusion augmentation. It reports strong mIoU and argues that segmented tongue patches improve constitution classification versus raw images.

Engineering choice: Treat segmentation as its own model/service. Train a strong teacher on mixed-source tongue images (instrument + smartphone), distill to a small student for device-node deployment (lower latency, consistent outputs). Validate cross-domain generalization since tongue segmentation is easily confused by lip/skin color similarity.

6.3 Color Correction and Calibrated Feature Extraction

Tongue and sclera signals are color-driven, so calibration is NOT optional.

Physical references: ColorChecker (Macbeth-style) or simple A4 white paper for von Kries correction (as demonstrated in the 2025 jaundice study).

Device consistency: the same device must be used for longitudinal tracking. Different smartphone cameras apply different auto white-balance, HDR, and tone-mapping that can produce significantly different RGB values for the same tongue.

Post-correction computation: Color statistics in CIELAB (mean, median, spatial distribution over segmented ROI). Texture statistics for coating (LBP/wavelet families). Geometry statistics from masks (area ratios, contour curvature, symmetry).

6.4 Structured Output Schema

A robust system stores each day’s output as both raw measurements (numbers + quality metadata) and interpretable derived flags (trend/anomaly states). The LLM should NOT be responsible for remembering this. It should receive computed trend facts as structured context.



Illustrative daily record schema:

{ "date": "2026-04-06",

  "capture_quality": {

    "tongue_photo": {"passed": true, "score": 0.92, "issues": []},

    "face_video": {"passed": true, "seconds_usable": 18.4, "motion_score": 0.08}

  },

  "tongue": {

    "lab_body_mean": {"L": 54.2, "a": 18.1, "b": 9.7},

    "coating": {"coverage_pct": 41.0, "thickness_score": 0.63, "yellow_index": 0.12},

    "shape": {"area_ratio": 0.71, "edge_scallop_score": 0.08}

  },

  "eye": { "sclera_yellow_index": 0.09 },

  "face_rppg": { "resting_hr_bpm": 63, "hrv_rmssd_ms": null }

}

7. Training Blueprint: From Open Data to Domain-Tuned Model

Your learning stack has three layers: segmentation models, measurement models, and language alignment models.

7.1 Layer 1: Segmentation Training

Train a strong teacher (or ensemble) on mixed-source tongue images (instrument-captured + smartphone-captured).

Distill to a small student model for device-node deployment (consider TOM’s multi-teacher distillation approach).

Validate cross-domain generalization: test with different lighting conditions, backgrounds, device types.

Target: segmentation IoU/Dice as primary metric.

7.2 Layer 2: Measurement Model Training

Two approaches: 

Classical CV + ML: Segmentation → calibrated features → downstream classifiers/regressors. More debuggable, suits regulated/safety-conscious products because you can explain failures (e.g., “white balance failed”).

End-to-end deep models: Feed image (or segmented patch) into CNN/ViT, supervise with labels. Higher ceiling but harder to detect silent failures.

Recommended hybrid: Compute explicit features AND learn embeddings, then fuse. This gives you fallback to numeric signals even if the VLM fails.



Training resources for measurement layer:

Tongue: TCM-Tongue (6,719 images, 20 categories) and TMC-Tongue (Dryad) for coating/symptom classification.

rPPG: VIPL-HR and UBFC-rPPG for HR MAE validation against ground truth.

Scleral color: the 2025 jaundice study’s protocol (A4 white balance + DeepSets/Random Forest) as a replication target.

7.3 Layer 3: Language Alignment (TCM-Semantic)

The most robust training plan: First train measurement competence (segmentation + calibrated features) so you always have numeric fallback. Then train language alignment so the system maps features into consistent descriptions.



Concrete approach: 

Fine-tune a ShizhenGPT-VL variant (7B recommended for deployment; 32B for research) on your own instruction set.

Instruction format: “Given today’s tongue image + yesterday’s trend summary + today’s extracted features, generate a short, non-diagnostic message and confidence.”

Keep trend logic OUTSIDE the model. Pass computed trend facts into the prompt as structured context (e.g., “coating_thickness_score 7-day EWMA increased by +0.14; 4-day monotonic increase”).

Use LoRA fine-tuning for efficiency: you’re teaching the model your safety style and output format, not retraining domain knowledge.

8. Longitudinal Drift Detection

The HEARTS benchmark (arXiv 2026) demonstrated across 16 datasets and 110 tasks that LLMs often underperform specialized solutions and struggle with multi-step temporal reasoning as complexity increases. This directly supports the architecture choice: implement drift detection as explicit time-series computation, and use the LLM only to narrate results.

8.1 Algorithmic Methods

CUSUM (Cumulative Sum Control Charts): Detects small persistent shifts against a baseline. Well-suited for gradual tongue color drift.

EWMA (Exponentially Weighted Moving Average): Smooths recent data more heavily, sensitive to recent trends while robust to historical noise.

Bayesian Change Point Detection: Probabilistic framework providing confidence intervals on drift onset.

Z-score against personal baseline: Simplest approach. Flag when today’s measurement deviates > 2 standard deviations from the 14-day baseline.

8.2 Alert Design

Only trigger alerts for sustained multi-day drift (3+ consecutive days). Never for single-day outliers.

Frame everything as informational: “Your tongue coating has been progressively thicker over the last 4 days. This may reflect dietary changes or early immune response. Monitor for other symptoms.”

Never claim to diagnose, rule out conditions, or substitute for medical consultation.

9. Evaluation: How to Know You’re Not Shipping Wellness Theater

Training without evaluation is how systems become persuasive but meaningless. Measure at three levels:

9.1 Acquisition Robustness

Quality gate pass rate: what percentage of captures meet all quality thresholds?

Recapture rate: how often does the system reject and re-request?

Device/lighting generalization: test across 3+ device types and 4+ lighting conditions.

9.2 Core Model Performance

Segmentation: IoU/Dice on held-out tongue images.

Classification: task metrics on TMC-Tongue / TCM-Tongue labels.

rPPG: HR MAE against ground truth on VIPL-HR/UBFC-rPPG.

Jaundice: AUC on scleral color pipeline against bilirubin ground truth.

9.3 Bias and Fairness

Explicitly evaluate by Fitzpatrick skin tone (or proxy) and gender where possible.

Track performance deltas across demographic groups.

Document and publish bias metrics with any model release.

10. Regulatory, Privacy, and Legal Guardrails

10.1 FDA Classification

Key framing: A system that tracks wellness trends and never makes diagnostic claims likely falls under General Wellness: Policy for Low Risk Devices (FDA guidance updated January 2026). However, any claim that the system can “detect anemia” or “screen for jaundice” would trigger medical device classification (Class II minimum, requiring 510(k) clearance). The MVP must stay firmly in the wellness observation lane.

10.2 HIPAA Considerations

Critical: HIPAA de-identification guidance and related regulations treat full-face photographic images and comparable images as identifiers under Safe Harbor methodology. Face photos CANNOT be considered “de-identified” just by removing names. Even if you operate outside HIPAA-covered workflows today, design as if you might later integrate with medical systems.

10.3 Illinois BIPA

If you ever operate with Illinois users: BIPA requires a written retention schedule and destruction policy, written informed consent before collecting biometric identifiers/information, and restricts disclosure and profiting from biometrics. Face and tongue images containing identifiable biometric features fall under this.

10.4 GDPR

In the EU, processing biometric data for uniquely identifying someone is generally prohibited unless specific conditions apply (explicit consent). Special-category data rules apply to health-related biometric processing.

10.5 Practical Privacy Design

Design for edge processing: run feature extraction on-device wherever possible.

Encrypt at rest: all stored images and derived features.

Store derived features by default: keep raw images optional (user opt-in).

Implement user-controlled deletion: the user can purge all data at any time.

Written biometric consent flow: implement before any data collection begins.

11. The Signal Tier List: Build Priority

Tier 1: MVP Signal Set

Tier 2: Post-MVP

Tier 3: Research-Stage

12. Suggested Team Workstreams

Given a team structure matching the research/engineering bottlenecks:



13. Final Verdict



VERDICT: Viable with constraints. Ready to build.



The signal science is real. The datasets exist. The models (ShizhenGPT, TongueVLM) are open-source and proven. The extraction pipeline architecture is well-documented in the literature. The longitudinal tracking thesis is sound.

The constraints are: (1) stay in the wellness observation lane to avoid FDA medical device classification; (2) implement color calibration and quality gating as non-negotiable pipeline steps; (3) keep drift detection algorithmic rather than LLM-based; (4) design for edge processing and biometric consent from day one; (5) never use TCM organ-zone mapping or single-image diagnostic claims.

Within these constraints, a daily face and tongue health monitoring agent can deliver genuine value: detecting developing anemia, inflammatory states, immune/GI changes, cardiovascular drift, and stress/overtraining through personalized longitudinal tracking.

Key References



CTIA Review (Chinese Medicine, Nov 2025): Systematic taxonomy of computerized tongue image analysis.

TongueVLM (JMIR Medical Informatics, Mar 2026): 7B multimodal model for tongue description and constitution reasoning. DOI: 10.2196/e87237

ShizhenGPT (arXiv Aug 2025): First multimodal LLM for TCM. arxiv.org/abs/2508.14706

ShizhenGPT Models/Data (HuggingFace): huggingface.co/FreedomIntelligence

ShizhenGPT GitHub: github.com/FreedomIntelligence/ShizhenGPT

TMC-Tongue Dataset (Dryad, Jan 2026): 6,719 images, 20 categories.

TOM Tongue Segmentation (Expert Systems with Applications, 2026): Multi-teacher distillation for open-environment capture.

AI Tongue Analysis for CAD (Nature Scientific Reports, 2025): 80% accuracy for artery stenosis prediction.

Jaundice Screening from Sclera (J Clin Med, 2025): 87.1% accuracy, DeepSets model.

Neonatal Jaundice App (JAMA Network Open, 2024): 100% sensitivity, r = 0.84.

Anemia from Nail Beds (Nature Communications, 2018): 97% sensitivity.

Anemia from Facial Spectroscopy (JMIR Med Inform, 2025): 87.5% SVM accuracy.

rPPG Review (Frontiers in Digital Health, 2025/2026): 96-paper synthesis.

AI Smart Mirror with rPPG (Sensors, 2025): Real-time rPPG + emotion + chatbot.

Multi-View rPPG Dataset (arXiv, Aug 2025): 3,600 recordings, 600 subjects.

Sublingual Veins & Hypertension (Technology and Health Care, 2024): Vein width as independent risk factor.

Sublingual Vein Segmentation (IEEE TNB, 2025): Framework for feature extraction.

HEARTS Benchmark (arXiv, 2026): LLMs struggle with temporal health reasoning.

rPPG Demographic Bias Audit (npj Digital Medicine, 2025): Underrepresentation patterns.

FDA General Wellness Guidance (Updated Jan 2026): Low-risk device policy.

Okaya Multimodal Biomarkers Platform (JMIR Formative Research, 2026): Feasibility study for facial/speech digital biomarkers.

