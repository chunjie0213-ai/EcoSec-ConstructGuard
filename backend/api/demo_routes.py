import copy
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.db import db_state
from backend.engine.ures_calculator import calculate_ures
from datetime import datetime

router = APIRouter(prefix="/demo", tags=["Demo Controls"])



@router.post("/inject/{scenario_id}")
def inject_scenario(scenario_id: str):
    target = next((sc for sc in db_state.scenarios if sc["id"] == scenario_id), None)
    if target is None:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found.")

    ctx = db_state.duty_mode
    ures_before = calculate_ures(db_state.scenarios, ctx)["ures"]

    if not target.get("remediated", False):
        # Already active — clone it so the incident count increases
        siblings = [s for s in db_state.scenarios
                    if s["id"] == scenario_id or s["id"].startswith(f"{scenario_id}-")]
        clone_num = len(siblings) + 1
        clone = copy.deepcopy(target)
        clone["id"] = f"{scenario_id}-{clone_num}"
        # Unique resource_id so the URES dedup key (rule:resource_id) treats this as a new finding
        clone["resource_id"] = f"{target.get('resource_id', scenario_id)}-{clone_num}"
        clone["remediated"] = False
        clone["detected_at"] = datetime.now().isoformat()
        clone.pop("investigating", None)
        clone.pop("step_up_pending", None)
        clone.pop("remedied_at", None)
        clone.pop("resolution_action", None)
        db_state.scenarios.append(clone)
        new_id = clone["id"]
    else:
        # Scenario was remediated — re-activate the original
        target["remediated"] = False
        target["detected_at"] = datetime.now().isoformat()
        target["investigating"] = False
        target["step_up_pending"] = False
        target.pop("remedied_at", None)
        target.pop("resolution_action", None)
        new_id = scenario_id

    ures_after = calculate_ures(db_state.scenarios, ctx)["ures"]
    return {
        "injected": new_id,
        "title": target.get("title"),
        "action_type": target.get("action_type"),
        "ures_before": ures_before,
        "ures_after": ures_after,
        "ures_delta": round(ures_after - ures_before, 1),
        "ures": calculate_ures(db_state.scenarios, ctx),
    }


class ModeUpdate(BaseModel):
    mode: str

VALID_MODES = {"DUTY", "OFF_DUTY"}

@router.post("/set_mode")
def set_duty_mode(payload: ModeUpdate):
    mode = payload.mode.upper()
    if mode not in VALID_MODES:
        raise HTTPException(status_code=400, detail="mode must be DUTY or OFF_DUTY.")
    db_state.duty_mode = mode
    return {
        "message": f"Duty mode set to {mode}.",
        "duty_mode": mode,
        "ures": calculate_ures(db_state.scenarios, mode),
    }


@router.post("/reset")
def reset_demo():
    db_state.reset_data()
    ctx = db_state.duty_mode
    return {
        "message": "Demo state reset. All scenarios re-activated.",
        "ures": calculate_ures(db_state.scenarios, ctx),
        "duty_mode": db_state.duty_mode,
    }
