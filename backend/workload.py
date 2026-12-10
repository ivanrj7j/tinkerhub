"""Deterministic, non-clinical shift workload estimate for ward staff review.

Only pseudonymous admission/staff IDs and workload aggregates are accepted.
"""

from collections import defaultdict
from math import ceil

from pydantic import BaseModel, Field


class Nurse(BaseModel):
    id: str = Field(min_length=1)


class TaskWeight(BaseModel):
    category: str = Field(min_length=1)
    estimated_minutes: int = Field(gt=0)


class AdmissionWork(BaseModel):
    id: str = Field(min_length=1)
    current_owner_id: str | None = None
    tasks: list[TaskWeight]


class CategoryHistory(BaseModel):
    category: str = Field(min_length=1)
    task_count: int = Field(gt=0)
    estimated_minutes: int = Field(ge=0)
    delayed_count: int = Field(ge=0)
    cover_count: int = Field(ge=0)


class RecommendationInput(BaseModel):
    nurses: list[Nurse] = Field(min_length=1)
    admissions: list[AdmissionWork]
    history: list[CategoryHistory] = []


def recommend_workload(raw: dict | RecommendationInput) -> dict:
    """Balance whole-admission estimated minutes with stable tie breaking.

    History raises estimates when prior shifts suggest a category needs more
    effort. Delays and cover are context for that category, never a nurse score.
    The result is a proposal; this function never writes assignments.
    """
    request = raw if isinstance(raw, RecommendationInput) else RecommendationInput.model_validate(raw)
    nurse_ids = [nurse.id for nurse in request.nurses]
    admission_ids = [admission.id for admission in request.admissions]
    if len(set(nurse_ids)) != len(nurse_ids):
        raise ValueError("Nurse IDs must be unique")
    if len(set(admission_ids)) != len(admission_ids):
        raise ValueError("Admission IDs must be unique")
    if any(admission.current_owner_id not in (None, *nurse_ids) for admission in request.admissions):
        raise ValueError("Every current owner must be a participating nurse")

    history = defaultdict(lambda: [0, 0, 0, 0])
    for item in request.history:
        totals = history[item.category]
        totals[0] += item.task_count
        totals[1] += item.estimated_minutes
        totals[2] += item.delayed_count
        totals[3] += item.cover_count

    admission_loads = []
    current_loads = {nurse_id: 0 for nurse_id in nurse_ids}
    unassigned_minutes = 0
    for admission in request.admissions:
        minutes = 0
        for task in admission.tasks:
            count, historical_minutes, delays, covers = history[task.category]
            historical_average = ceil(historical_minutes / count) if count else 0
            context = ceil(2 * (delays + covers) / count) if count else 0
            minutes += max(task.estimated_minutes, historical_average) + context
        admission_loads.append({"admission_id": admission.id, "current_owner_id": admission.current_owner_id,
                                "estimated_minutes": minutes, "task_count": len(admission.tasks)})
        if admission.current_owner_id:
            current_loads[admission.current_owner_id] += minutes
        else:
            unassigned_minutes += minutes

    recommended_loads = {nurse_id: 0 for nurse_id in nurse_ids}
    assignments = []
    for group in sorted(admission_loads, key=lambda item: (-item["estimated_minutes"], item["admission_id"])):
        owner = min(nurse_ids, key=lambda nurse_id: (
            recommended_loads[nurse_id], nurse_id != group["current_owner_id"], nurse_id,
        ))
        recommended_loads[owner] += group["estimated_minutes"]
        assignments.append({"admission_id": group["admission_id"], "nurse_id": owner})
    assignments.sort(key=lambda item: item["admission_id"])

    def load_rows(loads: dict[str, int]) -> list[dict]:
        return [{"nurse_id": nurse_id, "estimated_minutes": loads[nurse_id]} for nurse_id in nurse_ids]

    def spread(loads: dict[str, int]) -> int:
        return max(loads.values()) - min(loads.values())

    basis = "current tasks and shift history" if request.history else "current tasks and baseline effort"
    explanations = [
        "Whole admission workloads stay with one participating nurse.",
        "Estimated minutes include pending and delayed tasks in the shift window.",
        "Shift history for category effort, delay, and cover adjusts estimates; it does not score staff." if request.history
        else "No shift history is available, so current task estimates provide the baseline.",
        f"Estimated load spread changes from {spread(current_loads)} to {spread(recommended_loads)} minutes.",
    ]
    if unassigned_minutes:
        explanations.append(f"{unassigned_minutes} estimated minutes currently have no owner.")
    return {
        "basis": basis,
        "assignments": assignments,
        "admission_loads": admission_loads,
        "current_loads": load_rows(current_loads),
        "recommended_loads": load_rows(recommended_loads),
        "current_imbalance_minutes": spread(current_loads),
        "recommended_imbalance_minutes": spread(recommended_loads),
        "unassigned_minutes": unassigned_minutes,
        "explanations": explanations,
    }
