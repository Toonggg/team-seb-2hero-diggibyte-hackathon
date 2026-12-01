# SEB Kort Customer Signals — 5-Minute Demo Playbook

**Submission deadline:** Today **15:45**  
**Format:** Clickable streaming link (**unlisted YouTube** or **Loom** — *never* a downloadable file)  
**Length:** **4:30 target** (hard cap: **5:00**)  
**Jury's 1–10 question:** *"If you were the General Manager of SEB Kort, would you invest in putting this into production?"*

---

## Suggested 5-Minute Storyboard

### 0:00 – 0:40 | The Business Problem (1–2 slides max)
- **Hook:** SEB's customer satisfaction in Sweden (SKI Bank) dropped **67.5 → 65.5 → 63.3** over the last 3 years, and SEB Kort's public Google ratings sit near **2.1 ★ (Solna)** and **1.0 ★ (Oslo)**.
- **Why it happens:** Customer feedback is scattered across **calls, chats, emails, and public reviews** across 3 personas (*Private Cardholders*, *Corporate Cardholders*, *Corporate Administrators*). Product Area Leads (PALs) see noisy tickets instead of weekly root causes.
- **Our promise:** One Databricks Lakehouse + App that **transcribes, analyzes, detects weekly shifts, and routes concrete product fixes** to Release Trains.

### 0:40 – 1:45 | Live Demo Part 1 — Capturing & Transcribing Voice Signals
- Open the live Databricks App (`/`):
  - `https://seb-kort-customer-signals-7474658283989058.aws.databricksapps.com`
- Show a customer submitting an issue across the 3 personas (e.g., *Private Cardholder* unable to view card PIN, or *Corporate Cardholder* with missing AirPlus receipts).
- **Show voice transcription in action** (15–20 sec):
  - Flash `transcription/output/viewer.html` playing a real `.wav` call (e.g. `CONV-2026W44-002767.wav` — 3rd repeat call on an AirPlus limit increase) with clickable timestamps, and mention the Databricks notebook (`databricks/transcribe_audio_notebook.py`) that writes transcripts to Delta and runs `ai_analyze_sentiment()`, `ai_classify()`, and `ai_summarize()`.

### 1:45 – 3:05 | Live Demo Part 2 — Product Area Lead Dashboard (`/dashboard`)
- Switch to **`/dashboard`** inside the live Databricks App.
- Highlight **weekly changes (W37–W48)** across the 3 personas:
  - Point out concrete emerging spikes (e.g., `Receipts` jumping for Corporate Cardholders, `KYC/AML` for Corporate Admins, `Bedrägeri/reklamation` & `Faktura` climbing in W46–W48 for Private Cardholders).
- **Turn insight into action (the CPO moment):**
  - Open a finding with real evidence quotes (e.g., *"Overseas signatories blocked by Nordic e-ID"* or *"View card PIN in the app"*).
  - Assign it to a **Release Train & Team** (`Digital Channels / App Experience`) and set priority/status live — proving this closes the loop from customer voice to product backlog.

### 3:05 – 3:55 | Live Demo Part 3 — External Public Sentiment Grounding
- Open `google-review-scraping/dashboard.html` (live Google Places API data across 69+ Nordic & Baltic SEB locations):
  - Show the **Esri interactive map** & **gradient heatmap** (Baltics averaging >3.5 ★ vs. Swedish retail branches & SEB Kort at 2.0–2.8 ★).
  - Show **Sentiment Over Time (`±1σ / ±3σ` confidence bands)** — explain how confidence bands separate real shifts from noisy weeks.
  - Mention the **fuzzy product term filter** (`Eurocard`, `Spendwise`, `SAS EuroBonus Mastercard`, `AirPlus`) ready for larger Trustpilot/App Store exports.
  - **Key business insight:** Internal support friction (long queues, disputed invoices, card controls) directly mirrors what leaks into 1 ★ public reviews.

### 3:55 – 4:40 | Why a GM Would Put This Into Production (Databricks Architecture & ROI)
- **Built natively on Databricks:**
  - **Git-linked Databricks App** (deployed directly from GitHub `main` in ~11 seconds via CLI).
  - **Scales effortlessly:** Show/mention `databricks/generate_synthetic_seb_data.py` (`dbldatagen` scaling from 4,747 to 100k–1M+ conversations on Spark) + Unity Catalog governance + Databricks SQL AI Functions (no external LLM plumbing).
- **Clear ROI pitch:**
  - Deflecting even **5–10% of repeat support contacts** (e.g. PIN-in-app, AirPlus receipt onboarding, bulk cost-centre updates) pays back the entire platform cost within months while reversing the SKI satisfaction slide.

---

## Recording & Submission Checklist (Before 15:45)
- [ ] **Rehearse once with a timer** — aim for **4:30** so you never go over 5:00.
- [ ] **Pre-open all tabs** in one clean browser window (Live Databricks App `/`, `/dashboard`, `google-review-scraping/dashboard.html`, `transcription/output/viewer.html`).
- [ ] **Zoom browser to 110–125%** so text and charts are crisp on video.
- [ ] **Upload to YouTube (Unlisted) or Loom** by **15:15** (leave 30 min buffer for upload/processing).
- [ ] **Test the link in an Incognito window** to confirm it plays immediately with zero login or download required.
