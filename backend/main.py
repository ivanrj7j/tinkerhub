"""FastAPI application entry point for the ward coordination backend."""

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from workload import RecommendationInput, recommend_workload

app = FastAPI(
    title="Ward Coordination API",
    description="Backend endpoints for the ward coordination application.",
    version="0.1.0",
)

cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in cors_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Return a basic liveness response."""
    return {"status": "ok"}


@app.post("/workload/recommend", tags=["workload"])
def workload_recommendation(request: RecommendationInput) -> dict:
    """Return a read-only estimate for explicit staff review and confirmation."""
    try:
        return recommend_workload(request)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
