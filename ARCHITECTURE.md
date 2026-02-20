# System Architecture & Data Wiring

Appellate AI utilizes a sophisticated "Dual-Pipeline" architecture to balance real-time responsiveness with deep forensic analysis.

## 1. The Real-Time Pipeline (Live Mode)
- **Ingestion**: Audio is captured via `useLiveRecorder.ts` and chunked into 16kHz PCM blobs.
- **Uplink**: Data is streamed to `gemini-2.5-flash-native-audio` via the Live API for near-instant diarized text.
- **Objection Engine**: Every 15 words, a text buffer is sent to a background Flash instance to scan for "Red Zone" violations (e.g., Denial of Notice, Bias, Hostility).
- **HUD (Heads-Up Display)**: Results are pushed to `ObjectionToast.tsx` for immediate user awareness.

## 2. The Intelligence Pipeline (Analytical)
- **Forensic Ingest**: Uses Gemini 3 Pro to generate "Exhibit-Grade" transcripts from media blobs.
- **Vault Sync**: After every session, `learnFromTranscript` identifies new actors and updates the `IntelligenceMemory` object.
- **Cross-Session Memory**: The Vault uses a unique ID system to track the same Judge across different sessions, aggregating their behavior patterns.

## 3. The Drafting Pipeline (Synthesis)
- **Evidence Clipping**: Users mark specific transcript lines as "Evidence Clips".
- **Draft Evolution**: `evolveLegalDraft` takes the current master draft and new evidence clips, using Gemini Pro to synthesize a more powerful legal argument.

## 4. UI Layer "Kinetics"
- **Glassmorphism**: High-performance backdrop blurs and multi-layered borders for visual depth.
- **Haptic Feedback**: Standardized `active:scale-[0.98]` transitions on all tactile elements.
- **Neural Glow**: Custom radial gradients designed to reduce ocular strain in low-light courtroom environments.

---
*Confidential Forensic Documentation | v3.1*
