"""紫微斗数排盘验证：公开合成案例 + 开源引擎 iztro 交叉核对。

案例一：公历 1990-06-15 巳时（农历庚午年五月廿三），公开排盘页示例
（fzlgo 紫微排盘页：命宫在丑、火六局、紫微在辰、天府在子、身宫在亥、
命宫太阳太阴、命宫己丑纳音霹雳火），并与 iztro 2.7.1 逐宫核对一致。
案例二：农历丙午年三月初五辰时，公开教材式合成示例（命宫在子、庚子
纳音土、土五局），与 iztro 逐宫核对一致。
两例均为合成/公开示例，不涉及任何真实个人生辰。
"""
from datetime import date

from ziwei_api.core.ziwei import calculate_ziwei, ziwei_branch


def _by_name(result):
    return {p["name"]: p for p in result["palaces"]}


def _majors(palace):
    return [s["name"] for s in palace["major_stars"]]


def _minors(palace):
    return [s["name"] for s in palace["minor_stars"]]


def test_case1_public_example():
    r = calculate_ziwei("male", "solar", "1990-06-15", "10:00", today=date(2026, 12, 15))
    assert r["lunar_date"] == {"year": 1990, "month": 5, "day": 23, "is_leap": False,
                               "effective_month": 5, "leap_note": None}
    assert r["year_ganzhi"] == "庚午"
    assert r["ming_branch"] == "丑"
    assert r["ming_ganzhi"] == "己丑"
    assert r["bureau"] == "火六局"
    assert r["ziwei_branch"] == "辰"
    assert r["shen_branch"] == "亥"
    assert r["shen_palace"] == "夫妻"
    assert r["soul_star"] == "巨门"
    assert r["body_star"] == "火星"
    palaces = _by_name(r)
    assert _majors(palaces["命宫"]) == ["太阳", "太阴"]
    assert _minors(palaces["命宫"]) == ["天魁"]
    assert _majors(palaces["田宅"]) == ["紫微", "天相"]
    assert _minors(palaces["田宅"]) == ["地劫"]
    assert _majors(palaces["兄弟"]) == ["武曲", "天府"]
    assert _majors(palaces["夫妻"]) == ["天同"]
    assert _majors(palaces["官禄"]) == ["天梁"]
    assert _minors(palaces["官禄"]) == ["文昌"]
    assert _minors(palaces["疾厄"]) == ["左辅", "禄存", "铃星", "天马"]
    assert _minors(palaces["交友"]) == ["右弼", "火星", "地空"]
    # 庚年四化：太阳禄、武曲权、太阴科、天同忌
    assert [(s["star"], s["type"], s["palace"]) for s in r["sihua"]] == [
        ("太阳", "禄", "命宫"), ("武曲", "权", "兄弟"),
        ("太阴", "科", "命宫"), ("天同", "忌", "夫妻"),
    ]
    # 阳男大限顺行：命宫 6-15，父母 16-25，福德 26-35，田宅 36-45
    assert palaces["命宫"]["decade"]["age_start"] == 6
    assert palaces["父母"]["decade"]["age_start"] == 16
    assert palaces["福德"]["decade"]["age_start"] == 26
    # 2026 年虚岁 37，当前大限在田宅
    assert r["age_xu"] == 37
    assert r["current_decade"]["palace"] == "田宅"
    # 亮度：太阳在丑为不，太阴在丑为庙
    brightness = {s["name"]: s["brightness"] for s in palaces["命宫"]["major_stars"]}
    assert brightness == {"太阳": "不", "太阴": "庙"}


def test_case2_lunar_example():
    r = calculate_ziwei("male", "lunar", "2026-03-05", "08:00", today=date(2026, 12, 15))
    assert r["year_ganzhi"] == "丙午"
    assert r["ming_branch"] == "子"
    assert r["ming_ganzhi"] == "庚子"
    assert r["bureau"] == "土五局"
    assert r["ziwei_branch"] == "寅"
    assert r["shen_branch"] == "申"
    assert r["shen_palace"] == "财帛"
    assert r["soul_star"] == "贪狼"
    palaces = _by_name(r)
    assert _majors(palaces["命宫"]) == ["破军"]
    assert _majors(palaces["福德"]) == ["紫微", "天府"]
    assert _majors(palaces["父母"]) == ["天机"]
    assert _minors(palaces["迁移"]) == ["左辅", "文昌", "擎羊"]
    assert _minors(palaces["财帛"]) == ["右弼", "文曲", "天马"]
    # 丙年四化：天同禄、天机权、文昌科、廉贞忌
    assert [(s["star"], s["type"], s["palace"]) for s in r["sihua"]] == [
        ("天同", "禄", "子女"), ("天机", "权", "父母"),
        ("文昌", "科", "迁移"), ("廉贞", "忌", "迁移"),
    ]
    assert palaces["命宫"]["decade"]["age_start"] == 5
    assert palaces["父母"]["decade"]["age_start"] == 15


def test_ziwei_position_table_spot_checks():
    # 《紫微斗数全书》起例：初一各局落宫 水二丑、木三辰、金四亥、土五午、火六酉
    branches = "子丑寅卯辰巳午未申酉戌亥"
    assert [branches[ziwei_branch(1, n)] for n in (2, 3, 4, 5, 6)] == list("丑辰亥午酉")
    assert branches[ziwei_branch(25, 2)] == "丑"
    assert branches[ziwei_branch(21, 4)] == "辰"
    assert branches[ziwei_branch(16, 5)] == "酉"
    assert branches[ziwei_branch(27, 3)] == "戌"
    assert branches[ziwei_branch(9, 6)] == "子"


def test_all_major_stars_placed_once_and_interpretations_present():
    r = calculate_ziwei("female", "solar", "2000-01-01", "08:00")
    majors = [s["name"] for p in r["palaces"] for s in p["major_stars"]]
    assert sorted(majors) == sorted(
        ["紫微", "天机", "太阳", "武曲", "天同", "廉贞", "天府",
         "太阴", "贪狼", "巨门", "天相", "天梁", "七杀", "破军"])
    minors = [s["name"] for p in r["palaces"] for s in p["minor_stars"]]
    assert sorted(minors) == sorted(
        ["左辅", "右弼", "文昌", "文曲", "天魁", "天钺", "禄存", "擎羊",
         "陀罗", "火星", "铃星", "地空", "地劫", "天马"])
    assert len(r["palaces"]) == 12
    assert all(len(p["interpretation"]) > 40 for p in r["palaces"])
    assert len(r["summary"]) > 60
    assert len(r["sihua"]) == 4


def test_leap_month_and_late_zi_notes():
    # 2020 年闰四月：闰四月二十按五月排，闰四月初十按四月排
    late = calculate_ziwei("male", "lunar", "2020-04-20", "08:00", is_leap_month=True)
    assert late["lunar_date"]["effective_month"] == 5
    assert late["lunar_date"]["leap_note"]
    early = calculate_ziwei("male", "lunar", "2020-04-10", "08:00", is_leap_month=True)
    assert early["lunar_date"]["effective_month"] == 4
    zi = calculate_ziwei("male", "solar", "2000-01-01", "23:30")
    assert zi["late_zi"] is True
    assert zi["hour_branch"] == "子"
    assert zi["lunar_date"]["day"] == 26
