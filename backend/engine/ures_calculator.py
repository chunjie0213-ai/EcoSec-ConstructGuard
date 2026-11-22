_ENERGY_MULTIPLIER = {
    "DUTY":     0.5,   # infrastructure may still support active business operations
    "OFF_DUTY": 2.0,   # idle systems outside operational hours = significant waste
}
_SECURITY_MULTIPLIER = {
    "DUTY":     0.8,   # team online, faster response reduces effective risk
    "OFF_DUTY": 1.5,   # incidents hardest to respond to, risk window widest
}


def calculate_ures(scenarios: list[dict], context: str = "DUTY") -> dict:
    """
    URES = Security × 0.6 + Energy × 0.4
    Context multipliers amplify penalties during off-duty hours:
    - Energy  ×2.0 OFF_DUTY (idle GPU after hours = pure waste)
    - Security ×1.5 OFF_DUTY (attack hardest to respond to)
    Dedup: same rule:resource_id counts only once.
    """
    seen = set()
    sec_ded = 0
    eng_ded = 0

    sec_mult = _SECURITY_MULTIPLIER.get(context, 1.0)
    eng_mult = _ENERGY_MULTIPLIER.get(context, 1.0)

    for s in scenarios:
        if s.get("remediated"):
            continue
        resource_id = s.get("resource_id", s["id"])

        for f in s.get("security_findings", []):
            key = f"{f['rule']}:{resource_id}"
            if key not in seen:
                sec_ded += f["score_impact"] * sec_mult
                seen.add(key)

        for f in s.get("energy_findings", []):
            key = f"{f['rule']}:{resource_id}"
            if key not in seen:
                cm = f.get("carbon_multiplier", 1.0)
                eng_ded += f["score_impact"] * cm * eng_mult
                seen.add(key)

    sec = max(0, round(100 + sec_ded, 1))
    eng = max(0, round(100 + eng_ded, 1))
    ures = round(sec * 0.6 + eng * 0.4, 1)

    if ures >= 75:
        rating = "HEALTHY"
    elif ures >= 50:
        rating = "MODERATE"
    elif ures >= 25:
        rating = "HIGH RISK"
    else:
        rating = "CRITICAL"

    return {
        "ures": ures,
        "security_score": sec,
        "energy_score": eng,
        "rating": rating,
        "active_count": sum(1 for s in scenarios if not s.get("remediated")),
        "context": context,
        "context_multipliers": {"security": sec_mult, "energy": eng_mult},
    }


def calculate_ures_scores(scenarios: list[dict], context: str = "DUTY") -> dict:
    result = calculate_ures(scenarios, context)
    return {
        "security_score": result["security_score"],
        "energy_score": result["energy_score"],
        "ures_score": result["ures"],
        "active_count": result["active_count"],
    }
