from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from ziwei_api.core.chart import BirthInput, build_chart
from ziwei_api.core.guiguzi import calculate_guiguzi
from ziwei_api.core.bazi import calculate_bazi
from ziwei_api.core.chenggu import calculate_chenggu
from ziwei_api.core.ziwei import calculate_ziwei
from ziwei_api.core.rules import RuleEngine, load_rules
from ziwei_api.services.reports import DeterministicReportProvider, ReportService


ROOT = Path(__file__).parents[3]
RULES_PATH = ROOT / "data" / "rules" / "core_rules.json"
REPORTS_DIR = ROOT / ".local" / "reports"

app = FastAPI(title="Ziwei Doushu API", version="0.1.0")


class BirthPayload(BaseModel):
    gender: str
    calendar: str
    birth_date: str
    birth_time: str
    timezone: str = "Asia/Shanghai"
    name: str | None = None
    birth_place: str | None = None
    use_true_solar_time: bool = False


class ReportCreatePayload(BaseModel):
    birth: BirthPayload
    style: str = "balanced"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class GuiguziPayload(BaseModel):
    gender: str
    calendar: str
    birth_date: str
    birth_time: str
    is_leap_month: bool = False


@app.post("/api/v1/guiguzi")
def create_guiguzi(payload: GuiguziPayload) -> dict:
    try:
        return calculate_guiguzi(**payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/ziwei")
def create_ziwei(payload: GuiguziPayload) -> dict:
    try:
        return calculate_ziwei(**payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/bazi")
def create_bazi(payload: GuiguziPayload) -> dict:
    try:
        return calculate_bazi(**payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/chenggu")
def create_chenggu(payload: GuiguziPayload) -> dict:
    try:
        return calculate_chenggu(**payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/v1/charts")
def create_chart(payload: BirthPayload) -> dict:
    return build_chart(BirthInput(**payload.model_dump())).to_dict()


@app.post("/api/v1/reports")
def create_report(payload: ReportCreatePayload) -> dict:
    chart = build_chart(BirthInput(**payload.birth.model_dump()))
    interpretation = RuleEngine(load_rules(RULES_PATH)).interpret(chart)
    service = ReportService(DeterministicReportProvider(), REPORTS_DIR)
    return service.generate(chart, interpretation, style=payload.style).to_dict()


@app.get("/api/v1/reports/{report_id}")
def get_report(report_id: str) -> dict:
    service = ReportService(DeterministicReportProvider(), REPORTS_DIR)
    try:
        return service.get(report_id).to_dict()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Report not found") from exc
