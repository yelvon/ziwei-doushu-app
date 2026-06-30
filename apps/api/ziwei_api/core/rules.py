from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from ziwei_api.core.chart import Chart, Palace, Star


@dataclass(frozen=True)
class Rule:
    id: str
    scope: str
    conditions: dict[str, Any]
    weight: int
    interpretation: str
    cautions: str


@dataclass(frozen=True)
class RuleSet:
    version: str
    rules: list[Rule]


@dataclass(frozen=True)
class Evidence:
    palace: str
    star: str
    transformation: str | None = None
    annual_year: int | None = None


@dataclass(frozen=True)
class RuleMatch:
    rule_id: str
    scope: str
    weight: int
    evidence: Evidence
    interpretation: str
    cautions: str


@dataclass(frozen=True)
class InterpretationResult:
    rules_version: str
    summary_score: int
    matches: list[RuleMatch]
    sections: dict[str, list[str]] = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "rules_version": self.rules_version,
            "summary_score": self.summary_score,
            "matches": [
                {
                    "rule_id": match.rule_id,
                    "scope": match.scope,
                    "weight": match.weight,
                    "evidence": {
                        "palace": match.evidence.palace,
                        "star": match.evidence.star,
                        "transformation": match.evidence.transformation,
                        "annual_year": match.evidence.annual_year,
                    },
                    "interpretation": match.interpretation,
                    "cautions": match.cautions,
                }
                for match in self.matches
            ],
            "sections": self.sections,
        }


class RuleEngine:
    def __init__(self, rules: RuleSet) -> None:
        self.rules = rules

    def interpret(self, chart: Chart) -> InterpretationResult:
        matches: list[RuleMatch] = []
        for rule in self.rules.rules:
            matches.extend(self._match_rule(rule, chart))
        sections: dict[str, list[str]] = {}
        for match in matches:
            sections.setdefault(match.scope, []).append(match.interpretation)
        return InterpretationResult(
            rules_version=self.rules.version,
            summary_score=sum(match.weight for match in matches),
            matches=matches,
            sections=sections,
        )

    def _match_rule(self, rule: Rule, chart: Chart) -> list[RuleMatch]:
        conditions = rule.conditions
        if conditions.get("annual_palace"):
            return [
                RuleMatch(
                    rule_id=rule.id,
                    scope=rule.scope,
                    weight=rule.weight,
                    evidence=Evidence(chart.annual.palace, chart.annual.branch, annual_year=chart.annual.year),
                    interpretation=rule.interpretation,
                    cautions=rule.cautions,
                )
            ]

        palace_name = conditions.get("palace")
        if not palace_name:
            return []
        palace = _find_palace(chart, palace_name)
        if not palace:
            return []
        category = conditions.get("star_category")
        has_transformation = conditions.get("has_transformation")
        matches: list[RuleMatch] = []
        for star in palace.stars:
            if category and star.category != category:
                continue
            if has_transformation and not star.transformation:
                continue
            matches.append(_to_match(rule, palace, star))
        return matches


def load_rules(path: Path) -> RuleSet:
    payload = json.loads(path.read_text(encoding="utf-8"))
    return RuleSet(
        version=payload["version"],
        rules=[
            Rule(
                id=entry["id"],
                scope=entry["scope"],
                conditions=entry["conditions"],
                weight=entry["weight"],
                interpretation=entry["interpretation"],
                cautions=entry["cautions"],
            )
            for entry in payload["rules"]
        ],
    )


def _find_palace(chart: Chart, palace_name: str) -> Palace | None:
    return next((palace for palace in chart.palaces if palace.name == palace_name), None)


def _to_match(rule: Rule, palace: Palace, star: Star) -> RuleMatch:
    return RuleMatch(
        rule_id=rule.id,
        scope=rule.scope,
        weight=rule.weight,
        evidence=Evidence(palace=palace.name, star=star.name, transformation=star.transformation),
        interpretation=rule.interpretation,
        cautions=rule.cautions,
    )
