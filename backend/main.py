import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

import time
import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from backend.api import ures_routes, demo_routes, remediate, api_routes
from backend.db import db_state
from datetime import datetime

app = FastAPI(
    title="ConstructGuard API",
    description="Backend API for managing building rhythm, URES scoring, and automated remediations.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(ures_routes.router, prefix="/api")
app.include_router(demo_routes.router, prefix="/api")
app.include_router(remediate.router, prefix="/api")
app.include_router(api_routes.router, prefix="/api")

# ── Live CPU Attack Detection Middleware ──────────────────────────────────
_req_timestamps: list[float] = []
ATTACK_THRESHOLD = 150   # requests per 10-second window

@app.middleware("http")
async def detect_cpu_attack(request: Request, call_next):
    global _req_timestamps
    now = time.time()
    _req_timestamps.append(now)
    _req_timestamps = [t for t in _req_timestamps if now - t < 10]

    if len(_req_timestamps) > ATTACK_THRESHOLD:
        s007 = next((sc for sc in db_state.scenarios if sc["id"] == "S007"), None)
        if s007 and s007.get("remediated", True):
            s007["remediated"] = False
            s007["detected_at"] = datetime.now().isoformat()
            print(f"[ATTACK DETECTED] {len(_req_timestamps)} req/10s — S007 injected into dashboard")

    response = await call_next(request)
    return response


@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "ConstructGuard Backend",
        "documentation": "/docs"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
