from datetime import date

import pytest

from ziwei_api.core.guiguzi import calculate_guiguzi, lunar_to_solar, solar_to_lunar


def test_synthetic_solar_case():
    result = calculate_guiguzi("male", "solar", "2000-01-01", "08:00", today=date(2026, 12, 15))
    assert [result["pillars"][k]["text"] for k in ("year", "month", "day", "hour")] == [
        "己卯", "丙子", "戊午", "丙辰",
    ]
    lt = result["liangtouqian"]
    assert lt["key"] == "己丙"
    assert lt["index"] == 53
    assert lt["hour"]["pillar"] == "丙辰"


def test_synthetic_lunar_case():
    result = calculate_guiguzi("female", "lunar", "2000-01-01", "08:00", today=date(2026, 12, 15))
    assert result["solar_date"] == "2000-02-05"
    assert [result["pillars"][k]["text"] for k in ("year", "month", "day", "hour")] == [
        "庚辰", "戊寅", "癸巳", "丙辰",
    ]
    lt = result["liangtouqian"]
    assert lt["key"] == "庚丙"
    assert lt["index"] == 63
    assert lt["hour"]["pillar"] == "丙辰"


def test_solar_input_matches_lunar():
    a = calculate_guiguzi("female", "solar", "2000-02-05", "08:00")
    b = calculate_guiguzi("female", "lunar", "2000-01-01", "08:00")
    assert a["pillars"] == b["pillars"]
    assert a["lunar_date"] == {"year": 2000, "month": 1, "day": 1, "is_leap": False}


def test_lunar_leap_month_roundtrip():
    solar = lunar_to_solar(2023, 2, 15, is_leap=True)
    assert solar_to_lunar(solar) == (2023, 2, 15, True)


def test_lichun_boundary():
    before = calculate_guiguzi("male", "solar", "2024-02-04", "08:00")
    after = calculate_guiguzi("male", "solar", "2024-02-04", "18:00")
    assert before["pillars"]["year"]["text"] == "癸卯"
    assert after["pillars"]["year"]["text"] == "甲辰"


def test_invalid_lunar_day():
    with pytest.raises(ValueError):
        lunar_to_solar(2023, 2, 30, is_leap=True)


def test_dataset_completeness():
    from ziwei_api.core.guiguzi import _dataset

    dataset = _dataset()
    assert len(dataset) == 100
    for entry in dataset.values():
        assert entry["poem"]
        assert entry["judgement"]
        assert len(entry["hours"]) == 6
        assert set(entry["sections"]) == {"基业", "兄弟", "行藏", "婚姻", "子息", "收成"}
