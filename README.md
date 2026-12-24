# ConstructGuard

A hackathon prototype that puts cloud security findings and wasted energy on one dashboard. Built by a team for ImagineHack 2026 (Hilti track).

The idea: an unfixed cloud problem often also burns compute. An idle GPU server left on overnight is a security, cost and carbon issue at the same time, so we give it one score.

> **Everything shown is simulated.** The AWS account, resources, people, e-mail addresses, incidents and savings come from JSON files and constants in this repository. ConstructGuard does not connect to a real cloud account, and it is not a Hilti product.

## What it does

- **URES score (0 to 100):** `security × 0.6 + energy × 0.4`. It drops when an incident appears and recovers when it is fixed.
- **Duty and off-duty mode:** the same finding costs more outside working hours (security ×1.5, energy ×2.0) than during them (×0.8, ×0.5).
- **Three levels of response:** fix automatically, ask for approval, or never automate and hand it to a person.
- **Eight scenarios:** for example idle GPU servers, a public storage bucket, an over-permissioned role and unusual data egress.
- **Request flood detection:** middleware counts requests and raises an incident above 150 requests in 10 seconds.
- **Manager report:** score, estimated CO₂ and cost before and after the operator's actions.

Ratings: 75 or more is healthy, 50 to 74 moderate, 25 to 49 high risk, below 25 critical.

## Stack

React 18, Vite, Tailwind CSS 4 and ApexCharts on the front end. FastAPI with in-memory state on the back end. There is no database, so restarting the server resets the demo.

## Run it

Needs Python 3.9+ and Node.js 20.19+.

```bash
git clone https://github.com/chunjie0213-ai/EcoSec-ConstructGuard.git
cd EcoSec-ConstructGuard

python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```bash
cd EcoSec-ConstructGuard/frontend
npm ci
npm run dev
```

Open http://localhost:5173. The API documentation is at http://localhost:8000/docs.

### Optional settings

Copy `.env.example` to `.env`. The dashboard works without any of these.

| Variable | Purpose |
|---|---|
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Send yourself an e-mail after an action. Use a Gmail app password, never your normal one. |
| `NGROK_URL` | Public address for approving an action from a phone on another network |

Phone approval uses [ntfy](https://ntfy.sh). Topics there are public: anyone who knows the name can read and send messages. Before trying it, change `NTFY_TOPIC` in `backend/api/api_routes.py` to a long random name of your own.

### Try the flood detection

`attack.py` sends 300 requests to `localhost:8000` so you can watch the incident appear. Install `requests` first, and keep the target on your own machine.

```bash
pip install requests
python attack.py
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/ures/current`, `/api/ures/history` | Current score and history |
| GET | `/api/alerts`, `/api/recommendations` | Active incidents and suggested actions |
| POST | `/api/remediate/{scenario_id}` | Apply a fix |
| GET | `/api/oncall/pending` | Incidents waiting for a person |
| GET | `/api/report` | Manager report |
| POST | `/api/demo/inject/{scenario_id}`, `/api/demo/set_mode`, `/api/demo/reset` | Control the demo |

## Limits

- Run it on your own computer only. The API has no real authentication and accepts requests from any origin.
- Score weights, carbon multipliers and savings are demo assumptions, not measured results.
- There are no automated tests.
