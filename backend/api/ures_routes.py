from fastapi import APIRouter
from backend.db import db_state
from backend.engine.ures_calculator import calculate_ures
from backend.engine.context_engine import get_context_description

router = APIRouter(prefix="/ures", tags=["URES Score & Metrics"])


@router.get("/current")
def get_current_ures():
    ctx = db_state.duty_mode
    return calculate_ures(db_state.scenarios, ctx)


@router.get("/history")
def get_ures_history():
    ctx = db_state.duty_mode
    result = calculate_ures(db_state.scenarios, ctx)
    timeline = [entry.copy() for entry in db_state.timeline]
    # No simulated clock anymore — make the latest point reflect the live score.
    if timeline:
        timeline[-1]["ures"] = result["ures"]
        timeline[-1]["security_score"] = result["security_score"]
        timeline[-1]["energy_score"] = result["energy_score"]
    return {"timeline": timeline}


@router.get("/scores")
def get_scores():
    context = db_state.duty_mode
    result = calculate_ures(db_state.scenarios, context)
    return {
        "security_score": result["security_score"],
        "energy_score": result["energy_score"],
        "ures_score": result["ures"],
        "active_count": result["active_count"],
        "duty_mode": db_state.duty_mode,
        "cloud_context": context,
        "context_description": get_context_description(context),
        "total_co2_saved": round(db_state.cumulative_co2_saved, 2),
        "scenarios": db_state.scenarios,
    }
