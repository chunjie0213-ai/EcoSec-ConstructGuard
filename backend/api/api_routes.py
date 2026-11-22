from fastapi import APIRouter, HTTPException
from backend.db import db_state
from backend.engine.ures_calculator import calculate_ures
from backend.engine.context_engine import get_context_description
from datetime import datetime
import urllib.request
import threading
import socket
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from threading import Lock

# ── Gmail credentials — set via env vars or fill in directly ──────
GMAIL_USER     = os.environ.get("GMAIL_USER", "")
GMAIL_APP_PASS = os.environ.get("GMAIL_APP_PASSWORD", "")

_flood_lock = Lock()
_FLOOD_THRESHOLD = 50

NTFY_TOPIC = "constructguard-hilti-sg-4821"

# Set NGROK_URL here OR via the NGROK_URL environment variable.
# Run: .\ngrok.exe http 8000  → copy the https://xxx.ngrok-free.app URL
# The phone's ntfy APPROVE button must be able to reach this URL.
NGROK_URL = os.environ.get("NGROK_URL", None)

def _get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "localhost"

_BACKEND_URL = NGROK_URL if NGROK_URL else f"http://{_get_lan_ip()}:8000"
print(f"[auth] ntfy approve URL base: {_BACKEND_URL}")

_FORENSIC_DATA = {
    "forensic_logs": [
        {"time": "02:17:09", "action": "s3:ListObjects",        "resource": "hilti-bim-assets-prod",   "note": "47 objects enumerated",      "suspicious": False},
        {"time": "02:17:11", "action": "s3:GetObject",          "resource": "structural-floor-B2.ifc", "note": "8.2 GB download",            "suspicious": True},
        {"time": "02:17:58", "action": "s3:GetObject",          "resource": "MEP-coordination-v3.ifc", "note": "1.1 GB download",            "suspicious": False},
        {"time": "02:18:33", "action": "iam:GetUser",           "resource": "ahmad.razif",             "note": "self-lookup",                "suspicious": False},
        {"time": "02:19:01", "action": "sts:GetCallerIdentity", "resource": "UNKNOWN",                 "note": "permission probe ← anomaly", "suspicious": True},
    ],
    "session_summary": {
        "files_accessed": 3,
        "total_gb":       9.3,
        "avg_session_mb": 48,
        "deviation_pct":  19275,
    },
    "key_finding": "sts:GetCallerIdentity at 02:19 — normal employees do not probe their own permission boundary. Consistent with attacker reconnoitering for privilege escalation after initial access.",
}

def _send_login_auth_push():
    try:
        approve_url = f"{_BACKEND_URL}/api/auth/approve"
        req = urllib.request.Request(
            f"https://ntfy.sh/{NTFY_TOPIC}",
            data="ConstructGuard login request. Approve with Face ID on your phone to complete authentication.".encode("ascii"),
            headers={
                "Title": "LOGIN APPROVAL REQUIRED - ConstructGuard",
                "Priority": "urgent",
                "Tags": "key,lock",
                "Actions": f"http, APPROVE - Face ID, {approve_url}, method=POST",
            },
            method="POST",
        )
        urllib.request.urlopen(req, timeout=5)
    except Exception as e:
        print(f"[ntfy] login push failed: {e}")


def _send_investigation_notification(alert_id: str):
    try:
        req = urllib.request.Request(
            f"https://ntfy.sh/{NTFY_TOPIC}",
            data=f"Forensic investigation initiated for {alert_id}. CloudTrail logs exported. Security team notified.".encode("ascii"),
            headers={
                "Title": f"INVESTIGATION STARTED — {alert_id}",
                "Priority": "high",
                "Tags": "mag,shield",
            },
            method="POST",
        )
        urllib.request.urlopen(req, timeout=5)
    except Exception as e:
        print(f"[ntfy] investigation notification failed: {e}")


def _send_legitimate_email(alert_id: str, title: str, severity: str):
    if not GMAIL_USER or not GMAIL_APP_PASS:
        print("[email] GMAIL_USER or GMAIL_APP_PASSWORD not set — skipping email")
        return
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"[ConstructGuard] LEGITIMATE — {alert_id} ({severity})"
        msg["From"]    = GMAIL_USER
        msg["To"]      = GMAIL_USER
        body = (
            f"ConstructGuard Security Platform — Marked as Legitimate\n\n"
            f"Incident  : {alert_id}\n"
            f"Title     : {title}\n"
            f"Severity  : {severity}\n"
            f"Action    : MARKED LEGITIMATE\n"
            f"Time      : {datetime.now().strftime('%Y-%m-%d %H:%M:%S MYT')}\n\n"
            f"The on-call engineer reviewed this incident and verified it as legitimate activity. No breach detected. Incident closed.\n\n"
            f"This notification was sent automatically by ConstructGuard.\n"
            f"Hilti Group — Singapore Operations (ap-southeast-1)\n"
        )
        msg.attach(MIMEText(body, "plain"))
        with smtplib.SMTP("smtp.gmail.com", 587) as smtp:
            smtp.starttls()
            smtp.login(GMAIL_USER, GMAIL_APP_PASS)
            smtp.sendmail(GMAIL_USER, GMAIL_USER, msg.as_string())
        print(f"[email] Legitimate notification sent for {alert_id} to {GMAIL_USER}")
    except Exception as e:
        print(f"[email] Failed to send legitimate email for {alert_id}: {e}")


def _send_execute_email(alert_id: str, title: str, severity: str):
    if not GMAIL_USER or not GMAIL_APP_PASS:
        print("[email] GMAIL_USER or GMAIL_APP_PASSWORD not set — skipping email")
        return
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"[ConstructGuard] EXECUTE CONFIRMED — {alert_id} ({severity})"
        msg["From"]    = GMAIL_USER
        msg["To"]      = GMAIL_USER
        body = (
            f"ConstructGuard Security Platform — Execute Confirmed\n\n"
            f"Incident  : {alert_id}\n"
            f"Title     : {title}\n"
            f"Severity  : {severity}\n"
            f"Action    : EXECUTE CONFIRMED\n"
            f"Time      : {datetime.now().strftime('%Y-%m-%d %H:%M:%S MYT')}\n\n"
            f"The on-call engineer reviewed the forensic evidence and confirmed execution of remediation for this incident.\n\n"
            f"This notification was sent automatically by ConstructGuard.\n"
            f"Hilti Group — Singapore Operations (ap-southeast-1)\n"
        )
        msg.attach(MIMEText(body, "plain"))
        with smtplib.SMTP("smtp.gmail.com", 587) as smtp:
            smtp.starttls()
            smtp.login(GMAIL_USER, GMAIL_APP_PASS)
            smtp.sendmail(GMAIL_USER, GMAIL_USER, msg.as_string())
        print(f"[email] Execute notification sent for {alert_id} to {GMAIL_USER}")
    except Exception as e:
        print(f"[email] Failed to send email for {alert_id}: {e}")


def _send_stepup_push(alert_id: str):
    try:
        approve_url = f"{_BACKEND_URL}/api/oncall/{alert_id}/approve-stepup"
        req = urllib.request.Request(
            f"https://ntfy.sh/{NTFY_TOPIC}",
            data=f"Forensic investigation triggered for {alert_id}. Tap APPROVE below to verify identity via Face ID.".encode("ascii"),
            headers={
                "Title": "STEP-UP AUTH REQUIRED - ConstructGuard",
                "Priority": "urgent",
                "Tags": "warning,key",
                "Actions": f"http, APPROVE - Face ID, {approve_url}, method=POST",
            },
            method="POST",
        )
        urllib.request.urlopen(req, timeout=5)
    except Exception as e:
        print(f"[ntfy] push failed: {e}")

router = APIRouter(tags=["Top-level API"])


def _ctx():
    return db_state.duty_mode


@router.get("/context/current")
def get_context():
    mode = db_state.duty_mode
    label_map = {"DUTY": "On Duty", "OFF_DUTY": "Off Duty"}
    return {
        "mode": mode,
        "label": label_map.get(mode, mode),
        "description": get_context_description(mode),
        "safe_for_auto_remediation": mode == "OFF_DUTY",
    }


@router.get("/alerts")
def get_alerts():
    return [sc for sc in db_state.scenarios if not sc.get("remediated", False)]


@router.get("/recommendations")
def get_recommendations():
    active = [sc for sc in db_state.scenarios if not sc.get("remediated", False)]
    return {
        "auto_execute":     [sc for sc in active if sc.get("action_type") == "AUTO_EXECUTE"],
        "pending_approval": [sc for sc in active if sc.get("action_type") == "PENDING_APPROVAL"],
        "never_auto":       [sc for sc in active if sc.get("action_type") == "NEVER_AUTO"],
    }


@router.get("/oncall/{alert_id}/forensic")
def get_forensic(alert_id: str):
    """Return static CloudTrail forensic data for investigation panel."""
    return {"alert_id": alert_id, "data": _FORENSIC_DATA}


@router.post("/oncall/{alert_id}/execute-confirmed")
def execute_confirmed(alert_id: str):
    """Confirm execution after investigation — works for any action_type. Sends email."""
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    if target.get("remediated", False):
        raise HTTPException(status_code=400, detail=f"{alert_id} already resolved.")

    ctx = db_state.duty_mode
    target["remediated"]       = True
    target["remedied_at"]      = datetime.now().isoformat()
    target["resolution_action"] = "EXECUTE_CONFIRMED"
    db_state.total_scenarios_fixed  += 1
    db_state.cumulative_co2_saved   += target.get("savings_co2", 0)
    db_state.cumulative_usd_saved   += target.get("savings_usd", 0)

    threading.Thread(
        target=_send_execute_email,
        args=(alert_id, target.get("title", "Unknown"), target.get("severity", "UNKNOWN")),
        daemon=True,
    ).start()

    return {
        "message": f"{alert_id} executed and resolved. Email notification sent.",
        "alert_id": alert_id,
        "ures": calculate_ures(db_state.scenarios, ctx),
    }


@router.post("/oncall/{alert_id}/legitimate-confirmed")
def legitimate_confirmed(alert_id: str):
    """Mark any incident as legitimate — works for any action_type. Sends email."""
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    if target.get("remediated", False):
        raise HTTPException(status_code=400, detail=f"{alert_id} already resolved.")

    ctx = db_state.duty_mode
    target["remediated"]        = True
    target["remedied_at"]       = datetime.now().isoformat()
    target["resolution_action"] = "MARK_LEGITIMATE"
    db_state.total_scenarios_fixed += 1
    db_state.cumulative_co2_saved  += target.get("savings_co2", 0)
    db_state.cumulative_usd_saved  += target.get("savings_usd", 0)

    threading.Thread(
        target=_send_legitimate_email,
        args=(alert_id, target.get("title", "Unknown"), target.get("severity", "UNKNOWN")),
        daemon=True,
    ).start()

    return {
        "message": f"{alert_id} marked as legitimate. Email notification sent.",
        "alert_id": alert_id,
        "ures": calculate_ures(db_state.scenarios, ctx),
    }


@router.post("/oncall/{alert_id}/investigate")
def start_investigation(alert_id: str):
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    if target.get("action_type") != "NEVER_AUTO":
        raise HTTPException(status_code=400, detail=f"{alert_id} is not NEVER_AUTO.")
    if target.get("remediated", False):
        raise HTTPException(status_code=400, detail=f"{alert_id} already resolved.")
    target["investigating"] = True
    target["step_up_pending"] = False
    threading.Thread(target=_send_investigation_notification, args=(alert_id,), daemon=True).start()
    return {"status": "NOTIFIED", "alert_id": alert_id, "data": _FORENSIC_DATA}


@router.post("/oncall/{alert_id}/approve-stepup")
def approve_stepup(alert_id: str):
    """Called by ntfy action button on the phone after Face ID."""
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    target["step_up_pending"] = False
    target["investigating"] = True
    return {"approved": True, "alert_id": alert_id, "data": _FORENSIC_DATA}


@router.get("/oncall/{alert_id}/auth-status")
def get_auth_status(alert_id: str):
    """Polled by frontend every second to detect phone approval."""
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    if target.get("investigating"):
        return {"approved": True, "data": _FORENSIC_DATA}
    return {"approved": False}


def _session_baselines():
    """Session-aware before/after figures shared by /savings/summary and /report.

    "session-visible" = scenarios the user can act on:
      • currently active (not remediated), OR
      • resolved THIS session (has a remedied_at timestamp set by the user)
    Pre-loaded scenarios already remediated in the JSON (no remedied_at) are excluded,
    so baseline == current when nothing has been done yet → 0% change is correct.
    Both endpoints call this so the Dashboard and Carbon Analytics never disagree.
    """
    from datetime import date
    today_str = date.today().isoformat()
    scenarios = db_state.scenarios

    visible = [sc for sc in scenarios if not sc.get("remediated", False) or sc.get("remedied_at")]
    active  = [sc for sc in scenarios if not sc.get("remediated", False)]
    ghost   = [dict(sc, remediated=False) for sc in visible]

    return {
        "baseline_ures":  round(calculate_ures(ghost, db_state.duty_mode)["ures"], 1),
        "baseline_co2":   round(sum(sc.get("savings_co2", 0) for sc in visible), 2),
        "baseline_usd":   round(sum(sc.get("savings_usd", 0) for sc in visible), 2),
        "current_co2":    round(sum(sc.get("savings_co2", 0) for sc in active), 2),
        "current_usd":    round(sum(sc.get("savings_usd", 0) for sc in active), 2),
        "resolved_today": sum(
            1 for sc in scenarios
            if sc.get("remediated") and (sc.get("remedied_at") or "").startswith(today_str)
        ),
    }


@router.get("/savings/summary")
def get_savings_summary():
    b = _session_baselines()
    return {
        "scenarios_fixed":     db_state.total_scenarios_fixed,
        "total_scenarios":     len(db_state.scenarios),
        "total_usd_per_month": round(db_state.cumulative_usd_saved, 2),
        "total_co2_per_day":   round(db_state.cumulative_co2_saved, 2),
        "carbon_source": "IEA 2023, Singapore grid (0.431 kgCO2e/kWh), Uptime Institute PUE 1.2",
        "today_resolved":      b["resolved_today"],
        "baseline_ures":       b["baseline_ures"],
        "baseline_co2":        b["baseline_co2"],
        "baseline_usd":        b["baseline_usd"],
        "current_co2_at_risk": b["current_co2"],
        "current_usd_at_risk": b["current_usd"],
    }


@router.get("/oncall/pending")
def get_oncall_pending():
    return [
        sc for sc in db_state.scenarios
        if sc.get("action_type") == "NEVER_AUTO" and not sc.get("remediated", False)
    ]


@router.post("/oncall/{alert_id}/resolve")
def resolve_oncall(alert_id: str, action: str = "MARK_LEGITIMATE"):
    valid = ["BLOCK_ACCOUNT", "MARK_LEGITIMATE", "INVESTIGATE"]
    if action not in valid:
        raise HTTPException(status_code=400, detail=f"action must be one of {valid}")
    target = next((sc for sc in db_state.scenarios if sc["id"] == alert_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"{alert_id} not found.")
    if target.get("action_type") != "NEVER_AUTO":
        raise HTTPException(status_code=400, detail=f"{alert_id} is not NEVER_AUTO.")
    if target.get("remediated", False):
        raise HTTPException(status_code=400, detail=f"{alert_id} already resolved.")
    target["remediated"] = True
    target["remedied_at"] = datetime.now().isoformat()
    target["resolution_action"] = action
    db_state.total_scenarios_fixed += 1
    db_state.cumulative_co2_saved  += target.get("savings_co2", 0)
    db_state.cumulative_usd_saved  += target.get("savings_usd", 0)
    labels = {
        "BLOCK_ACCOUNT":   "Account suspended. Access revoked. Incident logged to SIEM.",
        "MARK_LEGITIMATE": "Access verified as legitimate by on-call engineer. No breach.",
        "INVESTIGATE":     "Forensic investigation initiated. CloudTrail logs exported.",
    }
    return {"message": labels[action], "action_taken": action,
            "ures": calculate_ures(db_state.scenarios, _ctx())}


@router.get("/system/trust-status")
def get_trust_status():
    with _flood_lock:
        db_state.trust_status_hit_count += 1
        if db_state.trust_status_hit_count >= _FLOOD_THRESHOLD:
            s007 = next((sc for sc in db_state.scenarios if sc["id"] == "S007"), None)
            if s007 and s007.get("remediated"):
                s007["remediated"] = False
                s007["detected_at"] = datetime.now().isoformat()
                print(f"[flood] S007 activated after {db_state.trust_status_hit_count} hits")

    return {
        "trust_architecture": {
            "role_arn":                 "arn:aws:iam::971234567890:role/ConstructGuard-ReadOnly",
            "external_id_protection":   "Enabled (UUID: cg-a3f9e2b1-hilti-sg)",
            "permission_scope":         ["SecurityAudit", "ViewOnlyAccess"],
            "write_access_granted":     "NONE — Zero-Write enforced",
        },
        "audit_trail": [
            {"time": "02:17:12", "action": "ec2:DescribeInstances",    "resource": "ap-southeast-1",         "write": False},
            {"time": "02:17:14", "action": "s3:GetBucketAcl",          "resource": "hilti-bim-assets-prod",  "write": False},
            {"time": "02:17:31", "action": "iam:ListRolePolicies",      "resource": "hilti-cicd-deployer",    "write": False},
            {"time": "02:17:58", "action": "rds:DescribeDBInstances",   "resource": "hilti-project-db-prod",  "write": False},
            {"time": "02:18:03", "action": "cloudwatch:GetMetricData",  "resource": "vpc-egress-main",        "write": False},
        ],
    }


@router.post("/auth/request")
def request_login_auth():
    db_state.login_auth_state = {"pending": True, "approved": False}
    threading.Thread(target=_send_login_auth_push, daemon=True).start()
    return {"status": "PENDING"}


@router.get("/auth/status")
def get_login_auth_status():
    return {"approved": db_state.login_auth_state.get("approved", False)}


@router.post("/auth/approve")
def approve_login_auth():
    db_state.login_auth_state = {"pending": False, "approved": True}
    return {"approved": True}


@router.post("/auth/reset")
def reset_login_auth():
    db_state.login_auth_state = {"pending": False, "approved": False}
    return {"reset": True}


@router.get("/report")
def get_report():
    scenarios = db_state.scenarios
    remediated = [s for s in scenarios if s.get("remediated")]
    active     = [s for s in scenarios if not s.get("remediated")]
    context    = _ctx()
    ures_now   = calculate_ures(scenarios, context)
    _bl        = _session_baselines()

    # Energy breakdown — include calculation formula string from JSON
    energy_breakdown = []
    for s in scenarios:
        ef   = s.get("energy_findings", [])
        calc = next((f.get("calculation") for f in ef if f.get("calculation")), None)
        energy_breakdown.append({
            "id":            s["id"],
            "title":         s["title"],
            "kgco2_per_day": s.get("savings_co2", 0),
            "savings_usd":   s.get("savings_usd", 0),
            "severity":      s["severity"],
            "action_type":   s["action_type"],
            "status":        "RESOLVED" if s.get("remediated") else "ACTIVE",
            "resolved_at":   s.get("remedied_at"),
            "calculation":   calc,
            "compliance":    next(
                (f.get("compliance") for f in s.get("security_findings", []) if f.get("compliance")),
                None,
            ),
        })

    # ASR — Attack Surface Reduction metrics
    def _count(rule_kw):
        total_  = sum(1 for s in scenarios if any(rule_kw in f["rule"] for f in s.get("security_findings", [])))
        active_ = sum(1 for s in active    if any(rule_kw in f["rule"] for f in s.get("security_findings", [])))
        return {"before": total_, "after": active_, "fixed": total_ - active_}

    asr = {
        "public_buckets":   _count("public_storage"),
        "overperm_iam":     _count("iam_overpermission"),
        "unencrypted_db":   _count("db_no_encryption"),
        "idle_gpu_nodes":   _count("idle_instance"),
        "egress_anomalies": _count("offpeak_egress"),
        "total_before":     len(scenarios),
        "total_after":      len(active),
    }

    # CIS Benchmark compliance coverage
    # Each scenario maps to specific CIS AWS Foundations Benchmark v2.0 checks
    _CIS_CHECKS = {
        "S001": ["2.2.1", "2.2.2", "2.2.3"],           # EC2 instance lifecycle governance
        "S002": ["2.1.1", "2.1.2", "2.1.3", "2.1.4"],  # S3 public access block
        "S003": ["1.4",   "1.5",   "1.16"],             # IAM least privilege
        "S004": ["2.3.1", "2.3.2", "2.3.3", "2.3.4"],  # RDS encryption at rest
        "S005": ["4.1",   "4.2"],                       # Security scanning schedule
        "S006": ["3.11",  "3.12",  "5.4"],              # Log monitoring + VPC flow logs
    }
    _CIS_BASE   = 22   # checks passing with all 6 active
    _CIS_TOTAL  = 40   # total checks in scope

    # Count every remediated scenario — including injected clones (e.g. "S002-3"),
    # whose parent id is the part before the "-" suffix. Each resolved issue adds
    # its mapped controls; the +_CIS_BASE start and the cap below keep it within scope.
    def _parent(scenario_id):
        return scenario_id.split("-")[0]
    checks_gained = sum(
        len(_CIS_CHECKS[_parent(s["id"])])
        for s in scenarios
        if s.get("remediated") and _parent(s["id"]) in _CIS_CHECKS
    )
    cis = {
        "framework":    "CIS AWS Foundations Benchmark v2.0",
        "total_checks": _CIS_TOTAL,
        "before":       _CIS_BASE,
        "after":        min(_CIS_BASE + checks_gained, _CIS_TOTAL - 2),
        "pct_before":   round(_CIS_BASE / _CIS_TOTAL * 100),
        "pct_after":    round(min(_CIS_BASE + checks_gained, _CIS_TOTAL - 2) / _CIS_TOTAL * 100),
    }

    # MTTR — Mean Time to Remediate
    mttr = {
        "industry_avg_hours":          72,
        "auto_execute_seconds":         30,
        "pending_approval_minutes":      5,
        "hours_saved_per_incident":     71.99,
        "incidents_auto_fixed":   sum(1 for s in remediated if s.get("action_type") == "AUTO_EXECUTE"),
        "incidents_approved":     sum(1 for s in remediated if s.get("action_type") == "PENDING_APPROVAL"),
    }

    return {
        "generated_at": datetime.now().isoformat(),
        "report_date":  datetime.now().strftime("%Y-%m-%d"),
        "summary": {
            "ures_current":              ures_now["ures"],
            "ures_rating":               ures_now["rating"],
            "context":                   context,
            "context_multipliers":       ures_now.get("context_multipliers", {}),
            "total_incidents":           len(scenarios),
            "resolved":                  len(remediated),
            "active":                    len(active),
            "total_co2_saved_per_day":   round(sum(s.get("savings_co2", 0) for s in remediated), 2),
            "total_usd_saved_per_month": round(sum(s.get("savings_usd", 0) for s in remediated), 2),
            "carbon_source": "IEA 2023, Singapore grid 0.431 kgCO2e/kWh, PUE 1.2",
            # Session-aware baselines — identical computation to /savings/summary
            # so the Carbon Analytics page matches the Dashboard exactly.
            "baseline_ures":  _bl["baseline_ures"],
            "baseline_co2":   _bl["baseline_co2"],
            "current_co2":    _bl["current_co2"],
            "baseline_usd":   _bl["baseline_usd"],
            "current_usd":    _bl["current_usd"],
            "resolved_today": _bl["resolved_today"],
        },
        "energy_breakdown": energy_breakdown,
        "asr":              asr,
        "cis":              cis,
        "mttr":             mttr,
        "compliance_flags": [
            s["id"] for s in active
            if any(f.get("compliance") for f in s.get("security_findings", []))
        ],
    }
