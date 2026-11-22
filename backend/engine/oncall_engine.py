from datetime import datetime

ONCALL_CONTACTS = [
    {
        "name": "Syed Fadzillah",
        "email": "syed.fadzillah@hilti.com",
        "role": "Cloud Security Lead — AP-Southeast",
        "phone": "+60 3-2116 9900"
    },
    {
        "name": "Priya Nair",
        "email": "priya.nair@hilti.com",
        "role": "CISO Deputy — Hilti Digital",
        "phone": "+65 6571 2233"
    }
]

NEVER_AUTO_TRIGGERS = [
    "offpeak_egress_spike",
    "unusual_login_pattern",
    "bulk_file_access",
]


class OnCallManager:
    def __init__(self):
        self.dispatch_logs = []

    def trigger_oncall(self, scenario: dict) -> dict:
        """
        Creates an on-call alert for NEVER_AUTO scenarios.
        Attaches identity context so the on-call engineer can make a decision
        within 30 seconds without additional investigation.
        """
        timestamp = datetime.now().isoformat()
        primary = ONCALL_CONTACTS[0]
        identity = scenario.get("identity_context") or {}

        log_entry = {
            "timestamp": timestamp,
            "event": f"NEVER_AUTO INTERCEPT: {scenario['id']} — {scenario['name']}",
            "recipient": primary["name"],
            "channel": "PagerDuty + Email",
            "message": (
                f"Anomalous egress detected from account {identity.get('account', 'unknown')}. "
                f"IP {identity.get('ip', 'unknown')} — seen before: {identity.get('ip_seen_before', False)}. "
                f"Action: {identity.get('action', 'unknown')}. "
                f"Risk hint: {identity.get('risk_hint', 'UNKNOWN')}. Human judgment required."
            ),
            "identity_context": identity,
            "actions_available": ["BLOCK_ACCOUNT", "MARK_LEGITIMATE", "INVESTIGATE"]
        }
        self.dispatch_logs.append(log_entry)

        return {
            "status": "pending",
            "contact": primary,
            "dispatched_at": timestamp,
            "logs": self.dispatch_logs
        }

    def resolve_alert(self, action: str) -> dict:
        """action: BLOCK_ACCOUNT | MARK_LEGITIMATE | INVESTIGATE"""
        timestamp = datetime.now().isoformat()
        action_messages = {
            "BLOCK_ACCOUNT": "Account suspended. Access revoked pending security review. Incident logged to SIEM.",
            "MARK_LEGITIMATE": "Access verified as legitimate by on-call engineer. Incident closed. No data breach.",
            "INVESTIGATE": "Forensic investigation initiated. Account flagged. CloudTrail logs exported to S3."
        }
        log_entry = {
            "timestamp": timestamp,
            "event": f"Alert resolved: {action}",
            "recipient": "Security Operations",
            "channel": "Terminal",
            "message": action_messages.get(action, f"Action taken: {action}")
        }
        self.dispatch_logs.append(log_entry)
        return {
            "status": "acknowledged",
            "action_taken": action,
            "logs": self.dispatch_logs
        }

    def reset(self):
        self.dispatch_logs = []


oncall_manager = OnCallManager()
