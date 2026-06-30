from pathlib import Path

from ziwei_api.core.chart import BirthInput, build_chart
from ziwei_api.core.rules import RuleEngine, load_rules
from ziwei_api.services.reports import DeterministicReportProvider, ReportService


RULES_PATH = Path(__file__).parents[3] / "data" / "rules" / "core_rules.json"


def test_report_service_generates_versioned_report_from_rule_evidence(tmp_path):
    chart = build_chart(
        BirthInput(gender="male", calendar="solar", birth_date="1990-05-17", birth_time="08:30")
    )
    interpretation = RuleEngine(load_rules(RULES_PATH)).interpret(chart)
    service = ReportService(DeterministicReportProvider(), storage_dir=tmp_path)

    report = service.generate(chart, interpretation, style="balanced")

    assert report.id
    assert report.chart_version == "ziwei-core-0.1"
    assert report.rules_version == "core-rules-0.1"
    assert report.prompt_version == "report-prompt-0.1"
    assert "传统文化参考" in report.disclaimer
    assert report.sections["personality"]
    assert (tmp_path / f"{report.id}.json").exists()


def test_report_service_can_read_stored_report(tmp_path):
    chart = build_chart(
        BirthInput(gender="female", calendar="solar", birth_date="1988-11-03", birth_time="23:15")
    )
    interpretation = RuleEngine(load_rules(RULES_PATH)).interpret(chart)
    service = ReportService(DeterministicReportProvider(), storage_dir=tmp_path)

    created = service.generate(chart, interpretation, style="deep")
    loaded = service.get(created.id)

    assert loaded.id == created.id
    assert loaded.input_snapshot["profile"]["gender"] == "female"
    assert loaded.sections["annual"]
