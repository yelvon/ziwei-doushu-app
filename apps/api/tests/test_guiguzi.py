from datetime import date

import pytest

from ziwei_api.core.guiguzi import calculate_guiguzi, lunar_to_solar, solar_to_lunar


def test_case_female_lunar_1994_04_15_noon():
    result = calculate_guiguzi("female", "lunar", "1994-04-15", "11:30", today=date(2026, 12, 15))
    assert result["solar_date"] == "1994-05-25"
    assert [result["pillars"][k]["text"] for k in ("year", "month", "day", "hour")] == [
        "甲戌", "己巳", "辛亥", "甲午",
    ]
    lt = result["liangtouqian"]
    assert lt["key"] == "甲甲"
    assert lt["index"] == 1
    assert lt["ge_name"] == "远震雷霆格"
    assert lt["hour"]["pillar"] == "甲午"
    assert lt["hour"]["title"] == "牛眠荒芜"
    # 阳年女命逆行，当前丙寅运
    assert result["dayun"]["forward"] is False
    current = [c for c in result["dayun"]["cycles"] if c["current"]]
    assert current and current[0]["pillar"] == "丙寅"


def test_case_male_lunar_1995_05_11_noon():
    result = calculate_guiguzi("male", "lunar", "1995-05-11", "12:00", today=date(2026, 12, 15))
    assert result["solar_date"] == "1995-06-08"
    assert [result["pillars"][k]["text"] for k in ("year", "month", "day", "hour")] == [
        "乙亥", "壬午", "庚午", "壬午",
    ]
    lt = result["liangtouqian"]
    assert lt["key"] == "乙壬"
    assert lt["index"] == 19
    assert "雁" in lt["ge_name"] and "长江" in lt["ge_name"] or "长沙" in lt["ge_name"]
    assert lt["hour"]["pillar"] == "壬午"
    assert lt["hour"]["title"] == "临水求鱼"
    # 阴年男命逆行，当前戊寅运
    assert result["dayun"]["forward"] is False
    current = [c for c in result["dayun"]["cycles"] if c["current"]]
    assert current and current[0]["pillar"] == "戊寅"


def test_solar_input_matches_lunar():
    a = calculate_guiguzi("female", "solar", "1994-05-25", "11:30")
    b = calculate_guiguzi("female", "lunar", "1994-04-15", "11:30")
    assert a["pillars"] == b["pillars"]
    assert a["lunar_date"] == {"year": 1994, "month": 4, "day": 15, "is_leap": False}


def test_lunar_leap_month_roundtrip():
    # 1995 年闰八月
    solar = lunar_to_solar(1995, 8, 15, is_leap=True)
    assert solar_to_lunar(solar) == (1995, 8, 15, True)


def test_lichun_boundary():
    # 1994 立春 2月4日09:30，之前仍属癸酉年
    before = calculate_guiguzi("male", "solar", "1994-02-04", "08:00")
    after = calculate_guiguzi("male", "solar", "1994-02-04", "10:00")
    assert before["pillars"]["year"]["text"] == "癸酉"
    assert after["pillars"]["year"]["text"] == "甲戌"


def test_invalid_lunar_day():
    with pytest.raises(ValueError):
        lunar_to_solar(1994, 4, 30)  # 1994 农历四月小月 29 天


def test_dataset_completeness():
    from ziwei_api.core.guiguzi import _dataset

    dataset = _dataset()
    assert len(dataset) == 100
    for entry in dataset.values():
        assert entry["poem"]
        assert entry["judgement"]
        assert len(entry["hours"]) == 6
        assert set(entry["sections"]) == {"基业", "兄弟", "行藏", "婚姻", "子息", "收成"}
