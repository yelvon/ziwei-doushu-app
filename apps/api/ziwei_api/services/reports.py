from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path
from uuid import uuid4

from ziwei_api.core.chart import Chart
from ziwei_api.core.rules import InterpretationResult


PROMPT_VERSION = "report-prompt-0.1"
DISCLAIMER = "本报告用于传统文化参考和自我观察，不构成确定性预测、医疗、投资或法律建议。"


@dataclass(frozen=True)
class Report:
    id: str
    chart_version: str
    rules_version: str
    prompt_version: str
    style: str
    sections: dict[str, str]
    input_snapshot: dict
    rule_matches: list[dict]
    disclaimer: str = DISCLAIMER

    def to_dict(self) -> dict:
        return asdict(self)


class DeterministicReportProvider:
    def complete(self, prompt: dict) -> dict[str, str]:
        sections: dict[str, str] = {}
        for scope, items in prompt["sections"].items():
            evidence = "；".join(items)
            sections[scope] = f"{prompt['style']}风格解读：{evidence} 请结合现实选择审慎参考。"
        return sections


class ReportService:
    def __init__(self, provider: DeterministicReportProvider, storage_dir: Path | str) -> None:
        self.provider = provider
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)

    def generate(self, chart: Chart, interpretation: InterpretationResult, style: str) -> Report:
        prompt = self._build_prompt(chart, interpretation, style)
        sections = self.provider.complete(prompt)
        report = Report(
            id=uuid4().hex,
            chart_version=chart.chart_version,
            rules_version=interpretation.rules_version,
            prompt_version=PROMPT_VERSION,
            style=style,
            sections=sections,
            input_snapshot=chart.to_dict(),
            rule_matches=interpretation.to_dict()["matches"],
        )
        self._write(report)
        return report

    def get(self, report_id: str) -> Report:
        payload = json.loads((self.storage_dir / f"{report_id}.json").read_text(encoding="utf-8"))
        return Report(**payload)

    def _build_prompt(self, chart: Chart, interpretation: InterpretationResult, style: str) -> dict:
        return {
            "prompt_version": PROMPT_VERSION,
            "style": style,
            "chart": chart.to_dict(),
            "sections": interpretation.sections,
            "matches": interpretation.to_dict()["matches"],
            "disclaimer": DISCLAIMER,
        }

    def _write(self, report: Report) -> None:
        (self.storage_dir / f"{report.id}.json").write_text(
            json.dumps(report.to_dict(), ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
