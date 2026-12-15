"""子平八字排盘验证：合成日期案例，与开源库 lunar_python 交叉核对。

案例均为合成日期（2000-01-01、2024 年立春/惊蛰交界），不涉及真实生辰。
四柱、纳音、日柱空亡、大运干支与 lunar_python 输出一致；晚子时口径不同：
本站不换日（时柱壬子），lunar_python 默认按次日干起时（甲子），已在界面注明。
"""
from datetime import date

from ziwei_api.core.bazi import calculate_bazi

TODAY = date(2026, 12, 15)


def _pillars(r):
    return [r["pillars"][k]["text"] for k in ("year", "month", "day", "hour")]


def test_default_synthetic_case():
    r = calculate_bazi("male", "solar", "2000-01-01", "08:00", today=TODAY)
    assert _pillars(r) == ["己卯", "丙子", "戊午", "丙辰"]
    assert r["day_master"] == "戊"
    assert r["pillars"]["year"]["nayin"] == "城头土"
    assert r["pillars"]["day"]["nayin"] == "天上火"
    assert r["pillars"]["day"]["kong_wang"] == ["子", "丑"]
    assert r["pillars"]["month"]["ten_god"] == "偏印"
    assert r["pillars"]["month"]["hidden"][0] == {
        "stem": "癸", "element": "水", "ten_god": "正财", "role": "本气"}
    # 己阴年男命逆行，约 8 岁起运
    assert r["dayun"]["forward"] is False
    assert r["dayun"]["start_age_years"] == 8
    assert [c["pillar"] for c in r["dayun"]["cycles"][:3]] == ["乙亥", "甲戌", "癸酉"]
    assert len(r["dayun"]["cycles"]) == 10
    assert r["liunian"][0]["year"] == 2026
    assert r["liunian"][0]["pillar"] == "丙午"


def test_lichun_boundary():
    # 2024 立春 2 月 4 日 16:26，前后年柱/月柱切换
    before = calculate_bazi("male", "solar", "2024-02-04", "10:00", today=TODAY)
    after = calculate_bazi("male", "solar", "2024-02-04", "20:00", today=TODAY)
    assert _pillars(before) == ["癸卯", "乙丑", "戊戌", "丁巳"]
    assert _pillars(after) == ["甲辰", "丙寅", "戊戌", "壬戌"]
    assert before["dayun"]["forward"] is False  # 癸阴年男逆
    assert after["dayun"]["forward"] is True    # 甲阳年男顺
    assert [c["pillar"] for c in after["dayun"]["cycles"][:3]] == ["丁卯", "戊辰", "己巳"]


def test_jieqi_month_boundary():
    # 2024 惊蛰 3 月 5 日 10:22，前后月柱丙寅→丁卯
    before = calculate_bazi("female", "solar", "2024-03-05", "09:00", today=TODAY)
    after = calculate_bazi("female", "solar", "2024-03-05", "11:00", today=TODAY)
    assert _pillars(before) == ["甲辰", "丙寅", "戊辰", "丁巳"]
    assert _pillars(after) == ["甲辰", "丁卯", "戊辰", "戊午"]
    assert before["dayun"]["forward"] is False  # 甲阳年女逆


def test_late_zi_no_day_change():
    # 晚子时不换日：日柱仍戊午，时柱按戊日起壬子
    r = calculate_bazi("male", "solar", "2000-01-01", "23:30", today=TODAY)
    assert _pillars(r) == ["己卯", "丙子", "戊午", "壬子"]
    assert r["late_zi"] is True


def test_strength_pattern_shensha_shape():
    r = calculate_bazi("female", "solar", "2000-01-01", "08:00", today=TODAY)
    s = r["strength"]
    assert s["score"] == s["de_ling"] + s["de_di"] + s["de_shi"]
    assert s["level"] in ("身强", "身弱", "中和")
    assert r["pattern"]["name"].endswith("格")
    assert r["favorable"]["favorable"]
    assert sum(r["elements"]["percent"].values()) in range(98, 103)
    for key in ("summary", "career", "love", "health", "current"):
        assert len(r["interpretation"][key]) >= 40
