# ConstructGuard

**Cloud Security and Energy Intelligence Command Center for the Construction Industry**

> Team hackathon project built for ImagineHackathon (Hilti Challenge Track)  
> Theme: *Security Debt = Energy Waste* | Reference Region: `ap-southeast-1` (Singapore)  
> Stack: React 18, Vite, Tailwind CSS, ApexCharts, FastAPI, Python

---

## Table of Contents

1. [The Core Thesis](#the-core-thesis)
2. [System Architecture](#system-architecture)
3. [Key Features](#key-features)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Getting Started](#getting-started)
7. [Configuration](#configuration)
8. [API Reference](#api-reference)
9. [Scoring Formulas](#scoring-formulas)
10. [Live HTTP Flood Attack Simulation](#live-http-flood-attack-simulation)
11. [Step-Up Authentication via ntfy + ngrok](#step-up-authentication-via-ntfy--ngrok)
12. [Email Notifications via Gmail SMTP](#email-notifications-via-gmail-smtp)
13. [Demo Walkthrough](#demo-walkthrough)
14. [Three-Layer Security Defense](#three-layer-security-defense)
15. [CIS Benchmark Mapping](#cis-benchmark-mapping)
16. [Scenarios Reference](#scenarios-reference)
17. [Frontend Pages Reference](#frontend-pages-reference)

---

## The Core Thesis

Every unresolved security incident in the cloud generates unnecessary compute — idle GPU nodes left running because they lack scheduled shutdowns, scanners that collide with peak-hour workloads, anomalous data transfers that spike egress costs, and over-permissioned roles that trigger thousands of excess API calls per day.

ConstructGuard unifies a **URES (Unified Risk-Energy Score)** that expresses both dimensions in a single health number. Fixing a security issue is not only a security win — it is a measurable CO₂ reduction. Hilti's construction cloud infrastructure is used as the reference environment.

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         Browser (React 18)                        │
│  Dashboard · Security · Energy · Investigations · ServerControl  │
│  Audit Logs · Carbon Analytics · Settings · AuthPortal           │
└─────────────────────────────┬────────────────────────────────────┘
                              │ Vite dev-server proxy /api → :8000
┌─────────────────────────────▼────────────────────────────────────┐
│                       FastAPI Backend (:8000)                     │
│                                                                   │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐  │
│  │ Context Engine │  │ URES Calculator│  │ Oncall Engine      │  │
│  │ DUTY / OFF_DUTY│  │ Sec ×0.6 +     │  │ NEVER_AUTO         │  │
│  │ multipliers    │  │ Energy ×0.4    │  │ Step-Up Auth       │  │
│  └────────┬───────┘  └────────┬───────┘  └─────────┬──────────┘  │
│           │                   │                    │              │
│           └─────────┬─────────┴────────────────────┘              │
│                     ▼                                             │
│            ┌────────────────┐                                     │
│            │   db_state     │  ◄── mock_scenarios.json            │
│            │  (in-memory)   │  ◄── mock_timeline.json             │
│            └────────────────┘                                     │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │ Live CPU-Attack Middleware                                │    │
│  │ >150 req / 10s window  →  injects S007 (DDoS scenario)    │    │
│  └──────────────────────────────────────────────────────────┘    │
└─────────────────────────────┬────────────────────────────────────┘
                              │
            ┌─────────────────┼─────────────────┐
            ▼                 ▼                 ▼
    ┌───────────────┐ ┌──────────────┐ ┌─────────────────┐
    │ ntfy.sh push  │ │ Gmail SMTP   │ │ attack.py       │
    │ Face ID       │ │ Audit emails │ │ 300-thread      │
    │ approval flow │ │ to operator  │ │ flood simulator │
    └───────┬───────┘ └──────────────┘ └─────────────────┘
            │ ngrok HTTPS tunnel
            ▼
    ┌───────────────┐
    │ Phone (ntfy)  │
    │ APPROVE—FaceID│
    └───────────────┘
```

---

## Key Features

### URES Score — Unified Risk-Energy Score

A single 0–100 health indicator computed from:

- **Security Score** (weighted 60%): deductions from active security findings
- **Energy Score** (weighted 40%): deductions from energy waste, with carbon and context multipliers

The score degrades in real time as incidents are injected and recovers immediately upon remediation. Each scenario carries `security_findings` and `energy_findings` arrays, each with `rule`, `score_impact`, and optional `carbon_multiplier`. Duplicate `rule:resource_id` keys are deduplicated per recompute.

Ratings:

| URES | Rating |
|------|--------|
| ≥ 75 | HEALTHY |
| 50 – 74 | MODERATE |
| 25 – 49 | HIGH RISK |
| < 25 | CRITICAL |

### Three-Tier Recommendation Engine

All incidents are classified into one of three action types in `mock_scenarios.json`:

| Tier | Description | MTTR |
|------|-------------|------|
| `AUTO_EXECUTE` | Safe to auto-remediate, no human needed | < 30 seconds |
| `PENDING_APPROVAL` | Requires on-call sign-off | ~5 minutes |
| `NEVER_AUTO` | Human judgment required — cannot distinguish employee from attacker | N/A |

The `NEVER_AUTO` tier additionally triggers an `investigating` state once Step-Up Auth is approved on the phone.

### Duty-Mode Context Engine

The building-context engine adjusts deductions based on a single binary state operators toggle from the top bar:

| Context | Hours (MYT) | Security Multiplier | Energy Multiplier |
|---------|-------------|---------------------|-------------------|
| `DUTY` | 06:00–18:00 | 0.8× | 0.5× |
| `OFF_DUTY` | 18:00–06:00 | 1.5× | 2.0× |

OFF_DUTY amplifies energy waste (idle GPU after hours is pure waste) and security risk (the response window is widest).

### Carbon Multipliers per Finding

Hardware/event class determines carbon intensity (`carbon_multiplier` in the JSON):

| Resource / Event | Multiplier |
|------------------|------------|
| Off-hours idle GPU (S001) | 5.0× |
| Compliance scan overhead (S004) | 1.2× |
| Peak compute collision (S005) | 1.5× |
| Malicious CPU spike during attack (S007) | 2.0× |
| Default / general compute | 1.0× |

### Static Threshold-Based DLP (S006)

Context-Aware Data Loss Prevention with business-rule thresholds:

| Context | Egress Threshold |
|---------|------------------|
| `DUTY` | 50 GB |
| `OFF_DUTY` | 5 GB |

Any egress exceeding the threshold during OFF_DUTY hours (e.g., 02:00 MYT) triggers a `NEVER_AUTO` alert with full on-call context (IP reputation, login history, DLP breach details). Threshold rule is recorded under `S006.oncall_context.dlp_rule`.

### CloudTrail Forensic Investigation

When an anomalous egress is classified as requiring investigation, `_FORENSIC_DATA` in `api_routes.py` returns:

- Five CloudTrail entries with timestamps (`s3:ListObjects` → `s3:GetObject 8.2 GB` → `iam:GetUser` → `sts:GetCallerIdentity`)
- Suspicious entries flagged with `"suspicious": true` and highlighted red on the UI
- Session deviation statistics: `9.3 GB` vs `48 MB` 30-day baseline (+19,275%)
- Key finding: `sts:GetCallerIdentity` at 02:19 → privilege reconnaissance

### Trust Architecture Panel

`GET /api/system/trust-status` returns the cross-account read-only IAM role used by ConstructGuard:

- Role ARN: `arn:aws:iam::971234567890:role/ConstructGuard-ReadOnly`
- ExternalId protection: `cg-a3f9e2b1-hilti-sg`
- Permission scope: `SecurityAudit` + `ViewOnlyAccess`
- Write access: **NONE — Zero-Write enforced**
- Real-time CloudTrail audit trail of every API call made by the platform

**This endpoint is the attack target.** Calling it ≥ 50 times in quick succession (or hitting any endpoint > 150 times in 10 s via middleware) triggers the live DDoS scenario `S007`.

### Manager Report

`GET /api/report` returns:

- **Session-aware baselines** (URES / CO₂ / USD before and after the operator's actions)
- **ASR (Attack Surface Reduction)**: before/after across 5 attack vectors (public buckets, IAM over-permission, unencrypted DB, idle GPU, egress anomalies)
- **MTTR**: industry average 72 h vs. ConstructGuard AUTO_EXECUTE < 30 s
- **CIS AWS Foundations Benchmark v2.0**: each remediated scenario adds mapped checks; coverage advances from 22/40 baseline toward up to 38/40
- **Energy breakdown** with calculation formula per scenario
- **Compliance flags** for any active scenario carrying an ISO/PDPA marker

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend framework | React 18 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Charts | ApexCharts + react-apexcharts |
| HTTP client | axios |
| Backend framework | FastAPI + Uvicorn |
| Language | Python 3.9+ |
| Push notifications | ntfy.sh (open-source, self-hostable) |
| Email | Gmail SMTP via `smtplib` (App Password) |
| Cross-network tunnel | ngrok (binary bundled at repo root) |
| State | In-memory (`db_state`) hydrated from JSON files — no DB required |
| Frontend testing | Playwright (devDependency) |

---

## Project Structure

```
ConstructGuard-Hackathon/
├── attack.py                          # 300-thread HTTP flood simulator → triggers S007
├── ngrok.exe                          # Windows ngrok binary (HTTPS tunnel for ntfy callbacks)
├── ngrok.zip                          # ngrok original archive
├── backend/
│   ├── main.py                        # FastAPI app, CORS, attack-detection middleware
│   ├── db.py                          # InMemoryDB — loads mock_scenarios & mock_timeline
│   ├── requirements.txt               # fastapi, uvicorn, pydantic
│   ├── api/
│   │   ├── api_routes.py              # Core: context, alerts, recommendations, oncall,
│   │   │                              #       forensic, savings, trust-status, report,
│   │   │                              #       auth/login, email + ntfy senders
│   │   ├── demo_routes.py             # /api/demo/inject, /api/demo/set_mode, /api/demo/reset
│   │   ├── remediate.py               # /api/remediate/{id} for AUTO_EXECUTE & PENDING
│   │   └── ures_routes.py             # /api/ures/current, /api/ures/history, /api/ures/scores
│   ├── engine/
│   │   ├── ures_calculator.py         # URES formula + context multipliers + dedup
│   │   ├── context_engine.py          # DUTY / OFF_DUTY descriptions and hour mapping
│   │   └── oncall_engine.py           # Contact list, NEVER_AUTO triggers, OnCallManager
│   └── mock_data/
│       ├── mock_scenarios.json        # S001–S008 with all metadata, findings, formulas
│       └── mock_timeline.json         # 24-hour URES trend annotations
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js                 # Vite dev server, /api proxy → :8000
    └── src/
        ├── main.jsx
        ├── App.jsx                    # Router, polling, auth gate, audit-log buffer
        ├── api.js                     # axios wrappers for every /api/* endpoint
        ├── api/client.js              # axios baseURL instance
        ├── assets/hilti_logo.svg
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── UresGauge.jsx
        │   ├── UresTrendChart.jsx
        │   ├── AlertFeed.jsx
        │   ├── AlertModal.jsx
        │   ├── ContextBanner.jsx
        │   ├── SavingsSummary.jsx
        │   ├── CarbonChart.jsx
        │   ├── RemediationCard.jsx
        │   ├── RecommendationPanel.jsx
        │   └── TrustArchitecturePanel.jsx
        ├── pages/
        │   ├── Dashboard.jsx
        │   ├── SecurityMonitoring.jsx
        │   ├── EnergyMonitoring.jsx
        │   ├── Investigations.jsx     # NEVER_AUTO flow + forensic panel
        │   ├── ServerControlCenter.jsx
        │   ├── AuditLogs.jsx
        │   ├── ReportPage.jsx         # Manager report (Carbon Analytics)
        │   ├── Settings.jsx           # Demo controls (inject / reset)
        │   └── AuthPortal.jsx         # ntfy login Face-ID gate for SECURE_PAGES
        └── views/
            └── Dashboard.jsx
```

---

## Getting Started

### Prerequisites

- Python 3.9+
- Node.js 18+
- (Optional) ngrok — only required for cross-network Step-Up Auth phone testing
- (Optional) Gmail account with App Password — only required for email audit notifications

### 1. Backend

```powershell
# From the repo root
cd backend
python -m venv venv

# Windows PowerShell
venv\Scripts\Activate.ps1
# (macOS / Linux: source venv/bin/activate)

pip install -r requirements.txt

# Run from the repo root (not from inside backend/)
cd ..
backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

- Backend: `http://localhost:8000`
- OpenAPI docs: `http://localhost:8000/docs`
- Health check: `GET /` returns `{"status": "healthy", "service": "ConstructGuard Backend"}`

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- The Vite dev server proxies all `/api/*` requests to `http://localhost:8000` automatically (see `vite.config.js`).

### 3. (Optional) Cross-Network Step-Up Auth via ngrok

The `ngrok.exe` binary is bundled at the repo root. In a separate PowerShell terminal:

```powershell
.\ngrok.exe http 8000
```

Copy the HTTPS forwarding URL (e.g., `https://abc123.ngrok-free.app`) and provide it as an environment variable before starting the backend, so the ntfy APPROVE button targets a public URL the phone can reach from any network:

```powershell
$env:NGROK_URL = "https://abc123.ngrok-free.app"
backend\venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

On startup, the backend logs:

```
[auth] ntfy approve URL base: https://abc123.ngrok-free.app
```

If `NGROK_URL` is unset, the backend auto-detects the LAN IP via a UDP probe to `8.8.8.8`, and the phone must be on the same WiFi subnet.

### 4. (Optional) Gmail Email Notifications

```powershell
$env:GMAIL_USER         = "youraddress@gmail.com"
$env:GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop"   # 16-char Gmail App Password
```

Without these, email sends are skipped silently and the console logs:

```
[email] GMAIL_USER or GMAIL_APP_PASSWORD not set — skipping email
```

### 5. Phone Setup (Step-Up Auth Demo)

1. Install the **ntfy** app — iOS App Store or Android Play Store
2. Open the app and subscribe to topic: **`constructguard-hilti-sg-4821`**
3. Enable notifications for the ntfy app in your phone's system settings (allow critical/urgent)

---

## Configuration

Constants in `backend/api/api_routes.py`:

```python
NTFY_TOPIC = "constructguard-hilti-sg-4821"           # must match the topic the phone subscribed to
NGROK_URL  = os.environ.get("NGROK_URL", None)        # public HTTPS tunnel; None → LAN auto-detect
GMAIL_USER         = os.environ.get("GMAIL_USER", "")
GMAIL_APP_PASS     = os.environ.get("GMAIL_APP_PASSWORD", "")
_FLOOD_THRESHOLD   = 50          # /trust-status hits before S007 activates
ATTACK_THRESHOLD   = 150         # any-endpoint req per 10s window (main.py middleware)
```

---

## API Reference

### Context & Scoring

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/context/current` | `{mode, label, description, safe_for_auto_remediation}` |
| `GET` | `/api/ures/current` | URES + sub-scores + context multipliers + rating |
| `GET` | `/api/ures/history` | 24-hour URES timeline (latest point rewritten to live value) |
| `GET` | `/api/ures/scores` | URES + scenarios + cumulative CO₂ saved |

### Alerts & Recommendations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/alerts` | All active (non-remediated) scenarios |
| `GET` | `/api/recommendations` | Categorised: `auto_execute` / `pending_approval` / `never_auto` |
| `GET` | `/api/savings/summary` | Session-aware: scenarios fixed, USD/mo, CO₂/day, baselines |

### Remediation

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/remediate/{id}` | Resolve AUTO_EXECUTE or PENDING_APPROVAL scenario (rejects NEVER_AUTO) |
| `POST` | `/api/oncall/{id}/resolve?action=` | Resolve NEVER_AUTO: `BLOCK_ACCOUNT` / `MARK_LEGITIMATE` / `INVESTIGATE` |
| `POST` | `/api/oncall/{id}/execute-confirmed` | Confirm execution after forensic review → sends Execute email |
| `POST` | `/api/oncall/{id}/legitimate-confirmed` | Mark incident legitimate after forensic review → sends Legitimate email |

### Investigation & Step-Up Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/oncall/pending` | All active NEVER_AUTO alerts |
| `GET` | `/api/oncall/{id}/forensic` | Static CloudTrail forensic payload |
| `POST` | `/api/oncall/{id}/investigate` | Marks `investigating=true`, fires ntfy push to phone |
| `POST` | `/api/oncall/{id}/approve-stepup` | Called by phone ntfy action — sets `investigating=true`, returns forensic data |
| `GET` | `/api/oncall/{id}/auth-status` | Polled by frontend every second — returns `{approved: true/false}` |

### Login Auth (gating SECURE_PAGES = `investigations`, `server-control`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/request` | Fires login Face-ID push to phone, sets `pending=true` |
| `GET` | `/api/auth/status` | Polled by AuthPortal — returns `{approved}` |
| `POST` | `/api/auth/approve` | Called by phone ntfy action — sets `approved=true` |
| `POST` | `/api/auth/reset` | Clear login auth state |

### Trust & Reporting

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/system/trust-status` | IAM role ARN, ExternalId, scope, audit trail (≥ 50 hits → S007 activates) |
| `GET` | `/api/report` | Manager report: summary, energy_breakdown, ASR, CIS, MTTR, compliance_flags |

### Demo Controls

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/demo/inject/{scenario_id}` | Re-activate or **clone** a scenario; returns `ures_before/after/delta` |
| `POST` | `/api/demo/set_mode` | Body: `{mode: "DUTY" \| "OFF_DUTY"}` — toggles context multipliers |
| `POST` | `/api/demo/reset` | Reset all scenarios + counters to initial JSON state |

---

## Scoring Formulas

### URES Formula

```
URES = round(Security_Score × 0.6 + Energy_Score × 0.4, 1)

Security_Score = max(0, 100 + Σ(score_impact × security_multiplier))
Energy_Score   = max(0, 100 + Σ(score_impact × carbon_multiplier × energy_multiplier))
```

Where the per-context multipliers are:

```
                  Security   Energy
DUTY (06–18):     ×0.8       ×0.5
OFF_DUTY (18–06): ×1.5       ×2.0
```

Same `rule:resource_id` pairs are deduplicated within one calculation.

### CO₂ Formula — S001 (Idle BIM GPU Nodes)

```
3 nodes × 8h × 0.4 kW × 1.2 PUE × 0.431 kgCO₂e/kWh = 4.97 kgCO₂e/day
```

| Parameter | Value | Source |
|-----------|-------|--------|
| GPU idle draw | 0.4 kW per node | AWS g4dn.2xlarge spec |
| PUE | 1.2 | Uptime Institute global average |
| Grid emission factor | 0.431 kgCO₂e/kWh | IEA 2023, Singapore national grid |

Per-scenario formula strings are persisted in `mock_scenarios.json` as `energy_findings[*].calculation` and surfaced in the manager report.

---

## Live HTTP Flood Attack Simulation

The repo includes an end-to-end DDoS demo that exercises both the backend middleware and the dashboard UI.

### attack.py

```python
TARGET_URL = "http://localhost:8000/api/system/trust-status"
THREADS    = 300
```

Run from the repo root:

```powershell
python attack.py
```

300 concurrent threads each fire a `GET /api/system/trust-status`.

### Two-layer detection

1. **Per-endpoint flood lock** (`api_routes.py`)
   The Trust Status endpoint counts hits under a `Lock`. Once `_FLOOD_THRESHOLD = 50` is reached, scenario `S007` flips from `remediated=true` → `remediated=false` and `detected_at` is stamped.

2. **Global request-rate middleware** (`main.py`)
   `detect_cpu_attack` keeps a rolling 10-second timestamp window. If > 150 requests are seen across all endpoints, the same S007 activation is performed.

The Dashboard polls every 5 seconds (`fetchAll`), so S007 appears in the alert feed and URES gauge within ~5 s of the flood. The operator clicks **EXECUTE** on the S007 card to remediate and watch URES recover.

---

## Step-Up Authentication via ntfy + ngrok

ConstructGuard uses **ntfy.sh** as a transport for two parallel Face-ID flows.

### Flow A — Login gate for SECURE_PAGES

`SECURE_PAGES = ["investigations", "server-control"]` (defined in `App.jsx`). Navigating to either while unauthenticated opens `AuthPortal`, which:

1. Calls `POST /api/auth/request` → backend POSTs to `https://ntfy.sh/constructguard-hilti-sg-4821` with `Priority: urgent` and an HTTP action `APPROVE - Face ID` pointing at `{BACKEND}/api/auth/approve`.
2. Polls `GET /api/auth/status` until `{approved: true}`.
3. Operator taps APPROVE on the phone; ntfy POSTs `/api/auth/approve` via the configured `NGROK_URL` (or LAN IP fallback). Backend flips `login_auth_state.approved = true`.
4. AuthPortal closes; `onAuthSuccess` records two audit-log entries:
   - `LOGIN_SUCCESS — Employee credentials verified`
   - `MFA_VERIFIED — Face ID + Fingerprint verified`

### Flow B — Per-incident Step-Up for NEVER_AUTO investigation

1. On the Investigations page the operator clicks **INVESTIGATE** for an alert (e.g., S006).
2. Frontend calls `POST /api/oncall/{id}/investigate`. Backend fires a ntfy push (`Priority: high`) **and** marks `investigating=true` server-side.
3. The forensic panel can also be entered via `POST /api/oncall/{id}/approve-stepup`, called by the phone's APPROVE action button.
4. Frontend polls `GET /api/oncall/{id}/auth-status` every second; when `{approved: true}` is returned with `data: _FORENSIC_DATA`, the CloudTrail panel loads.
5. Operator chooses:
   - **CONFIRM EXECUTE** → `POST /api/oncall/{id}/execute-confirmed` → resolves with `resolution_action="EXECUTE_CONFIRMED"` and sends Execute email.
   - **CONFIRM LEGITIMATE** → `POST /api/oncall/{id}/legitimate-confirmed` → resolves with `resolution_action="MARK_LEGITIMATE"` and sends Legitimate email.

### Why ngrok

The ntfy action button POSTs from the phone to whatever URL the backend embeds in the `Actions` header. On the same WiFi this can be `http://192.168.x.x:8000/...`, but for cross-network demos (phone on cellular, laptop on conference WiFi) you need a public HTTPS URL. `ngrok http 8000` provides one; set `NGROK_URL` so the backend embeds it.

---

## Email Notifications via Gmail SMTP

Two audit emails are sent — one per resolution type — via `smtplib` against `smtp.gmail.com:587` with STARTTLS:

| Trigger | Subject |
|---------|---------|
| `execute-confirmed` | `[ConstructGuard] EXECUTE CONFIRMED — {id} ({severity})` |
| `legitimate-confirmed` | `[ConstructGuard] LEGITIMATE — {id} ({severity})` |

Both are sent **from and to** `GMAIL_USER` so the operator receives their own audit trail. Sends run in a daemon thread so the API response is not blocked. Missing credentials are skipped silently.

---

## Demo Walkthrough

### Step 1 — Reset

Click **RESET** on Settings or call `POST /api/demo/reset`. All scenarios re-activate to JSON defaults, URES drops to its lowest value.

### Step 2 — Show the Dashboard

- URES gauge shows a degraded score
- Alert feed lists active incidents
- Top bar shows Duty/Off-Duty toggle, URES rating chip, MFA badge, alert bell with count
- Sidebar offers eight pages: Dashboard, Security, Energy, Investigations, Server Control, Carbon Analytics, Audit Logs, Settings

### Step 3 — AUTO_EXECUTE (S002, S005, S008)

Click **EXECUTE** on any AUTO_EXECUTE card. URES rises in real time. Savings counter updates. Narrate: *"Zero human involvement. MTTR under 30 seconds."*

### Step 4 — PENDING_APPROVAL (S001, S003, S004)

Click **APPROVE** on a PENDING card. Narrate: *"This class of change is too impactful to auto-execute — a GPU shutdown or IAM policy change requires on-call sign-off."*

### Step 5 — NEVER_AUTO (S006 — Full Investigation Flow)

1. Find S006 "Off-Duty Egress Anomaly" in the Investigations page.
2. Show on-call context: `ahmad.razif@hilti.com` from `180.134.22.91`, DLP threshold breached (8.2 GB > 5 GB OFF_DUTY limit).
3. Click **INVESTIGATE** — phone receives a push (`Priority: urgent`, bypasses silent mode).
4. *"The system does not auto-block. It cannot tell employee from attacker. It escalates to a human — but it requires biometric verification before the human can act."*
5. Tap **APPROVE - Face ID** on the phone.
6. Desktop UI transitions from *"Waiting for biometric verification..."* to **"IDENTITY VERIFIED"** and loads the CloudTrail forensic panel.
7. Walk through the log table — highlight `s3:GetObject 8.2 GB` and `sts:GetCallerIdentity` in red.
8. *"Normal employees do not probe their permission boundary at 2AM. This is attacker reconnaissance."*
9. Click **CONFIRM EXECUTE** → Break-Glass protocol, or **CONFIRM LEGITIMATE** → JIT 1-hour countdown.

### Step 6 — Live DDoS (S007)

Open a PowerShell and run:

```powershell
python attack.py
```

300 threads flood `/api/system/trust-status`. Within ~5 s S007 appears in the alert feed. Click **EXECUTE** on the S007 card to remediate and watch URES recover.

### Step 7 — Manager Report

Navigate to **Carbon Analytics** (ReportPage). Show:

- CIS compliance improvement: 22/40 → up to 38/40 (capped at `_CIS_TOTAL - 2`)
- MTTR comparison: industry 72 h vs. < 30 s AUTO_EXECUTE
- ASR before/after across 5 attack vectors
- Per-scenario CO₂ formula citations
- Compliance flags for unresolved ISO/PDPA scenarios

---

## Three-Layer Security Defense

### Layer 1 — Step-Up Authentication

Production systems push Face-ID verification to the engineer's phone. The operator cannot proceed without biometric confirmation — even if someone has their password. Implemented end-to-end via ntfy push + ngrok callback + 1-second polling loop.

### Layer 2 — Break-Glass Emergency Protocol

When the engineer clicks **CONFIRM EXECUTE** in the forensic panel:

1. Full-screen overlay with red double border
2. Lists five immediate actions:
   - Session recording activated and streamed to SIEM
   - CEO, CTO, CISO, Legal, and Compliance notified
   - All account tokens revoked, all registered MFA devices unlinked
   - SEV-1 ticket auto-created with legal hold placed on cloud logs
   - Network egress blocked at the VPC level for the account
3. Requires explicit second confirmation
4. Confirmation triggers the animated completion checklist and sends the Execute audit email

### Layer 3 — Just-In-Time (JIT) Access

When the engineer clicks **CONFIRM LEGITIMATE**:

1. System grants a 1-hour time-boxed permission
2. Scope: `ReadOnly : S3 + CloudTrail` — write blocked and enforced
3. Live countdown timer from 59:59
4. Timer turns red under 5 minutes remaining
5. Access auto-revokes at zero — no manual step required
6. Sends the Legitimate audit email

---

## CIS Benchmark Mapping

The mapping lives in `api_routes.py` `_CIS_CHECKS`:

| Scenario | Title | CIS AWS Foundations Benchmark v2.0 |
|----------|-------|------------------------------------|
| S001 | Off-Hours Idle BIM GPU Nodes | 2.2.1, 2.2.2, 2.2.3 |
| S002 | Public BIM Storage Bucket | 2.1.1, 2.1.2, 2.1.3, 2.1.4 |
| S003 | Over-Permissioned IAM Role | 1.4, 1.5, 1.16 |
| S004 | Unencrypted Project Database | 2.3.1, 2.3.2, 2.3.3, 2.3.4 |
| S005 | Security Scan During Duty Hours | 4.1, 4.2 |
| S006 | Off-Duty Egress Anomaly | 3.11, 3.12, 5.4 |

Baseline (all incidents active): **22 / 40** checks passing (55 %).
After all remediations: capped at **38 / 40** (`_CIS_TOTAL - 2`) → 95 %.

Cloned incidents (e.g. `S002-3`) inherit their parent's CIS controls via `_parent(scenario_id) = scenario_id.split("-")[0]`.

---

## Scenarios Reference

| ID | Title | Severity | Action Type | CO₂/day | Savings/mo | Carbon Mult. |
|----|-------|----------|-------------|---------|------------|--------------|
| S001 | Off-Hours Idle BIM GPU Nodes | HIGH | PENDING_APPROVAL | 4.97 kg | $140 | 5.0× |
| S002 | Public BIM Storage Bucket | CRITICAL | AUTO_EXECUTE | 0.8 kg | $23 | 1.0× |
| S003 | Over-Permissioned IAM Role | HIGH | PENDING_APPROVAL | 0.3 kg | $8 | 1.0× |
| S004 | Unencrypted Project Database | HIGH | PENDING_APPROVAL | 0.4 kg | $12 | 1.2× |
| S005 | Security Scan During Duty Hours | MEDIUM | AUTO_EXECUTE | 1.8 kg | $31 | 1.5× |
| S006 | Off-Duty Egress Anomaly | CRITICAL | NEVER_AUTO | 1.1 kg | $19 | 1.0× |
| S007 | Live HTTP Flood / CPU Exhaustion | CRITICAL | AUTO_EXECUTE | 8.4 kg | $120 | 2.0× |
| S008 | TLS Certificate Nearing Expiry | LOW | AUTO_EXECUTE | 0.05 kg | $2 | 1.0× |

S007 starts `remediated=true` and is activated only by the live HTTP flood. All others start active on reset.

---

## Frontend Pages Reference

| Page | File | Purpose | Auth |
|------|------|---------|------|
| Dashboard | `pages/Dashboard.jsx` | URES gauge, trend chart, alert feed, savings summary, context banner | Public |
| Security | `pages/SecurityMonitoring.jsx` | Security-focused alert view | Public |
| Energy | `pages/EnergyMonitoring.jsx` | Energy-focused alert view + URES decomposition | Public |
| Investigations | `pages/Investigations.jsx` | Three-tier panel: AUTO / PENDING / NEVER_AUTO + forensic flow | **Face ID** |
| Server Control | `pages/ServerControlCenter.jsx` | Live infrastructure controls | **Face ID** |
| Carbon Analytics | `pages/ReportPage.jsx` | Manager report: ASR, MTTR, CIS, baselines, formulas | Public |
| Audit Logs | `pages/AuditLogs.jsx` | Rolling 500-entry buffer of system + user events | Public |
| Settings | `pages/Settings.jsx` | Demo controls: inject scenarios, reset state | Public |

`App.jsx` polls `/api/context/current`, `/api/ures/current`, `/api/ures/history`, `/api/alerts`, `/api/recommendations`, `/api/savings/summary` every 5 seconds and diffs the alert list — any newly appearing alert is logged to the in-memory audit buffer with `SECURITY_ALERT` type.

---

**Built for Hilti** — Singapore Operations (`ap-southeast-1`)
