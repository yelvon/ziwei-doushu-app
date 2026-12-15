"""称骨算命验证：合成日期手工按表核算。

骨重表三源交叉核对（见 data/chenggu/SOURCES.md），案例均为合成日期。
手工核算：
- 2000-01-01 08:00 公历 = 农历己卯年冬月廿五辰时：年19+月9+日15+时9=52钱（五两二钱）
- 农历庚午年二月十九巳时：年9+月7+日5+时16=37钱（三两七钱）
- 1990-01-01 00:30 公历 = 农历己巳年腊月初五子时：年5+月5+日16+时16=42钱（四两二钱）
"""
import json
from pathlib import Path

from ziwei_api.core.chenggu import calculate_chenggu, format_weight

DATA = json.loads((Path(__file__).parents[3] / "data" / "chenggu" / "chenggu.json").read_text(encoding="utf-8"))


def test_tables_complete():
    assert len(DATA["year_weights"]) == 60
    assert len(DATA["month_weights"]) == 12
    assert len(DATA["day_weights"]) == 30
    assert len(DATA["hour_weights"]) == 12
    assert sorted(int(k) for k in DATA["songs"]) == list(range(21, 72))
    assert all(len(s["lines"]) == 4 for s in DATA["songs"].values())
    assert min(DATA["year_weights"]) + min(DATA["month_weights"]) + min(DATA["day_weights"]) + min(DATA["hour_weights"]) == 21
    assert max(DATA["year_weights"]) + max(DATA["month_weights"]) + max(DATA["day_weights"]) + max(DATA["hour_weights"]) == 71


def test_default_synthetic_case():
    r = calculate_chenggu("male", "solar", "2000-01-01", "08:00")
    assert [p["qian"] for p in r["parts"]] == [19, 9, 15, 9]
    assert r["total_qian"] == 52
    assert r["total_weight"] == "五两二钱"
    assert r["year_ganzhi"] == "己卯"
    assert r["song"]["lines"][0] == "一世荣华事事能"


def test_lunar_input_case():
    # 农历庚午年二月十九巳时（公历 1990-03-15），手工：9+7+5+16=37
    r = calculate_chenggu("female", "lunar", "1990-02-19", "10:30")
    assert [p["qian"] for p in r["parts"]] == [9, 7, 5, 16]
    assert r["total_weight"] == "三两七钱"


def test_zi_hour_case():
    r = calculate_chenggu("male", "solar", "1990-01-01", "00:30")
    assert [p["qian"] for p in r["parts"]] == [5, 5, 16, 16]
    assert r["total_weight"] == "四两二钱"


def test_late_zi_next_day():
    # 23:30 按次日子时：农历进一天
    r = calculate_chenggu("male", "solar", "2000-01-01", "23:30")
    assert r["late_zi"] is True
    assert r["solar_date"] == "2000-01-02"
    assert r["parts"][3]["basis"] == "子时"


def test_format_weight():
    assert format_weight(21) == "二两一钱"
    assert format_weight(40) == "四两"
    assert format_weight(71) == "七两一钱"
    assert format_weight(6) == "六钱"
