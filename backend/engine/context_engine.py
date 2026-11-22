def get_cloud_context_by_hour(hour: int) -> str:
    """
    DUTY:     06:00-18:00 — Security team active, business operations running
    OFF_DUTY: 18:00-06:00 — Security team unavailable, higher risk exposure
    """
    if 6 <= hour < 18:
        return "DUTY"
    return "OFF_DUTY"





def get_context_description(context: str) -> str:
    descriptions = {
        "DUTY":     "Security team is actively monitoring. Infrastructure supporting business operations. Faster incident response capability.",
        "OFF_DUTY": "Security team unavailable. All anomalous activity triggers immediate alerts. Higher risk exposure window — incidents hardest to respond to.",
    }
    return descriptions.get(context, "")
