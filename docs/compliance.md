# Compliance checklist (MVP)

- **FDA:** Position as general wellness / lifestyle tracking unless pursuing 510(k) for specific labeled outputs.
- **HIPAA:** Treat full-face images as identifiers; design for encryption, RLS, and BAAs if handling PHI.
- **BIPA (Illinois):** Written consent, retention policy, and purpose limitation for biometrics.
- **GDPR:** Biometric + health data are special categories; explicit consent and lawful basis required in EU.
- **Storage:** Derived features by default; raw media opt-in with expiry (see `raw_media` table).

See BrainLift v2 §10 in `docs/brainlift-v2.md` for expanded notes.
