from fastapi import APIRouter, HTTPException
from backend.db import db_state
from backend.engine.ures_calculator import calculate_ures
from datetime import datetime

router = APIRouter(prefix="/remediate", tags=["Remediation Operations"])


@router.post("/{scenario_id}")
def remediate_scenario(scenario_id: str):
    target = next((sc for sc in db_state.scenarios if sc["id"] == scenario_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found.")
    if target.get("remediated", False):
        ctx = db_state.duty_mode
        return {"message": f"{scenario_id} is already remediated.", "ures": calculate_ures(db_state.scenarios, ctx)}
    if target.get("action_type") == "NEVER_AUTO":
        raise HTTPException(
            status_code=400,
            detail=f"{scenario_id} is NEVER_AUTO — human judgment required. Use POST /api/oncall/{scenario_id}/resolve"
        )

    ctx = db_state.duty_mode
    ures_before = calculate_ures(db_state.scenarios, ctx)["ures"]
    target["remediated"] = True
    target["remedied_at"] = datetime.now().isoformat()
    db_state.total_scenarios_fixed += 1
    db_state.cumulative_co2_saved += target.get("savings_co2", 0)
    db_state.cumulative_usd_saved += target.get("savings_usd", 0)
    ures_after = calculate_ures(db_state.scenarios, ctx)["ures"]

    action_type = target.get("action_type", "PENDING_APPROVAL")
    if action_type == "AUTO_EXECUTE":
        msg = f"{scenario_id} auto-remediated. Configuration corrected. No approval required."
    else:
        msg = f"{scenario_id} approved and executed. Infrastructure change applied."

    return {
        "message": msg,
        "ures_before": ures_before,
        "ures_after": ures_after,
        "ures_delta": round(ures_after - ures_before, 1),
        "total_co2_saved": round(db_state.cumulative_co2_saved, 2),
        "ures": calculate_ures(db_state.scenarios, ctx),
    }
