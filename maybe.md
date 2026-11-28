# Maybe: things worth building on for hack day

Written 2026-11-28 from a read of this repo, the kick-off deck, the platform guidelines and the participant dataset.
I did not open `_organisers/` (answer key, assessment sheet), in line with the stance in the analysis report.

## What decides this

- **One jury question, scored 1–10:** "If you were the general manager of this company, would you invest in putting this into production?"
- **Hack day is 1 Dec**, demo submission at 15:45, so roughly six building hours.
- **Databricks must carry the data, compute and core workload.** External model services and non-Databricks hosting need organiser approval. Budget is $100 Genie + $100 compute.
- **The dataset's own brief:** find what changed week to week, why, and what the business should do about it.

## Where the repo stands

| Piece | State | Gap against the brief |
|---|---|---|
| `SEB_Customer_Signals_Prototype.html` | Good UI concept: signals, findings, assign an owner | The four findings are hand-written, "emerging signals" are driven by `disposition_code` (which the data README says is unreliable), and assignments live in browser localStorage |
| `transcription/` + `databricks/transcribe_audio_notebook.py` | Works locally; viewer has clickable timestamps | Only 30 of 2,564 calls have audio, and every call already ships with a transcript. Local runs are off-platform |
| `google-review-scraping/` | Polished dashboard | About bank branches, not the card business: 322 reviews, 9 on SEB Kort entities, about 31 mention cards/app/invoices, going back to 2013 |
| `databricks/generate_synthetic_seb_data.py` | Runs | Columns are independent random draws with no transcripts, so it contains no signals to find |
| `SEB_Conversation_Data_Analysis_Report.pdf` | Careful EDA and data-quality notes | Stops before saying what happened in which week |

## What is actually in the data

A simple term-lift pass (words over-represented in a week window versus baseline) surfaces distinct incidents within minutes.
Counts are rough keyword matches, not validated labels.

| Weeks | Persona | What happened | Contacts | Outcome |
|---|---|---|---|---|
| W40–W42 | Private | Spendwise 5.12.0 on Android: BankID login loops back to start. Agents call it a known fault; 5.12.1 arrives W42 | ~76 | FCR 91%, ~12 handle hours |
| W42–W45 | Private | Renewed cards delayed at the card supplier, colliding with autumn-break travel | ~94 | FCR 41% (private baseline 64%), CSAT 3.2 |
| W47–W48 | Private | Black Week: purchases interrupted at the approval step | ~54 | FCR 65% |
| W47 | Private | Temporary credit-limit increases no longer offered; customers pushed to a full application with credit check | ~16 | FCR 100% |
| W43–W44 | Corp. cardholder | AirPlus 4.8.0 receipt uploads fail (appears iPhone-specific); 4.8.1 arrives W44 | ~28 | CSAT 2.75 (n=8) |
| W40–W42 | Corp. admin | KYC/AML update forms: BankID signing, deadlines, cards blocked when missed | ~86 | FCR 90% |
| W45–W48 | Corp. admin | New billing-file version breaks customers' import mapping | ~51 | CSAT 3.2 |
| W46–W47 | Corp. admin | Merchant payout delays | ~20 | FCR 0%, 35% escalated, CSAT 2.0 (n=7) |

Added 2026-11-28 (second pass, same rough keyword method) — the spikes previously listed as unexplained:

| Weeks | Persona | What happened | Contacts | Outcome |
|---|---|---|---|---|
| W39–W41, again W45–W48 | Private | Annual-fee letter: Gold 525 → 588 kr from 1 Nov. First wave when the letter lands, second when the fee shows on the November invoice. All Gold/Platinum | ~99 | CSAT 2.9 (n=29), ~14 cancellations registered |
| W44–W48, still rising | Private | In-app notice that minimum payment becomes 5% of debt (min 400 kr) from 10 Dec. Every caller is a revolver | ~72 (6 → 24 a week) | Escalated 18% (baseline 5%) |
| W43–W48, still rising | Private | Phone scam: fake "Eurocard security department" gets customers to approve BankID. 79% of callers are 51+ (baseline 42%) | ~75 (6 → 20 a week) | FCR 33%, escalated 24%; ~23 had already approved |
| W39–W41 | Corp. cardholder | Hotel and car-hire deposits declined because the card is near its limit; 65% of callers are above 90% utilisation (baseline 15%) | ~63 | FCR 24% |
| W42–W43 | Corp. admin | Portal login codes not arriving; all international companies without a Nordic eID | ~9 | Escalated 33% |

Private "Kredit" in W42 is still unexplained (20 contacts, no distinct wording). The W47 credit-limit spike is the policy change already listed above.

Most incidents were started by the company itself (two app releases, the fee letter, the minimum-payment notice, KYC forms, the billing-file version, the credit-policy change). Two of them carry a date in the transcript that predicts the next wave: the fee (1 Nov invoice) and the minimum payment (10 Dec, after the data ends).

Two points that matter for the pitch:

- **Dispositions hide incidents.** The Black Week contacts are coded across Köp nekat (17), Kredit (14), Bedrägeri (12) and Övrigt (7). Only 42 of the 76 login-bug contacts are coded App/inloggning; 20 are coded Bot.
- **Volume is the wrong ranking.** Merchant payouts are the smallest incident and the worst by every outcome measure.

## Ideas, in the order I would build them

### 1. Make the Signals prototype real (the spine)

Replace the hand-written findings with ones detected from transcripts.

- Bronze: load the three `conversations.jsonl` files to Delta (the data README has the snippet).
- Silver: one `ai_query` structured extraction per conversation: issue, product or feature, app version mentioned, whether the agent called it a known issue, root cause as stated, what the customer wanted. Run once and cache; 4,747 rows is small.
- Gold: weekly issue counts with lift against a trailing baseline, to give "new this week" and "growing".
- Serve the existing HTML as a Databricks App reading the gold table, with assignments written back to Delta.

This is the highest-value item because it answers the brief directly and the UI already exists.

### 2. Rank signals by cost, not volume

For each detected signal, attach contacts, handle hours, FCR, escalation rate, repeat contacts and CSAT with its respondent count.
A GM invests on "this cost us X hours and Y unhappy merchants", so this is the layer that speaks to the jury question.
It is cheap once idea 1 exists: one more gold table.

### 3. Release-regression watch

`app_version` and `device_os` are on every private and corporate-cardholder contact, and two of the incidents are bad releases.
Join issue to version and OS and flag any version whose issue mix departs from its predecessor.
The demo is a week-by-week replay showing the alert firing in W40, days before anyone would notice from disposition charts.
Also worth showing: iOS users are still on 5.12.0 through W48, while Android left it by W43.

### 4. Close the loop: known-issue broadcast

In the login-bug chats the bot runs a menu, hands over, and the agent then asks for OS and version before saying "known fault".
Once a signal is confirmed in the app, generate a draft bot/IVR message and an agent-assist card for human approval.
Private chat abandonment doubles over the period (8.65% to 16.92% per the analysis report), which gives it a number to move.
Keep a human approval step; the guidelines require it for consequential actions.

### 5. Proactive outreach lists

Several incidents were predictable from attributes already in the data:

- KYC deadlines for companies with `has_nordic_eid = false` (the overseas-signatory problem is already a prototype example).
- Corporate admins who repeat: 231 of 392 companies contact more than once, one of them 13 times.
- Cardholders with `knows_administrator = false` (42% of corporate-cardholder contacts).

A "who will call next week" list for account managers is a strong story, but it is a second project. Only start it if 1–3 are done.

### 6. Genie space over the gold tables

Low effort and Databricks-native: stakeholders ask "what changed for corporate admins in W46?" in plain language.
Watch the $100 Genie cap and verify answers against SQL before demoing.

## Things I would park

- **More transcription work.** Keep one flourish: from a finding, click through to the call and play it at the timestamp. Beyond that, 30 calls cannot carry a claim.
- **Google reviews.** Too far from the card business to support a finding. App-store reviews for Spendwise and AirPlus would be the relevant external source, if organisers approve it.
- **The dbldatagen generator.** Useful only to show the pipeline at 1M rows; it cannot demonstrate detection.

## Open questions before hack day

- Which foundation-model endpoints the workspace exposes for `ai_query`, and whether the caps are per team.
- Whether Databricks Apps is enabled in the provided workspace (Free Edition allows up to three).
- 322 chats report a wait longer than their whole duration, and `bot_handled` is true for every chat. Flag both rather than build KPIs on them.
- How to evaluate extraction quality without the answer key: a hand-labelled sample of about 100 conversations across all four languages would do.
