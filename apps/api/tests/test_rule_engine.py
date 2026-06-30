from pathlib import Path

from ziwei_api.core.chart import BirthInput, build_chart
from ziwei_api.core.rules import RuleEngine, load_rules


RULES_PATH = Path(__file__).parents[3] / "data" / "rules" / "core_rules.json"


def test_rule_engine_matches_star_and_palace_evidence():
    chart = build_chart(
        BirthInput(
            gender="male",
            calendar="solar",
            birth_date="1990-05-17",
            birth_time="08:30",
        )
    )
    engine = RuleEngine(load_rules(RULES_PATH))

    result = engine.interpret(chart)

    assert result.rules_version == "core-rules-0.1"
    assert result.summary_score > 0
    assert result.matches
    assert any(match.rule_id == "life-palace-major-star" for match in result.matches)
    assert result.sections["personality"]
    assert result.sections["career"]


def test_rule_engine_keeps_explainable_evidence_chain():
    chart = build_chart(
        BirthInput(
            gender="female",
            calendar="solar",
            birth_date="1988-11-03",
            birth_time="23:15",
        )
    )
    result = RuleEngine(load_rules(RULES_PATH)).interpret(chart)

    first_match = result.matches[0]
    assert first_match.evidence.palace
    assert first_match.evidence.star
    assert first_match.interpretation
    assert first_match.weight >= 1
